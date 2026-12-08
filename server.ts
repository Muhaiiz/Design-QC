import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import fsp from 'fs/promises';
import mammoth from 'mammoth';
import multer from 'multer';
import os from 'os';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { getDocumentProxy } from 'unpdf';
import { createServer as createViteServer } from 'vite';
import { HOSPITAL_DEPARTMENTS, PROJECT_CATEGORIES } from './src/utils/workflowEngine';

dotenv.config({ override: true });

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE_PATH = path.join(DATA_DIR, 'quality-store.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function sanitizeFileId(rawId: string): string {
  return rawId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140);
}

async function ensureDataDirs(): Promise<void> {
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });
}

interface SharedStorePayload {
  version: number;
  projects: unknown[];
  accounts: unknown[];
  scheduleSlots?: unknown[];
  notifications?: unknown[];
  activityLogs?: unknown[];
  evaluationConfig?: unknown;
  heroBanners?: unknown[];
  updatedAt?: string;
}

let storeWriteChain: Promise<void> = Promise.resolve();

async function readSharedStore(): Promise<SharedStorePayload | null> {
  try {
    if (!fs.existsSync(STORE_FILE_PATH)) return null;
    const raw = await fsp.readFile(STORE_FILE_PATH, 'utf8');
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as SharedStorePayload;
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.accounts)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function writeSharedStore(payload: SharedStorePayload): Promise<SharedStorePayload> {
  const nextPayload: SharedStorePayload = {
    version: payload.version ?? 2,
    projects: payload.projects,
    accounts: payload.accounts,
    scheduleSlots: Array.isArray(payload.scheduleSlots) ? payload.scheduleSlots : [],
    notifications: Array.isArray(payload.notifications) ? payload.notifications : [],
    activityLogs: Array.isArray(payload.activityLogs) ? payload.activityLogs.slice(0, 500) : [],
    ...(payload.evaluationConfig ? { evaluationConfig: payload.evaluationConfig } : {}),
    ...(Array.isArray(payload.heroBanners) ? { heroBanners: payload.heroBanners } : {}),
    updatedAt: new Date().toISOString(),
  };

  storeWriteChain = storeWriteChain.then(async () => {
    await ensureDataDirs();
    const tmpPath = `${STORE_FILE_PATH}.tmp`;
    await fsp.writeFile(tmpPath, JSON.stringify(nextPayload), 'utf8');
    await fsp.rename(tmpPath, STORE_FILE_PATH);
  });

  await storeWriteChain;
  return nextPayload;
}
const MAX_CACHE_ENTRIES = 50;
const MAX_SELECTED_PDF_PAGES = 6;
const MAX_WORD_TEXT_CHARS = 8000;
const AI_REQUEST_TIMEOUT_MS = 60_000;
const LOCAL_AI_TIMEOUT_MS = 120_000;

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash';
const MODEL_FALLBACK_CHAIN = [
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

interface ExtractedMember {
  fullName: string;
  employeeId: string;
  position: string;
  department: string;
}

interface ExtractedData {
  title: string;
  category: string | null;
  department: string | null;
  contactPhone: string;
  members: ExtractedMember[];
  objectives: string;
  expectedOutcomes: string;
  summary: string;
}

interface ExtractionTimings {
  parseMs: number;
  ruleMs: number;
  aiMs: number;
  totalMs: number;
}

interface ExtractionMeta {
  fileSizeBytes: number;
  sentBytes: number;
  totalPages: number | null;
  parsedPages: number | null;
  inputChars: number;
}

interface CachedExtraction {
  data: ExtractedData;
  missingFields: string[];
  model: string;
  source: 'ai' | 'hybrid';
  meta: ExtractionMeta;
}

const extractionCache = new Map<string, CachedExtraction>();

let cachedClientKey = '';
let cachedClient: GoogleGenAI | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedClientKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedClientKey = apiKey;
  }
  return cachedClient;
}

function setCacheEntry(hash: string, entry: CachedExtraction) {
  if (extractionCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = extractionCache.keys().next().value;
    if (oldestKey) extractionCache.delete(oldestKey);
  }
  extractionCache.set(hash, entry);
}

function refreshEnv() {
  dotenv.config({ override: true });
}

function getConfiguredApiKey(): string {
  refreshEnv();
  const raw = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') return '';
  return raw;
}

function getConfiguredModel(): string {
  refreshEnv();
  return (process.env.GEMINI_MODEL ?? '').trim() || DEFAULT_PRIMARY_MODEL;
}

