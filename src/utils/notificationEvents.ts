import type {
  AppNotification,
  NotificationEventType,
  QualityProject,
  UserRole,
} from '../types/quality';

export type NotificationDraft = Pick<
  AppNotification,
  'recipientRole' | 'recipientUserId' | 'title' | 'message' | 'hasIcs'
>;

export const DEMO_MAIL_CHANNEL = 'Gmail / Outlook (จำลองสำหรับเดโม่)';

interface EventTemplate {
  title: string;
  message: (p: QualityProject) => string;
  recipients: Array<'admin' | 'judge' | 'user'>;
  hasIcs?: boolean;
}

const EVENTS: Record<NotificationEventType, EventTemplate> = {
  plan_submitted: {
    title: 'ส่งแผนงานใหม่',
    message: (p) => `${p.ownerName} ส่งแผนงาน ${p.projectCode} "${p.title}" รอ Admin ตรวจสอบและมอบหมาย Judge`,
    recipients: ['admin', 'user'],
  },
  plan_returned_by_admin: {
    title: 'Admin ส่งแผนงานกลับให้แก้ไข',
    message: (p) => `แผนงาน ${p.projectCode} ถูกส่งกลับ กรุณาอ่านข้อเสนอแนะและแก้ไข/อัปโหลดไฟล์ใหม่`,
    recipients: ['user'],
  },
  judge_assigned: {
    title: 'ได้รับมอบหมายพิจารณาแผนงาน',
    message: (p) => `Admin มอบหมายให้ ${p.assignedJudgeName ?? 'Judge'} พิจารณาแผนงาน ${p.projectCode} "${p.title}"`,
    recipients: ['judge', 'user'],
  },
  plan_rejected: {
    title: 'Judge ไม่อนุมัติแผนงาน',
    message: (p) => `แผนงาน ${p.projectCode} ไม่ผ่านการพิจารณา กรุณาอ่านข้อเสนอแนะ แก้ไขและส่งใหม่`,
    recipients: ['user', 'admin'],
  },
  plan_approved: {
    title: 'Judge อนุมัติแผนงาน · เข้าสู่ขั้น DO',
    message: (p) => `แผนงาน ${p.projectCode} ผ่านการพิจารณา เริ่มดำเนินโครงการและอัปโหลดผลงานฉบับเต็มได้เลย`,
    recipients: ['user', 'admin'],
  },
  work_submitted: {
    title: 'User ส่งผลงานฉบับเต็ม',
    message: (p) => `${p.projectCode} ส่งผลงานฉบับเต็มแล้ว รอ Judge ตรวจสอบ (STUDY)`,
    recipients: ['judge'],
  },
  work_revision_requested: {
    title: 'Judge ส่งผลงานกลับให้แก้ไข',
    message: (p) => `ผลงาน ${p.projectCode} ต้องปรับปรุง ดูเลขหน้า/สไลด์ที่ต้องแก้ในข้อเสนอแนะ แล้วอัปโหลด Version ใหม่`,
    recipients: ['user'],
  },
  work_resubmitted: {
    title: 'User อัปโหลดผลงาน Version ใหม่',
    message: (p) => `${p.projectCode} อัปโหลดผลงานฉบับแก้ไขแล้ว รอ Judge ตรวจสอบอีกครั้ง`,
    recipients: ['judge'],
  },
  work_approved: {
    title: 'Working Team ประเมินผลงานครบแล้ว · รอ Admin ปิดโครงการ',
    message: (p) =>
      `ผลงาน ${p.projectCode} ผ่านการประเมินจาก Working Team (${p.approvedWorkVersion ?? 'ฉบับล่าสุด'}) แล้ว ส่งต่อให้ Admin ตรวจสอบความครบถ้วนและปิดโครงการ`,
    recipients: ['admin'],
  },
  final_confirmed_original: {
    title: 'User ยืนยันไฟล์ฉบับสุดท้าย (ไฟล์เดิม)',
    message: (p) => `${p.projectCode} ยืนยันใช้ไฟล์ ${p.approvedWorkVersion ?? 'ที่ Judge อนุมัติ'} เป็นฉบับสุดท้าย รอ Admin ตรวจเอกสาร`,
    recipients: ['admin'],
  },
  final_uploaded_new: {
    title: 'User อัปโหลดไฟล์ฉบับสุดท้ายใหม่',
    message: (p) => `${p.projectCode} อัปโหลดไฟล์ฉบับสุดท้ายใหม่ รอ Admin ตรวจเอกสาร`,
    recipients: ['admin'],
  },
  final_change_review_requested: {
    title: 'ขอให้ Judge พิจารณาการเปลี่ยนแปลงสาระสำคัญ',
    message: (p) => `${p.projectCode} แก้ไขไฟล์ฉบับสุดท้ายโดยเปลี่ยนสาระสำคัญ กรุณาพิจารณา${p.finalChangeNote ? `: ${p.finalChangeNote}` : ''}`,
    recipients: ['judge', 'admin'],
  },
  final_change_decided: {
    title: 'Judge ตัดสินการเปลี่ยนแปลงไฟล์ฉบับสุดท้าย',
    message: (p) => `Judge พิจารณาการเปลี่ยนแปลงไฟล์ฉบับสุดท้ายของ ${p.projectCode} แล้ว ดูผลในหน้าโครงการ`,
    recipients: ['user', 'admin'],
  },
  final_returned_by_admin: {
    title: 'Admin ส่งเอกสารกลับให้แก้ไข',
    message: (p) => `เอกสารฉบับสุดท้ายของ ${p.projectCode} ไม่ครบถ้วน กรุณาแก้ไขในขั้น CLOSED แล้วส่งใหม่`,
    recipients: ['user'],
  },
  final_verified: {
    title: 'Admin ยืนยันเอกสารครบถ้วน',
    message: (p) => `เอกสารฉบับสุดท้ายของ ${p.projectCode} ครบถ้วน รอ Admin กำหนดวัน-เวลานำเสนอ`,
    recipients: ['user'],
  },
  presentation_scheduled: {
    title: 'กำหนดการนำเสนอผลงาน (.ics) · ปิดโครงการสมบูรณ์',
    message: (p) =>
      `${p.projectCode} กำหนดนำเสนอวันที่ ${p.finalAppointment?.date ?? '-'} เวลา ${p.finalAppointment?.timeSlot ?? '-'} ณ ${p.finalAppointment?.location ?? '-'} (พร้อมไฟล์ .ics) และปิดโครงการนำขึ้นคลังผลงานแล้ว`,
    recipients: ['user', 'judge', 'admin'],
    hasIcs: true,
  },
  presentation_completed: {
    title: 'ปิดโครงการสมบูรณ์ (Closed) · สรุปผลประเมิน 2 ใน 3',
    message: (p) =>
      `${p.projectCode} ปิดโครงการและจัดเก็บเข้าคลังผลงานแล้ว${
        p.evaluationSummary
          ? ` (คะแนนเฉลี่ย ${p.evaluationSummary.averageTotalScore}/100 · ${
              p.evaluationSummary.contestEligible
                ? 'ผ่านเกณฑ์ 2 ใน 3 ส่งเข้าประกวดได้'
                : 'ไม่ผ่านเกณฑ์ 2 ใน 3'
            })`
          : ''
      }`,
    recipients: ['user', 'admin', 'judge'],
  },
};

