import type { QualityProject, UploadedFileMeta } from '../types/quality';
import {
  formatFileSize,
  formatThaiDate,
  formatThaiDateTime,
  getStatusMeta,
} from '../utils/workflowEngine';

const IDB_NAME = 'quality_center_files_v1';
const IDB_STORE = 'files';

function openFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveUploadedFileBlob(fileId: string, blob: Blob): Promise<void> {
  try {
    const db = await openFilesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(blob, fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store file blob'));
    });
    db.close();
  } catch {
    // Gracefully ignore in restricted environments
  }

  // Also upload to shared backend so other browsers/devices on LAN can preview/download it
  try {
    const formData = new FormData();
    formData.append('file', blob, fileId);
    await fetch(`/api/files/${encodeURIComponent(fileId)}`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    // Gracefully ignore if offline
  }
}

function getActiveViewerHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('hospital_quality_center_demo_v1');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {
      currentUserId?: string | null;
      accounts?: Array<{ id: string; role: string }>;
    };
    if (!parsed.currentUserId || !Array.isArray(parsed.accounts)) return {};
    const acc = parsed.accounts.find((a) => a.id === parsed.currentUserId);
    if (!acc) return {};
    return {
      'x-demo-user-id': acc.id,
      'x-demo-user-role': acc.role,
    };
  } catch {
    return {};
  }
}

export async function getUploadedFileBlob(fileId: string): Promise<Blob | null> {
  try {
    const db = await openFilesDb();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(fileId);
      req.onsuccess = () => {
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read file blob'));
    });
    db.close();
    if (result) return result;
  } catch {
    // Fallback to shared backend
  }

  try {
    const res = await fetch(`/api/files/${encodeURIComponent(fileId)}`, {
      headers: getActiveViewerHeaders(),
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    // Cache locally in IndexedDB for faster subsequent access
    try {
      const db = await openFilesDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(blob, fileId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to cache file blob'));
      });
      db.close();
    } catch {
      // Ignore IndexedDB errors
    }
    return blob;
  } catch {
    return null;
  }
}