function getConfiguredLocalAi(): { baseUrl: string; model: string } | null {
  refreshEnv();
  const baseUrl = (process.env.LOCAL_AI_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const model = (process.env.LOCAL_AI_MODEL ?? '').trim();
  if (!baseUrl || !model) return null;
  return { baseUrl, model };
}

function getModelFallbackChain(primaryModel: string): string[] {
  return Array.from(new Set([primaryModel, ...MODEL_FALLBACK_CHAIN].filter(Boolean)));
}

function buildThinkingConfigForModel(model: string): Record<string, unknown> | undefined {
  if (/flash-lite/i.test(model) && /3\./.test(model)) {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  if (/3-flash-preview/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  if (/3\.\d+-flash$/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  if (/2\.5-flash/i.test(model)) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

function getNetworkUrls(port: number): string[] {
  const interfaces = os.networkInterfaces();
  const urls: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

const EMPTY_PLACEHOLDERS = new Set([
  '-',
  '–',
  '—',
  'n/a',
  'na',
  'none',
  'null',
  'undefined',
  'ไม่ระบุ',
  'ไม่มี',
  'ไม่มีข้อมูล',
]);

function sanitizeOptionalText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (EMPTY_PLACEHOLDERS.has(cleaned.toLowerCase())) return '';
  return cleaned;
}

function sanitizeMultilineText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  if (!cleaned) return '';
  if (EMPTY_PLACEHOLDERS.has(cleaned.toLowerCase())) return '';
  return cleaned;
}

function normalizeCategory(value: unknown): string | null {
  const cleaned = sanitizeOptionalText(value);
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  const exact = PROJECT_CATEGORIES.find((cat) => cat.toLowerCase() === lower);
  return exact ?? cleaned;
}

function normalizeDepartment(value: unknown): string | null {
  const cleaned = sanitizeOptionalText(value);
  if (!cleaned) return null;
  const exact = HOSPITAL_DEPARTMENTS.find((dept) => dept === cleaned);
  return exact ?? cleaned;
}

function normalizeMembers(value: unknown): ExtractedMember[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const cleaned: ExtractedMember[] = [];
  for (const item of value) {
    let rawName = '';
    let employeeId = '';
    let position = '';
    let department = '';

    if (typeof item === 'string') {
      rawName = item;
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      rawName = typeof obj.fullName === 'string' ? obj.fullName : '';
      employeeId = sanitizeOptionalText(obj.employeeId);
      position = sanitizeOptionalText(obj.position);
      department = sanitizeOptionalText(obj.department);
    }

    const fullName = sanitizeOptionalText(rawName.replace(/^\s*\d+[\.\)\-]\s*/, ''));
    if (!fullName || seen.has(fullName)) continue;
    seen.add(fullName);
    cleaned.push({ fullName, employeeId, position, department });
  }
  return cleaned;
}

function computeMissingFields(data: ExtractedData): string[] {
  const missing: string[] = [];
  if (!data.title) missing.push('title');
  if (!data.category) missing.push('category');
  if (!data.department) missing.push('department');
  if (!data.contactPhone) missing.push('contactPhone');
  if (data.members.length === 0) missing.push('members');
  return missing;
}

/**
 * Smart PDF Page Selection (< 120ms):
 * 1. Scans text per page with PDF.js to locate pages containing header/member/contact sections
 *    (even if "6. รายชื่อสมาชิก" is on page 5 of 6 or page 8 of 12!).
 * 2. Uses pdf-lib to pack ONLY [Page 1 + matched pages] (up to MAX_SELECTED_PDF_PAGES) into a
 *    compact visual PDF so Gemini sees intact Thai fonts & table borders quickly and accurately.
 */
async function selectRelevantPdfPages(
  buffer: Buffer,
  maxPages = MAX_SELECTED_PDF_PAGES,
): Promise<{
  buffer: Buffer;
  totalPages: number | null;
  selectedPages: number[];
}> {
  try {
    const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const totalPages = srcDoc.getPageCount();

    if (totalPages <= maxPages) {
      const allPages = Array.from({ length: totalPages }, (_, i) => i + 1);
      return { buffer, totalPages, selectedPages: allPages };
    }

    // Always include Page 1 (Title, Plan Form / Category, Department, Project Lead)
    const selectedSet = new Set<number>([1]);
    const memberOrContactPattern =
      /รายชื่อสมาชิก|รหัสบุคลากร|รหัสพนักงาน|สมาชิกทีม|คณะผู้จัดทำ|ผู้จัดทำ|ที่ปรึกษากลุ่ม|ประธานกลุ่ม|เลขานุการ|เบอร์ติดต่อ|เบอร์โทรศัพท์|เบอร์โทร|6\.รายชื่อ|วัตถุประสงค์|ความมุ่งหมาย|เป้าหมาย|ตัวชี้วัด|ผลที่คาดว่าจะได้รับ|ผลที่คาดว่าจะเกิด|ประโยชน์ที่คาดว่าจะได้รับ|ประโยชน์ที่ได้รับ|ผลลัพธ์ที่คาดหวัง|Expected/i;

    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      try {
        // Scan up to 25 pages quickly to find where member/contact tables live
        const scanLimit = Math.min(pdf.numPages, 25);
        for (let pageNum = 2; pageNum <= scanLimit; pageNum += 1) {
          const page = await pdf.getPage(pageNum);
          try {
            const textContent = await page.getTextContent();
            let rawText = '';
            for (const item of textContent.items) {
              if ('str' in item) rawText += item.str;
            }
            const compactText = rawText.replace(/\s+/g, '');
            if (memberOrContactPattern.test(compactText)) {
              selectedSet.add(pageNum);
              if (selectedSet.size >= maxPages) break;
            }
          } finally {
            page.cleanup();
          }
        }
      } finally {
        await pdf.cleanup();
      }
    } catch (scanErr) {
      console.warn('[PDF Page Scan Fallback]', scanErr instanceof Error ? scanErr.message : scanErr);
    }

    // If no member page was detected (e.g. scanned PDF with no text layer), include first `maxPages` pages
    if (selectedSet.size === 1) {
      for (let p = 2; p <= Math.min(totalPages, maxPages); p += 1) {
        selectedSet.add(p);
      }
    }

    const selectedPages = Array.from(selectedSet).sort((a, b) => a - b);
    const outDoc = await PDFDocument.create();
    const zeroBasedIndices = selectedPages.map((p) => p - 1);
    const copied = await outDoc.copyPages(srcDoc, zeroBasedIndices);
    for (const page of copied) {
      outDoc.addPage(page);
    }
    const trimmedBytes = await outDoc.save();
    return {
      buffer: Buffer.from(trimmedBytes),
      totalPages,
      selectedPages,
    };
  } catch (err) {
    console.warn('[PDF Trim Fallback]', err instanceof Error ? err.message : err);
    return { buffer, totalPages: null, selectedPages: [] };
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert mammoth HTML to clean structured Markdown keeping <table> columns intact
 * so AI extracts multi-column team member tables accurately.
 */
function htmlToStructuredText(html: string): string {
  let out = html.replace(/<table[\s\S]*?<\/table>/gi, (tableHtml) => {
    const rows: string[] = [];
    const trMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    for (const tr of trMatches) {
      const cellMatches = tr.match(/<t[hd][\s\S]*?<\/t[hd]>/gi) ?? [];
      const cells = cellMatches.map((cell) => stripTags(cell).replace(/\|/g, '/'));
      if (cells.some((c) => c.length > 0)) {
        rows.push(`| ${cells.join(' | ')} |`);
      }
    }
    return rows.length > 0 ? `\n\n${rows.join('\n')}\n\n` : '\n';
  });

  out = out
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ');

  out = decodeHtmlEntities(out.replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (out.length <= MAX_WORD_TEXT_CHARS) return out;

  const headPart = out.slice(0, 4200);
  const memberIdx = out.search(
    /(?:รายชื่อสมาชิก|สมาชิกทีม|คณะผู้จัดทำ|ผู้จัดทำ|รหัสบุคลากร|เบอร์ติดต่อ)/i,
  );
  if (memberIdx > 3600) {
    const tailSlice = out.slice(Math.max(0, memberIdx - 200), memberIdx + 3600);
    return `${headPart}\n\n[...ส่วนรายชื่อสมาชิก...]\n${tailSlice}`.slice(0, MAX_WORD_TEXT_CHARS);
  }
  return out.slice(0, MAX_WORD_TEXT_CHARS);
}

function buildExtractionPrompt(): string {
  return [
    'คุณเป็นผู้เชี่ยวชาญอ่านแบบฟอร์มโครงการพัฒนาคุณภาพโรงพยาบาล (FM-02.2-QI-031 ภาษาไทย/อังกฤษ)',
    'จงสกัดข้อมูลจากเอกสารที่แนบมาอย่างแม่นยำตามที่ปรากฏจริง แล้วตอบกลับเป็น JSON เท่านั้น:',
    '1. title: ชื่อผลงาน / ชื่อโครงการพัฒนา (เอาเฉพาะชื่อเรื่อง ไม่ต้องใส่เลขข้อ "1." หรือคำว่า "ชื่อผลงาน/โครงการ:") หากไม่พบให้คืน ""',
    `2. category: ประเภทผลงานพัฒนาคุณภาพ เช่น ${PROJECT_CATEGORIES.join(', ')} ให้ตรวจดูจากหัวตารางด้านบนสุดก่อน (เช่น "Plan Form : CQI" หรือ "Plan From : CQI" -> คืน "CQI") ห้ามนำข้อความตัวเลือกทีมเช่น "ดำเนินการภายในแผนก (Quality Improvement Team)" หรือ "ร่วมดำเนินการหลายแผนก" มาใส่แทน หากมี CQI/Kaizen/Lean/Innovation/R2R ระบุอยู่แล้ว แต่ถ้าไม่มีเลยค่อยคืนตามหัวข้อประเภทในเอกสาร`,
    '3. department: ชื่อหน่วยงาน / แผนก / หอผู้ป่วยเจ้าของผลงาน (เช่น จากช่อง "แผนก : Ward3B" -> คืน "Ward3B") หากไม่พบให้คืน ""',
    '4. contactPhone: เบอร์โทรศัพท์หรือเบอร์ภายในสำหรับติดต่อ หากไม่มีเบอร์โทรในเอกสารให้คืน "" (ห้ามนำอีเมลมาใส่เป็นเบอร์โทร)',
    '5. members: รายชื่อสมาชิกทีมจากตารางหัวข้อ "6. รายชื่อสมาชิก" (หรือหัวข้อรายชื่อสมาชิก/คณะผู้จัดทำ) เป็นหลัก เป็น array ของ { fullName, employeeId, position, department }:',
    '   - ดึงเฉพาะแถวที่มี "ชื่อ-นามสกุล" จริงเท่านั้น (ข้ามแถวว่างที่ไม่มีชื่อคน แม้แถวนั้นจะมีคำว่า เลขานุการ/สมาชิก หรือหน่วยงาน)',
    '   - fullName: ชื่อ-นามสกุลตามในตาราง (ตัดเลขลำดับ "1." ข้างหน้าออก)',
    '   - employeeId: รหัสบุคลากร / รหัสพนักงาน ของคนนั้น (ถ้าไม่มีให้คืน "")',
    '   - position: ตำแหน่งในโครงการของคนนั้น (เช่น หัวหน้าโครงการ, เลขานุการ, ผู้ร่วมโครงการ) ตามคอลัมน์ตำแหน่ง (ถ้าไม่มีให้คืน "")',
    '   - department: หน่วยงานของคนนั้นตามคอลัมน์หน่วยงาน (ถ้าไม่มีให้คืน "")',
    '   - หากมีตาราง "รายชื่อสมาชิก" แล้ว ไม่ต้องเพิ่ม "หัวหน้าโครงการ" จากหน้า 1 ซ้ำเข้าไปอีก (ใช้หัวหน้าโครงการจากหน้า 1 เฉพาะกรณีที่เอกสารไม่มีตารางรายชื่อสมาชิกเลย)',
    '6. objectives: วัตถุประสงค์ของโครงการตามที่ระบุในเอกสาร (ตรวจจากหัวข้อ "วัตถุประสงค์", "ความมุ่งหมาย", "เป้าหมาย", หรือ "Objective") ให้คัดลอกมาให้ครบถ้วนทุกข้อ ทุกบรรทัด และทุกตัวเลข/ร้อยละตามจริง ห้ามย่อหรือตัดทอน หากมีหลายข้อให้ขึ้นบรรทัดใหม่เรียงข้อให้อ่านง่าย หากไม่พบให้คืน ""',
    '7. expectedOutcomes: ผลที่คาดว่าจะได้รับตามที่ระบุในเอกสาร (ตรวจจากหัวข้อ "ผลที่คาดว่าจะได้รับ", "ประโยชน์ที่คาดว่าจะได้รับ", "ประโยชน์ที่ได้รับ", "ผลลัพธ์ที่คาดหวัง", "ผลที่คาดว่าจะเกิด", "ผลกระทบที่คาดว่าจะเกิด", หรือ "ตัวชี้วัด/เป้าหมายผลลัพธ์" / "Expected Outcome") ให้คัดลอกมาให้ครบทุกข้อตามจริง หากมีหลายข้อให้ขึ้นบรรทัดใหม่ หากไม่มีเลยจริง ๆ จึงค่อยคืน ""',
    '8. summary: สรุปเนื้อหาสำคัญของโครงการแบบสั้น 2-3 ประโยค (ครอบคลุมสภาพปัญหา เป้าหมาย และแนวทางพัฒนา) เป็นภาษาไทยกระชับ เพื่อให้ Admin และกรรมการอ่านภาพรวมได้ทันที หากไม่พบเนื้อหาให้คืน ""',
    'กฎสำคัญ: อ่านให้ตรงตามคอลัมน์จริง ห้ามสลับคอลัมน์ ห้ามใส่ "-", "ไม่ระบุ", "N/A" และห้ามเดาหรือแต่งข้อมูลที่ไม่มีในเอกสารเด็ดขาด',
  ].join('\n');
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    category: { type: Type.STRING },
    department: { type: Type.STRING },
    contactPhone: { type: Type.STRING },
    members: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fullName: { type: Type.STRING },
          employeeId: { type: Type.STRING },
          position: { type: Type.STRING },
          department: { type: Type.STRING },
        },
        required: ['fullName', 'employeeId', 'position', 'department'],
      },
    },
    objectives: { type: Type.STRING },
    expectedOutcomes: { type: Type.STRING },
    summary: { type: Type.STRING },
  },
  required: ['title', 'category', 'department', 'contactPhone', 'members', 'objectives', 'expectedOutcomes', 'summary'],
};

async function callGeminiWithFallback(params: {
  apiKey: string;
  primaryModel: string;
  contents: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
  timeoutMs: number;
}): Promise<{ text: string; modelUsed: string }> {
  const ai = getAiClient(params.apiKey);
  const candidates = getModelFallbackChain(params.primaryModel);

  let lastError: unknown = null;
  for (const model of candidates) {
    try {
      const thinkingConfig = buildThinkingConfigForModel(model);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          abortSignal: AbortSignal.timeout(params.timeoutMs),
          temperature: 0,
          maxOutputTokens: 2560,
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });
      return { text: (response.text ?? '').trim(), modelUsed: model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[AI Fallback] model=${model} failed: ${msg.slice(0, 140)}`);
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(msg)) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error('All Gemini models failed');
}

async function extractPdfText(buffer: Buffer, pageNumbers: number[]): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const pageTexts: string[] = [];
  try {
    const targets =
      pageNumbers.length > 0
        ? pageNumbers
        : Array.from({ length: Math.min(pdf.numPages, MAX_SELECTED_PDF_PAGES) }, (_, i) => i + 1);

    for (const pageNum of targets) {
      if (pageNum < 1 || pageNum > pdf.numPages) continue;
      const page = await pdf.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        let out = '';
        for (const item of textContent.items) {
          if (!('str' in item)) continue;
          out += item.str;
          out += 'hasEOL' in item && item.hasEOL ? '\n' : ' ';
        }
        const trimmed = out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        if (trimmed) {
          pageTexts.push(`--- หน้า ${pageNum} ---\n${trimmed}`);
        }
      } finally {
        page.cleanup();
      }
    }
  } finally {
    await pdf.cleanup();
  }
  return pageTexts.join('\n\n').slice(0, MAX_WORD_TEXT_CHARS);
}

function cleanJsonResponseText(raw: string): string {
  let text = raw.trim();
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  return text;
}

async function callLocalOpenAiCompatible(params: {
  baseUrl: string;
  model: string;
  userPrompt: string;
  timeoutMs: number;
}): Promise<{ text: string; modelUsed: string }> {
  const endpoint = `${params.baseUrl}/v1/chat/completions`;
  const baseBody = {
    model: params.model,
    temperature: 0,
    max_tokens: 2560,
    messages: [
      {
        role: 'system',
        content:
          'You are a precise document data extraction assistant. Respond with a single valid JSON object only, without markdown fences or extra commentary.',
      },
      {
        role: 'user',
        content: params.userPrompt,
      },
    ],
  };

  let response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(params.timeoutMs),
    body: JSON.stringify({ ...baseBody, response_format: { type: 'json_object' } }),
  });

  // Fallback if the local server does not support response_format: json_object
  if (response.status === 400) {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(params.timeoutMs),
      body: JSON.stringify(baseBody),
    });
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Local AI HTTP ${response.status}: ${errBody.slice(0, 200)}`);
  }

  const payload = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content ?? '';
  return {
    text: cleanJsonResponseText(content),
    modelUsed: payload.model || params.model,
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'quality-center-demo' });
  });

  // Shared Store Sync APIs (allows localhost, LAN IP, and multiple devices to share identical data)
  app.get('/api/store', async (_req, res) => {
    const state = await readSharedStore();
    if (!state) {
      res.json({ ok: true, exists: false, state: null });
      return;
    }
    res.json({ ok: true, exists: true, state });
  });

  app.put('/api/store', async (req, res) => {
    try {
      const body = req.body as Partial<SharedStorePayload>;
      if (!body || !Array.isArray(body.projects) || !Array.isArray(body.accounts)) {
        res.status(400).json({ ok: false, error: 'Invalid store payload' });
        return;
      }
      const saved = await writeSharedStore({
        version: body.version ?? 2,
        projects: body.projects,
        accounts: body.accounts,
        scheduleSlots: Array.isArray(body.scheduleSlots) ? body.scheduleSlots : [],
        notifications: Array.isArray(body.notifications) ? body.notifications : [],
        activityLogs: Array.isArray(body.activityLogs) ? body.activityLogs.slice(0, 500) : [],
        evaluationConfig: body.evaluationConfig,
        heroBanners: Array.isArray(body.heroBanners) ? body.heroBanners : undefined,
      });
      res.json({ ok: true, state: saved });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to persist store';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/store/reset', async (req, res) => {
    try {
      const body = req.body as Partial<SharedStorePayload>;
      await ensureDataDirs();
      const existingFiles = await fsp.readdir(UPLOADS_DIR).catch(() => []);
      await Promise.all(
        existingFiles.map((name) => fsp.unlink(path.join(UPLOADS_DIR, name)).catch(() => undefined)),
      );
      if (body && Array.isArray(body.projects) && Array.isArray(body.accounts)) {
        const saved = await writeSharedStore({
          version: body.version ?? 2,
          projects: body.projects,
          accounts: body.accounts,
          scheduleSlots: Array.isArray(body.scheduleSlots) ? body.scheduleSlots : [],
          notifications: Array.isArray(body.notifications) ? body.notifications : [],
          activityLogs: Array.isArray(body.activityLogs) ? body.activityLogs.slice(0, 500) : [],
          evaluationConfig: body.evaluationConfig,
          heroBanners: Array.isArray(body.heroBanners) ? body.heroBanners : undefined,
        });
        res.json({ ok: true, state: saved });
        return;
      }
      if (fs.existsSync(STORE_FILE_PATH)) {
        await fsp.unlink(STORE_FILE_PATH);
      }
      res.json({ ok: true, state: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset store';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/files/:fileId', upload.single('file'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ ok: false, error: 'Missing file' });
        return;
      }
      const safeId = sanitizeFileId(req.params.fileId);
      await ensureDataDirs();
      const filePath = path.join(UPLOADS_DIR, safeId);
      const metaPath = path.join(UPLOADS_DIR, `${safeId}.meta.json`);
      await fsp.writeFile(filePath, file.buffer);
      await fsp.writeFile(
        metaPath,
        JSON.stringify({ mimeType: file.mimetype || 'application/octet-stream' }),
        'utf8',
      );
      res.json({ ok: true, fileId: safeId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save file';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.get('/api/files/:fileId', async (req, res) => {
    try {
      const safeId = sanitizeFileId(req.params.fileId);
      const filePath = path.join(UPLOADS_DIR, safeId);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ ok: false, error: 'File not found' });
        return;
      }

      // Role-based access verification when project metadata is stored in shared store
      const shared = await readSharedStore();
      if (shared && Array.isArray(shared.projects)) {
        const ownerProject = (shared.projects as Array<Record<string, unknown>>).find((p) => {
          const abs = p.abstractFile as { id?: string } | null | undefined;
          const full = p.fullSubmissionFile as { id?: string } | null | undefined;
          const fin = p.finalSubmissionFile as { id?: string } | null | undefined;
          const hist = Array.isArray(p.fileHistory) ? (p.fileHistory as Array<{ id?: string }>) : [];
          return (
            abs?.id === safeId ||
            full?.id === safeId ||
            fin?.id === safeId ||
            hist.some((f) => f?.id === safeId)
          );
        });

        if (ownerProject && ownerProject.status !== 'Closed') {
          const viewerId = String(req.header('x-demo-user-id') ?? req.query.viewerId ?? '').trim();
          const viewerRole = String(req.header('x-demo-user-role') ?? req.query.viewerRole ?? '').trim();
          const allowed =
            viewerRole === 'admin' ||
            (viewerRole === 'user' && viewerId && ownerProject.ownerUserId === viewerId) ||
            (viewerRole === 'judge' &&
              viewerId &&
              (!ownerProject.assignedJudgeId || ownerProject.assignedJudgeId === viewerId));
          if (!allowed) {
            res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์เข้าถึงไฟล์ของโครงการนี้' });
            return;
          }
        }
      }
      let mimeType = 'application/octet-stream';
      const metaPath = path.join(UPLOADS_DIR, `${safeId}.meta.json`);
      if (fs.existsSync(metaPath)) {
        try {
          const meta = JSON.parse(await fsp.readFile(metaPath, 'utf8')) as { mimeType?: string };
          if (meta.mimeType) mimeType = meta.mimeType;
        } catch {
          // Ignore malformed meta
        }
      }
      res.setHeader('Content-Type', mimeType);
      res.sendFile(filePath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to read file';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.get('/api/ai/status', (_req, res) => {
    const localAi = getConfiguredLocalAi();
    if (localAi) {
      res.json({
        configured: true,
        model: localAi.model,
      });
      return;
    }
    const apiKey = getConfiguredApiKey();
    res.json({
      configured: Boolean(apiKey),
      model: getConfiguredModel(),
    });
  });

  app.post(
    '/api/abstract/extract',
    (req: Request, res: Response, next: NextFunction) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed';
          res.status(400).json({
            ok: false,
            code: 'UPLOAD_ERROR',
            error: `อัปโหลดไฟล์ไม่สำเร็จ: ${msg}`,
          });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      const startedAt = Date.now();
      try {
        const file = req.file;
        if (!file) {
          res.status(400).json({
            ok: false,
            code: 'MISSING_FILE',
            error: 'กรุณาแนบไฟล์เอกสาร (.pdf, .docx หรือ .doc)',
          });
          return;
        }

        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const ext = path.extname(originalName).toLowerCase();
        if (!['.pdf', '.docx', '.doc'].includes(ext)) {
          res.status(400).json({
            ok: false,
            code: 'UNSUPPORTED_FILE_TYPE',
            error: 'รองรับเฉพาะไฟล์ .pdf, .docx และ .doc เท่านั้น',
          });
          return;
        }

        if (ext === '.doc') {
          res.status(422).json({
            ok: false,
            code: 'LEGACY_DOC_UNSUPPORTED_FOR_AI',
            error:
              'ระบบแนบไฟล์ .doc ได้ แต่การอ่านข้อมูลอัตโนมัติรองรับเฉพาะ .pdf และ .docx (แนะนำให้บันทึกเป็น .docx หรือ .pdf)',
          });
          return;
        }

        const forceRefresh = req.query.force === 'true';
        const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

        if (!forceRefresh) {
          const cached = extractionCache.get(fileHash);
          if (cached) {
            const totalMs = Date.now() - startedAt;
            res.json({
              ok: true,
              model: cached.model,
              source: 'cache',
              elapsedMs: totalMs,
              timings: { parseMs: 0, ruleMs: 0, aiMs: 0, totalMs },
              meta: cached.meta,
              data: cached.data,
              missingFields: cached.missingFields,
            });
            return;
          }
        }

        const localAi = getConfiguredLocalAi();
        const apiKey = localAi ? '' : getConfiguredApiKey();
        if (!localAi && !apiKey) {
          res.status(503).json({
            ok: false,
            code: 'AI_NOT_CONFIGURED',
            error:
              'ระบบ AI ยังไม่ได้ตั้งค่า LOCAL_AI_BASE_URL หรือ GEMINI_API_KEY ในไฟล์ .env (สามารถกรอกข้อมูลในฟอร์มด้วยตนเองได้ตามปกติ)',
          });
          return;
        }

        const primaryModel = localAi ? localAi.model : getConfiguredModel();
        const prompt = buildExtractionPrompt();

        const parseStart = Date.now();
        let contents: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];
        let localUserPrompt = '';
        let totalPages: number | null = null;
        let parsedPages: number | null = null;
        let selectedPagesLabel = '-';
        let sentBytes = file.size;
        let inputChars = 0;

        if (ext === '.pdf') {
          // Smart Page Selection: Page 1 + any page containing "รายชื่อสมาชิก / รหัสบุคลากร / เบอร์ติดต่อ"
          const trimmed = await selectRelevantPdfPages(file.buffer, MAX_SELECTED_PDF_PAGES);
          totalPages = trimmed.totalPages;
          parsedPages = trimmed.selectedPages.length || trimmed.totalPages;
          selectedPagesLabel =
            trimmed.selectedPages.length > 0 ? trimmed.selectedPages.join(',') : '-';

          if (localAi) {
            const pdfText = await extractPdfText(file.buffer, trimmed.selectedPages);
            if (!pdfText) {
              res.status(422).json({
                ok: false,
                code: 'EMPTY_DOCUMENT',
                error:
                  'ไม่พบข้อความในไฟล์ PDF นี้ (อาจเป็นไฟล์สแกนรูปภาพ) กรุณาตรวจสอบไฟล์หรือกรอกข้อมูลด้วยตนเอง',
              });
              return;
            }
            inputChars = pdfText.length;
            sentBytes = Buffer.byteLength(pdfText, 'utf8');
            localUserPrompt = `${prompt}\n\n--- เนื้อหาเอกสาร (${originalName}) ---\n${pdfText}`;
          } else {
            sentBytes = trimmed.buffer.length;
            contents = [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: trimmed.buffer.toString('base64'),
                },
              },
              { text: prompt },
            ];
          }
        } else {
          // Convert .docx to HTML first to preserve table columns cleanly as Markdown tables
          const htmlResult = await mammoth.convertToHtml({ buffer: file.buffer });
          const structuredText = htmlToStructuredText(htmlResult.value);
          if (!structuredText) {
            res.status(422).json({
              ok: false,
              code: 'EMPTY_DOCUMENT',
              error: 'ไม่พบข้อความในไฟล์ Word (.docx) นี้ กรุณาตรวจสอบไฟล์หรือกรอกข้อมูลด้วยตนเอง',
            });
            return;
          }
          inputChars = structuredText.length;
          sentBytes = Buffer.byteLength(structuredText, 'utf8');
          localUserPrompt = `${prompt}\n\n--- เนื้อหาเอกสาร (${originalName}) ---\n${structuredText}`;
          contents = [
            {
              text: localUserPrompt,
            },
          ];
        }
        const parseMs = Date.now() - parseStart;

        const aiStart = Date.now();
        const { text: rawText, modelUsed } = localAi
          ? await callLocalOpenAiCompatible({
              baseUrl: localAi.baseUrl,
              model: localAi.model,
              userPrompt: localUserPrompt,
              timeoutMs: LOCAL_AI_TIMEOUT_MS,
            })
          : await callGeminiWithFallback({
              apiKey,
              primaryModel,
              contents,
              timeoutMs: AI_REQUEST_TIMEOUT_MS,
            });
        const aiMs = Date.now() - aiStart;

        const parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
        const data: ExtractedData = {
          title: sanitizeOptionalText(parsed.title),
          category: normalizeCategory(parsed.category),
          department: normalizeDepartment(parsed.department),
          contactPhone: sanitizeOptionalText(parsed.contactPhone),
          members: normalizeMembers(parsed.members),
          objectives: sanitizeMultilineText(parsed.objectives),
          expectedOutcomes: sanitizeMultilineText(parsed.expectedOutcomes),
          summary: sanitizeMultilineText(parsed.summary),
        };
        const missingFields = computeMissingFields(data);
        const totalMs = Date.now() - startedAt;

        const timings: ExtractionTimings = { parseMs, ruleMs: 0, aiMs, totalMs };
        const meta: ExtractionMeta = {
          fileSizeBytes: file.size,
          sentBytes,
          totalPages,
          parsedPages,
          inputChars,
        };

        console.log(
          `[Extract] ${originalName} (${ext}) model=${modelUsed} selectedPages=[${selectedPagesLabel}]/${totalPages ?? '-'} sent=${sentBytes}B parse=${parseMs}ms ai=${aiMs}ms total=${totalMs}ms members=${data.members.length}`,
        );

        setCacheEntry(fileHash, {
          data,
          missingFields,
          model: modelUsed,
          source: 'ai',
          meta,
        });

        res.json({
          ok: true,
          model: modelUsed,
          source: 'ai',
          elapsedMs: totalMs,
          timings,
          meta,
          data,
          missingFields,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('[AI Extract Error]', message);
        const isTimeout = /timeout|abort/i.test(message);
        res.status(isTimeout ? 504 : 500).json({
          ok: false,
          code: isTimeout ? 'EXTRACTION_TIMEOUT' : 'EXTRACTION_FAILED',
          error: isTimeout
            ? 'การเชื่อมต่อ AI ใช้เวลานานเกินกำหนด กรุณาลองกดอ่านใหม่อีกครั้ง หรือกรอกข้อมูลด้วยตนเอง'
            : `ไม่สามารถอ่านข้อมูลจากไฟล์ด้วย AI ได้ (${message}) กรุณาตรวจสอบ API Key หรือกรอกข้อมูลด้วยตนเอง`,
        });
      }
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Quality Center Demo server running:`);
    console.log(`  ➜  Local:   http://localhost:${PORT}`);
    for (const url of getNetworkUrls(PORT)) {
      console.log(`  ➜  Network: ${url}`);
    }
  });
}

startServer();
