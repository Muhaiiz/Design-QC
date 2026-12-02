import * as XLSX from 'xlsx';
import type { QualityProject } from '../types/quality';
import {
  formatThaiDate,
  formatThaiDateTime,
  getFinalDeliverableFiles,
  getLatestStepVersionLabel,
  getMedalMeta,
  getProjectDepartmentMedal,
  getStatusMeta,
} from '../utils/workflowEngine';

export interface ExportRow {
  รหัสโครงการ: string;
  ชื่อผลงาน: string;
  ประเภทผลงาน: string;
  หน่วยงาน: string;
  เหรียญระดับขั้นหน่วยงาน: string;
  ผู้รับผิดชอบหลัก: string;
  รายชื่อสมาชิก: string;
  เบอร์ติดต่อ: string;
  กรรมการผู้พิจารณา: string;
  ขั้นตอนPDCA: string;
  สถานะปัจจุบัน: string;
  บทสรุปAI: string;
  ไฟล์แผนงาน_PLAN: string;
  ไฟล์ผลงาน_DO: string;
  Versionที่อนุมัติ_STUDY: string;
  สถานะไฟล์ฉบับสุดท้าย_CLOSED: string;
  ไฟล์ฉบับสุดท้าย_CLOSED: string;
  ลิงก์ไฟล์ฉบับสุดท้าย: string;
  กำหนดการนำเสนอผลงาน: string;
  สถานที่นำเสนอ: string;
  ยืนยันนำเสนอเสร็จสิ้นเมื่อ: string;
  ความเห็นกรรมการและAdminล่าสุด: string;
  อัปเดตล่าสุด: string;
}

export function buildProjectExportRows(projects: QualityProject[]): ExportRow[] {
  return projects.map((p) => {
    const meta = getStatusMeta(p.status);
    const deptMedal = getProjectDepartmentMedal(p, projects);
    const medalLabel = getMedalMeta(deptMedal.tier).thaiLabel;
    const latestComment = p.comments.length > 0 ? p.comments[p.comments.length - 1] : null;
    const finalDeliverables = getFinalDeliverableFiles(p);
    const primaryFinalFile = finalDeliverables[0] ?? p.finalSubmissionFile;
    const finalSchedule = p.finalAppointment
      ? `${formatThaiDate(p.finalAppointment.date)} เวลา ${p.finalAppointment.timeSlot}`
      : '-';
    const finalStatusText =
      p.finalFileStatus === 'Confirmed Original'
        ? 'ยืนยันไฟล์เดิมจาก STUDY'
        : p.finalFileStatus === 'Replaced'
          ? 'แก้ไข/อัปโหลดไฟล์ใหม่ใน CLOSED'
          : p.finalFileStatus === 'Pending Confirm'
            ? 'รอ User ยืนยันไฟล์'
            : '-';

    return {
      รหัสโครงการ: p.projectCode,
      ชื่อผลงาน: p.title,
      ประเภทผลงาน: p.category,
      หน่วยงาน: p.department,
      เหรียญระดับขั้นหน่วยงาน: medalLabel,
      ผู้รับผิดชอบหลัก: p.ownerName,
      รายชื่อสมาชิก: p.members.join(', '),
      เบอร์ติดต่อ: p.contactPhone,
      กรรมการผู้พิจารณา: p.assignedJudgeName || '-',
      ขั้นตอนPDCA: meta.stepLabel,
      สถานะปัจจุบัน: `${meta.thaiLabel} (${p.status})`,
      บทสรุปAI: p.aiSummary || p.abstractText || '-',
      ไฟล์แผนงาน_PLAN: p.abstractFile ? p.abstractFile.fileName : '-',
      ไฟล์ผลงาน_DO: p.fullSubmissionFile
        ? `${p.fullSubmissionFile.fileName} (${getLatestStepVersionLabel(p, 2) || 'Result v1'})`
        : '-',
      Versionที่อนุมัติ_STUDY: p.approvedWorkVersion || '-',
      สถานะไฟล์ฉบับสุดท้าย_CLOSED: finalStatusText,
      ไฟล์ฉบับสุดท้าย_CLOSED: primaryFinalFile ? primaryFinalFile.fileName : '-',
      ลิงก์ไฟล์ฉบับสุดท้าย: primaryFinalFile ? primaryFinalFile.mockUrl : '-',
      กำหนดการนำเสนอผลงาน: finalSchedule,
      สถานที่นำเสนอ: p.finalAppointment ? p.finalAppointment.location : '-',
      ยืนยันนำเสนอเสร็จสิ้นเมื่อ: p.presentationCompletedAt
        ? formatThaiDateTime(p.presentationCompletedAt)
        : '-',
      ความเห็นกรรมการและAdminล่าสุด: latestComment
        ? `[${latestComment.authorRole.toUpperCase()}] ${latestComment.authorName}: ${latestComment.comment}`
        : '-',
      อัปเดตล่าสุด: formatThaiDateTime(p.updatedAt),
    };
  });
}

export function exportProjectsToExcel(
  projects: QualityProject[],
  filenamePrefix = 'quality-center-projects',
): void {
  const rows = buildProjectExportRows(projects);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Quality_Projects');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${stamp}.xlsx`);
}

function escapeCsvCell(value: string): string {
  const safe = String(value ?? '');
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportProjectsToCsv(
  projects: QualityProject[],
  filenamePrefix = 'quality-center-projects',
): void {
  const rows = buildProjectExportRows(projects);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]) as Array<keyof ExportRow>;
  const lines = [
    headers.map((h) => escapeCsvCell(String(h))).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];

  // UTF-8 BOM so Thai characters open cleanly in Microsoft Excel
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