export async function clearUploadedFileBlobs(): Promise<void> {
  try {
    const db = await openFilesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clear file store'));
    });
    db.close();
  } catch {
    // Ignore in restricted environments
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    let current = '';
    const tokens = para.split(/(\s+)/);
    for (const token of tokens) {
      const candidate = current + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else if (current) {
        lines.push(current.trimEnd());
        if (ctx.measureText(token).width <= maxWidth) {
          current = token.trimStart();
        } else {
          // Break long Thai phrase without spaces character-by-character
          let chunk = '';
          for (const ch of token) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      } else {
        let chunk = '';
        for (const ch of token) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
    if (current.trim()) {
      lines.push(current.trimEnd());
    }
  }
  return lines;
}

function buildSingleImagePdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidthPx: number,
  imgHeightPx: number,
): Blob {
  // Standard A4 in PDF points (72 dpi): 595.28 x 841.89
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  const startObj = (id: number) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr('\nendobj\n');

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  // 2: Pages
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  endObj();

  // 3: Page
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`,
  );
  endObj();

  // 4: Image XObject (DCTDecode JPEG)
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream');
  endObj();

  // 5: Content stream drawing image full-page
  const drawCmd = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im1 Do\nQ`;
  const drawBytes = encoder.encode(drawCmd);
  startObj(5);
  pushStr(`<< /Length ${drawBytes.length} >>\nstream\n`);
  pushBytes(drawBytes);
  pushStr('\nendstream');
  endObj();

  // Xref table
  const xrefOffset = byteLength;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i += 1) {
    const off = String(offsets[i]).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const merged = new Uint8Array(byteLength);
  let cursor = 0;
  for (const part of chunks) {
    merged.set(part, cursor);
    cursor += part.length;
  }

  return new Blob([merged], { type: 'application/pdf' });
}

export function buildThaiProjectPdfBlob(
  project: QualityProject,
  fileMeta: UploadedFileMeta,
): Blob {
  if (typeof document === 'undefined') {
    return new Blob([`%PDF-1.4\n% ${project.projectCode}`], { type: 'application/pdf' });
  }

  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new Blob([`%PDF-1.4\n% ${project.projectCode}`], { type: 'application/pdf' });
  }

  const fontSans = '"IBM Plex Sans Thai", "Noto Sans Thai", "Sarabun", sans-serif';
  const fontMono = '"IBM Plex Mono", monospace';
  const statusMeta = getStatusMeta(project.status);

  // Page background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top Header Band
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, width, 168);

  ctx.fillStyle = '#DBEAFE';
  ctx.font = `600 20px ${fontMono}`;
  ctx.fillText(`QUALITY CENTER · HOSPITAL PDCA DOCUMENT (STEP ${fileMeta.step})`, 84, 62);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 36px ${fontSans}`;
  ctx.fillText('เอกสารประกอบผลงานพัฒนาคุณภาพโรงพยาบาล', 84, 118);

  let y = 230;
  const contentWidth = width - 168;

  // Project Code & File Info
  ctx.fillStyle = '#1D4ED8';
  ctx.font = `600 22px ${fontMono}`;
  ctx.fillText(`${project.projectCode}  ·  ${project.category}  ·  ${statusMeta.stepLabel}`, 84, y);
  y += 46;

  // Project Title
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 32px ${fontSans}`;
  const titleLines = wrapLines(ctx, project.title, contentWidth);
  for (const line of titleLines.slice(0, 3)) {
    ctx.fillText(line, 84, y);
    y += 44;
  }
  y += 16;

  // Metadata Box
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(84, y, contentWidth, 210);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(84, y, contentWidth, 210);

  ctx.fillStyle = '#334155';
  ctx.font = `500 22px ${fontSans}`;
  ctx.fillText(`หน่วยงาน: ${project.department}`, 112, y + 48);
  ctx.fillText(`ผู้รับผิดชอบหลัก: ${project.ownerName}  (โทร ${project.contactPhone})`, 112, y + 88);
  ctx.fillText(`สมาชิกทีม: ${project.members.join(', ')}`, 112, y + 128);
  ctx.fillText(
    `สถานะปัจจุบัน: ${statusMeta.thaiLabel}  |  ไฟล์: ${fileMeta.fileName} (${formatFileSize(fileMeta.fileSizeBytes)})`,
    112,
    y + 168,
  );
  y += 260;

  // Section 1: Abstract
  ctx.fillStyle = '#1D4ED8';
  ctx.font = `700 24px ${fontSans}`;
  ctx.fillText(
    fileMeta.step === 4 && project.finalAbstractText
      ? 'บทคัดย่อฉบับสุดท้าย (Final Abstract)'
      : 'บทคัดย่อโครงการ (Abstract)',
    84,
    y,
  );
  y += 14;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(84, y, contentWidth, 2);
  y += 38;

  ctx.fillStyle = '#1E293B';
  ctx.font = `400 24px ${fontSans}`;
  const abstractBody =
    fileMeta.step === 4 && project.finalAbstractText
      ? project.finalAbstractText
      : project.abstractText;
  const abstractLines = wrapLines(ctx, abstractBody, contentWidth);
  for (const line of abstractLines.slice(0, 14)) {
    ctx.fillText(line, 84, y);
    y += 38;
  }
  y += 28;

  // Section 2: Appointments
  if (project.planAppointment || project.finalAppointment) {
    ctx.fillStyle = '#0F766E';
    ctx.font = `700 24px ${fontSans}`;
    ctx.fillText('กำหนดการนัดหมายนำเสนอผลงาน', 84, y);
    y += 14;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(84, y, contentWidth, 2);
    y += 36;

    ctx.fillStyle = '#334155';
    ctx.font = `400 22px ${fontSans}`;
    if (project.planAppointment) {
      ctx.fillText(
        `• กิจกรรมที่ 1 (นำเสนอแผน Step 1): ${formatThaiDate(project.planAppointment.date)} เวลา ${project.planAppointment.timeSlot} — ${project.planAppointment.location}`,
        84,
        y,
      );
      y += 36;
    }
    if (project.finalAppointment) {
      ctx.fillText(
        `• กิจกรรมที่ 2 (นำเสนอสุดท้าย Step 4): ${formatThaiDate(project.finalAppointment.date)} เวลา ${project.finalAppointment.timeSlot} — ${project.finalAppointment.location}`,
        84,
        y,
      );
      y += 36;
    }
    y += 24;
  }

  // Section 3: Comments / Coaching
  if (project.comments.length > 0 && y < height - 280) {
    ctx.fillStyle = '#6D28D9';
    ctx.font = `700 24px ${fontSans}`;
    ctx.fillText('ข้อเสนอแนะจากผู้ดูแลระบบและคณะกรรมการ (Coaching)', 84, y);
    y += 14;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(84, y, contentWidth, 2);
    y += 36;

    ctx.font = `400 21px ${fontSans}`;
    for (const cmt of project.comments.slice(-3)) {
      if (y > height - 150) break;
      ctx.fillStyle = '#0F172A';
      ctx.fillText(
        `[${cmt.authorRole.toUpperCase()} · Step ${cmt.step}] ${cmt.authorName} (${formatThaiDateTime(cmt.createdAt)})`,
        84,
        y,
      );
      y += 30;
      ctx.fillStyle = '#475569';
      const cmtLines = wrapLines(ctx, cmt.comment, contentWidth - 20);
      for (const l of cmtLines.slice(0, 3)) {
        if (y > height - 120) break;
        ctx.fillText(l, 100, y);
        y += 30;
      }
      y += 12;
    }
  }

  // Footer
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(84, height - 104, contentWidth, 2);
  ctx.fillStyle = '#64748B';
  ctx.font = `400 18px ${fontSans}`;
  ctx.fillText(
    `สร้างจากระบบ Quality Center Demo · อัปโหลดโดย ${fileMeta.uploadedBy} เมื่อ ${formatThaiDateTime(fileMeta.uploadedAt)}`,
    84,
    height - 64,
  );

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const jpegBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    jpegBytes[i] = binary.charCodeAt(i);
  }

  return buildSingleImagePdfFromJpeg(jpegBytes, width, height);
}