export function buildNotificationDrafts(
  type: NotificationEventType,
  project: QualityProject,
): NotificationDraft[] {
  const tpl = EVENTS[type];
  const drafts: NotificationDraft[] = [];
  for (const role of tpl.recipients) {
    const recipientRole: UserRole = role;
    let recipientUserId: string | undefined;
    if (role === 'user') recipientUserId = project.ownerUserId;
    if (role === 'judge') recipientUserId = project.assignedJudgeId;
    drafts.push({
      recipientRole,
      recipientUserId,
      title: tpl.title,
      message: tpl.message(project),
      hasIcs: Boolean(tpl.hasIcs),
    });
  }
  return drafts;
}

export function isNotificationForUser(
  n: AppNotification,
  userId: string,
  role: UserRole,
): boolean {
  if (n.recipientRole !== role) return false;
  return !n.recipientUserId || n.recipientUserId === userId;
}

/**
 * Appends notifications for a workflow event while preventing duplicate notifications
 * for the same project + eventType + recipient + eventKeySuffix.
 */
export function appendDeduplicatedNotifications(
  existing: AppNotification[],
  type: NotificationEventType,
  project: QualityProject,
  eventKeySuffix: string,
  nowIso = new Date().toISOString(),
): AppNotification[] {
  const drafts = buildNotificationDrafts(type, project);
  if (drafts.length === 0) return existing;

  const existingKeys = new Set(existing.map((n) => n.eventKey));
  const created: AppNotification[] = [];

  drafts.forEach((draft, idx) => {
    const recipientTag = draft.recipientUserId ?? 'all';
    const eventKey = `${project.id}:${type}:${draft.recipientRole}:${recipientTag}:${eventKeySuffix}`;
    if (existingKeys.has(eventKey)) return;
    existingKeys.add(eventKey);
    created.push({
      id: `ntf-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      eventKey,
      eventType: type,
      projectId: project.id,
      projectCode: project.projectCode,
      recipientRole: draft.recipientRole,
      recipientUserId: draft.recipientUserId,
      title: draft.title,
      message: draft.message,
      channel: DEMO_MAIL_CHANNEL,
      hasIcs: draft.hasIcs,
      createdAt: nowIso,
      read: false,
    });
  });

  return created.length > 0 ? [...created, ...existing] : existing;
}
