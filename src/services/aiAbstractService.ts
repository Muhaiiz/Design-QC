import type { ProjectCategory, TeamMemberDetail } from '../types/quality';

export interface AiExtractedAbstract {
  title: string;
  category: ProjectCategory | null;
  department: string | null;
  projectLeader?: string;
  contactPhone: string;
  members: TeamMemberDetail[];
  objectives?: string;
  expectedOutcomes?: string;
  summary?: string;
}

export interface AiExtractTimings {
  parseMs: number;
  ruleMs: number;
  aiMs: number;
  totalMs: number;
}

export interface AiExtractResponse {
  ok: boolean;
  code?: string;
  error?: string;
  model?: string;
  source?: 'rule-based' | 'hybrid' | 'ai' | 'cache';
  elapsedMs?: number;
  timings?: AiExtractTimings;
  data?: AiExtractedAbstract;
  missingFields?: string[];
}

export interface AiStatusResponse {
  configured: boolean;
  model: string;
}

const FRONTEND_EXTRACT_TIMEOUT_MS = 130_000;
let activeExtractController: AbortController | null = null;

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, model: '' };
    return (await res.json()) as AiStatusResponse;
  } catch {
    return { configured: false, model: '' };
  }
}

export async function extractAbstractFromFile(
  file: File,
  options?: { force?: boolean },
): Promise<AiExtractResponse> {
  // Cancel any previous in-flight request to avoid duplicate concurrent AI calls
  if (activeExtractController) {
    activeExtractController.abort();
  }
  const controller = new AbortController();
  activeExtractController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), FRONTEND_EXTRACT_TIMEOUT_MS);

  const formData = new FormData();
  formData.append('file', file);

  const url = options?.force ? '/api/abstract/extract?force=true' : '/api/abstract/extract';

  try {
    const res = await fetch(url, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        code: 'BACKEND_RESTART_REQUIRED',
        error:
          'ยังไม่พบ API ฝั่งเซิร์ฟเวอร์ (กรุณาหยุดและรันคำสั่ง npm run dev ใหม่เพื่อให้เซิร์ฟเวอร์โหลดโค้ดล่าสุดและ .env)',
      };
    }
    const payload = (await res.json()) as AiExtractResponse;
    return payload;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'EXTRACTION_TIMEOUT',
        error: 'การอ่านข้อมูลใช้เวลานานเกินกำหนด กรุณาลองกดอ่านใหม่อีกครั้ง หรือกรอกข้อมูลด้วยตนเอง',
      };
    }
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ AI ได้ในขณะนี้ กรุณาตรวจสอบว่ากำลังรัน npm run dev อยู่',
    };
  } finally {
    window.clearTimeout(timeoutId);
    if (activeExtractController === controller) {
      activeExtractController = null;
    }
  }
}