export async function resolvePreviewPdfBlob(
  project: QualityProject,
  fileMeta: UploadedFileMeta,
): Promise<{ blob: Blob; isOriginalPdf: boolean }> {
  const stored = await getUploadedFileBlob(fileMeta.id);
  if (stored && (stored.type === 'application/pdf' || fileMeta.fileType === 'PDF')) {
    return {
      blob: stored.type === 'application/pdf' ? stored : new Blob([stored], { type: 'application/pdf' }),
      isOriginalPdf: true,
    };
  }
  return {
    blob: buildThaiProjectPdfBlob(project, fileMeta),
    isOriginalPdf: false,
  };
}

export async function downloadProjectDocument(
  project: QualityProject,
  fileMeta: UploadedFileMeta,
  forcePdf = false,
): Promise<void> {
  const stored = await getUploadedFileBlob(fileMeta.id);
  let downloadBlob: Blob;
  let downloadName = fileMeta.fileName;

  if (stored && (!forcePdf || fileMeta.fileType === 'PDF')) {
    downloadBlob = stored;
  } else {
    downloadBlob = buildThaiProjectPdfBlob(project, fileMeta);
    if (!downloadName.toLowerCase().endsWith('.pdf')) {
      downloadName = `${downloadName.replace(/\.[^.]+$/, '')}.pdf`;
    }
  }

  const url = URL.createObjectURL(downloadBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = downloadName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
