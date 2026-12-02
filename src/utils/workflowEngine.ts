import type {
  BackDestination,
  MedalTier,
  PdcaStep,
  ProjectCategory,
  QualityProject,
  UploadedFileMeta,
  UserRole,
  WorkflowStatus,
} from '../types/quality';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'CQI',
  'Kaizen',
  'Lean',
  'Innovation',
  'R2R',
];

export const HOSPITAL_DEPARTMENTS: string[] = [
  'กลุ่มงานผู้ป่วยนอก (OPD)',
  'กลุ่มงานเภสัชกรรม',
  'หอผู้ป่วยในอายุรกรรม',
  'หอผู้ป่วยวิกฤต (ICU)',
  'กลุ่มงานเวชศาสตร์ฉุกเฉิน (ER)',
  'กลุ่มงานห้องผ่าตัด (OR)',
  'หน่วยควบคุมการติดเชื้อ (IC)',
  'กลุ่มงานเวชระเบียนและสถิติ',
  'กลุ่มงานทันตกรรม',
  'กลุ่มงานกายภาพบำบัด',
];

export const PRESENTATION_TIME_SLOTS: string[] = [
  '09:00 - 09:30 น.',
  '09:30 - 10:00 น.',
  '10:00 - 10:30 น.',
  '10:30 - 11:00 น.',
  '13:30 - 14:00 น.',
  '14:00 - 14:30 น.',
  '14:30 - 15:00 น.',
  '15:00 - 15:30 น.',
];

export const PRESENTATION_LOCATIONS: string[] = [
  'ห้องประชุมศูนย์คุณภาพ ชั้น 3 อาคารอำนวยการ',
  'ห้องประชุมวิชาการ 2 ชั้น 4 อาคารเฉลิมพระเกียรติ',
  'ประชุมออนไลน์ผ่านระบบโรงพยาบาล (Tele-Conference)',
];

export type StatusTone = 'slate' | 'blue' | 'amber' | 'teal' | 'emerald' | 'violet' | 'rose';

export interface WorkflowStatusMeta {
  status: WorkflowStatus;
  thaiLabel: string;
  step: PdcaStep;
  stepLabel: string;
  tone: StatusTone;
  description: string;
  enDescription: string;
  responsibleRole: UserRole | 'completed';
}

export const WORKFLOW_STATUS_LIST: WorkflowStatusMeta[] = [
  {
    status: 'Draft',
    thaiLabel: 'รอส่งแผนงาน (Draft)',
    step: 1,
    stepLabel: 'Step 1: Plan',
    tone: 'slate',
    description: 'ผู้ส่งผลงานกำลังจัดทำแผนงาน อัปโหลดไฟล์ PDF และตรวจสอบข้อมูลที่ AI ดึงมาก่อนยืนยันส่ง',
    enDescription: 'Submitter is preparing the plan and reviewing AI-extracted data before confirming.',
    responsibleRole: 'user',
  },
  {
    status: 'Pending Admin Abstract',
    thaiLabel: 'รอ Admin ตรวจสอบ & มอบหมาย Working Team',
    step: 1,
    stepLabel: 'Step 1: Plan',
    tone: 'amber',
    description: 'ส่งแผนงานแล้ว Admin ตรวจบทสรุปจาก AI และเลือกกรรมการ (Judge) ที่เหมาะสมก่อนส่งต่อ',
    enDescription: 'Plan submitted; Admin reviews the AI summary and assigns a suitable Judge.',
    responsibleRole: 'admin',
  },
  {
    status: 'Abstract Revision Required',
    thaiLabel: 'ต้องแก้ไขแผนงาน (Plan)',
    step: 1,
    stepLabel: 'Step 1: Plan',
    tone: 'rose',
    description: 'ถูกส่งกลับให้ User อ่านข้อเสนอแนะ แก้ไขข้อมูลหรือไฟล์แผนงาน แล้วส่งเข้ากระบวนการตรวจใหม่',
    enDescription: 'Returned to submitter to revise data or the plan file and resubmit.',
    responsibleRole: 'user',
  },
  {
    status: 'Pending Judge Abstract',
    thaiLabel: 'รอ Judge พิจารณาแผนงาน',
    step: 1,
    stepLabel: 'Step 1: Plan',
    tone: 'teal',
    description: 'Judge ที่ได้รับมอบหมายพิจารณาบทสรุปจาก AI ควบคู่กับไฟล์แผนงาน PDF ฉบับจริง',
    enDescription: 'Assigned Judge reviews the AI summary alongside the actual plan PDF.',
    responsibleRole: 'judge',
  },
  {
    status: 'In Progress',
    thaiLabel: 'กำลังดำเนินโครงการ · รอส่งผลงานฉบับเต็ม',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'blue',
    description: 'แผนงานผ่านการพิจารณาแล้ว User ดำเนินโครงการและอัปโหลดผลงานฉบับเต็ม (PDF/PPT) ส่งตรงให้ Judge',
    enDescription: 'Plan approved; implement the project and upload full work (PDF/PPT) directly to the Judge.',
    responsibleRole: 'user',
  },
  {
    status: 'Pending Judge Detailed Review',
    thaiLabel: 'รอ Judge ตรวจสอบผลงาน (Study)',
    step: 3,
    stepLabel: 'Step 3: Study',
    tone: 'teal',
    description: 'ผลงานฉบับเต็มถูกส่งถึง Judge โดยตรง รอ Judge เปิดตรวจสอบอย่างละเอียด',
    enDescription: 'Full work delivered directly to the Judge; awaiting detailed review.',
    responsibleRole: 'judge',
  },
  {
    status: 'Judge Reviewing',
    thaiLabel: 'Judge กำลังตรวจสอบ (Study)',
    step: 3,
    stepLabel: 'Step 3: Study',
    tone: 'teal',
    description: 'Judge กำลังตรวจผลงานและจัดทำข้อเสนอแนะ ระบุเลขหน้า PDF / สไลด์ PPT',
    enDescription: 'Judge is reviewing and preparing page/slide-level feedback.',
    responsibleRole: 'judge',
  },
  {
    status: 'Detailed Revision Required',
    thaiLabel: 'ต้องปรับปรุง · รอส่งฉบับแก้ไข (กลับ Do)',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'rose',
    description: 'Judge ส่งกลับพร้อมข้อเสนอแนะระบุเลขหน้า/สไลด์ User แก้ไขและอัปโหลดเป็น Version ใหม่',
    enDescription: 'Returned with page/slide feedback; upload a new version.',
    responsibleRole: 'user',
  },
  {
    status: 'Final Submission',
    thaiLabel: 'ผ่านการพิจารณา · รอ User ยืนยันไฟล์ฉบับสุดท้าย',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'violet',
    description: 'Judge อนุมัติผลงานแล้ว User ตรวจไฟล์ Version ที่อนุมัติ แล้วเลือก "ยืนยันไฟล์เดิม" หรือ "แก้ไขไฟล์"',
    enDescription: 'Work approved; confirm the approved file as final or replace it with a new file.',
    responsibleRole: 'user',
  },
  {
    status: 'Pending Judge Final Change Review',
    thaiLabel: 'รอ Judge พิจารณาการเปลี่ยนแปลงสาระสำคัญ',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'teal',
    description: 'User แก้ไขไฟล์ฉบับสุดท้ายโดยมีการเปลี่ยนแปลงสาระสำคัญ ต้องให้ Judge พิจารณาก่อนใช้เป็นฉบับสุดท้าย',
    enDescription: 'Substantive final change; Judge must review before it becomes the final file.',
    responsibleRole: 'judge',
  },
  {
    status: 'Pending Admin Final Review',
    thaiLabel: 'รอ Admin ตรวจเอกสารฉบับสุดท้าย',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'amber',
    description: 'User ยืนยันไฟล์ฉบับสุดท้ายแล้ว รอ Admin ตรวจความถูกต้องและครบถ้วนของเอกสาร',
    enDescription: 'Final file confirmed; awaiting Admin completeness verification.',
    responsibleRole: 'admin',
  },
  {
    status: 'Final Revision Required',
    thaiLabel: 'ต้องแก้ไขเอกสาร (ในขั้น Closed)',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'rose',
    description: 'Admin หรือ Judge ส่งกลับให้แก้ไขเอกสารภายในขั้น Closed โดยไม่ย้อนกลับ Do/Study',
    enDescription: 'Returned within Closed for document fixes without returning to Do/Study.',
    responsibleRole: 'user',
  },
  {
    status: 'Final Approved',
    thaiLabel: 'เอกสารครบ · รอ Admin นัดวันนำเสนอเพื่อปิดโครงการ',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'emerald',
    description: 'Admin ยืนยันเอกสารครบถ้วนแล้ว รอ Admin กำหนดวัน-เวลานำเสนอ (ส่ง .ics) เพื่อปิดโครงการทันที',
    enDescription: 'Documents verified; Admin schedules the presentation (.ics) to close the project.',
    responsibleRole: 'admin',
  },
  {
    status: 'Closed',
    thaiLabel: 'นัดนำเสนอและปิดโครงการแล้ว (Closed)',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'emerald',
    description: 'กำหนดการนำเสนอ (.ics) เรียบร้อยแล้ว ปิดโครงการ นำผลงานขึ้นคลังและอัปเดตเหรียญระดับขั้นอัตโนมัติ',
    enDescription: 'Presentation scheduled (.ics); project closed, published to repository, medals updated.',
    responsibleRole: 'completed',
  },
];

// Legacy statuses (kept only so old stored data can still render before migration)
const LEGACY_STATUS_FALLBACK: Partial<Record<WorkflowStatus, WorkflowStatusMeta>> = {
  'Presentation Scheduled': {
    status: 'Presentation Scheduled',
    thaiLabel: 'นัดนำเสนอแล้ว (สถานะเดิม)',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'emerald',
    description: 'สถานะเดิม ระบบจะปรับเป็นปิดโครงการ (Closed) อัตโนมัติ',
    enDescription: 'Legacy status; migrated to Closed.',
    responsibleRole: 'completed',
  },
  'Abstract Approved': {
    status: 'Abstract Approved',
    thaiLabel: 'ผ่านการพิจารณา (สถานะเดิม)',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'emerald',
    description: 'สถานะเดิมก่อนปรับ Workflow ระบบจะย้ายเข้าสู่ DO อัตโนมัติ',
    enDescription: 'Legacy status; migrated to Do.',
    responsibleRole: 'user',
  },
  'Planning Scheduled': {
    status: 'Planning Scheduled',
    thaiLabel: 'นัดแผนแล้ว (สถานะเดิม)',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'blue',
    description: 'สถานะเดิมก่อนปรับ Workflow ระบบจะย้ายเข้าสู่ DO อัตโนมัติ',
    enDescription: 'Legacy status; migrated to Do.',
    responsibleRole: 'user',
  },
  'Pending Admin Full Submission': {
    status: 'Pending Admin Full Submission',
    thaiLabel: 'รอตรวจสอบฉบับเต็ม (สถานะเดิม)',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'amber',
    description: 'สถานะเดิมก่อนปรับ Workflow',
    enDescription: 'Legacy status.',
    responsibleRole: 'judge',
  },
  'Full Submission Revision Required': {
    status: 'Full Submission Revision Required',
    thaiLabel: 'ต้องแก้ไขไฟล์ฉบับเต็ม (สถานะเดิม)',
    step: 2,
    stepLabel: 'Step 2: Do',
    tone: 'rose',
    description: 'สถานะเดิมก่อนปรับ Workflow',
    enDescription: 'Legacy status.',
    responsibleRole: 'user',
  },
};

export const PDCA_STEPS_META: Array<{
  step: PdcaStep;
  code: string;
  title: string;
  enTitle: string;
  subtitle: string;
  enSubtitle: string;
}> = [
  {
    step: 1,
    code: 'STEP 1: PLAN',
    title: 'วางแผนและส่งบทคัดย่อ',
    enTitle: 'Plan & Submit Abstract',
    subtitle: 'อัปโหลดแผน (AI กรอก+สรุป) → User ยืนยัน → Admin เลือก Judge → Judge พิจารณา',
    enSubtitle: 'Upload Plan (AI Fill & Summary) → User Confirm → Admin Assigns Judge → Judge Review',
  },
  {
    step: 2,
    code: 'STEP 2: DO',
    title: 'ลงมือดำเนินการตามแผน',
    enTitle: 'Execute & Upload Full Work',
    subtitle: 'ดำเนินโครงการ → อัปโหลด PDF/PPT (v1, v2...) → ส่งตรงให้ Judge ทันที',
    enSubtitle: 'Execute Project → Upload PDF/PPT (v1, v2...) → Route Directly to Judge',
  },
  {
    step: 3,
    code: 'STEP 3: STUDY',
    title: 'ตรวจสอบและเรียนรู้',
    enTitle: 'Study & Page/Slide Feedback',
    subtitle: 'Judge ตรวจฉบับเต็ม + ระบุเลขหน้า/สไลด์ → ปรับปรุง (กลับ DO เพิ่ม Version) หรือ ผ่าน',
    enSubtitle: 'Judge Review with Page/Slide Refs → Revise (Back to Do, New Version) or Approve',
  },
  {
    step: 4,
    code: 'STEP 4: CLOSED',
    title: 'ส่งผลงานฉบับสุดท้ายและนำเสนอ',
    enTitle: 'Final File, Presentation & Closure',
    subtitle: 'ยืนยันไฟล์ที่อนุมัติ/แก้ไขไฟล์ → Admin ตรวจเอกสาร → นัดนำเสนอ (.ics) & ปิดโครงการทันที',
    enSubtitle: 'Confirm/Replace File → Admin Check → Schedule (.ics) & Auto-Close Project',
  },
];

export function getStatusMeta(status: WorkflowStatus): WorkflowStatusMeta {
  return (
    WORKFLOW_STATUS_LIST.find((item) => item.status === status) ??
    LEGACY_STATUS_FALLBACK[status] ??
    WORKFLOW_STATUS_LIST[0]
  );
}

/**
 * Migrates projects stored with the previous workflow (plan scheduling, Admin screening of
 * full submissions) onto the current statuses. Never deletes data.
 */
export function migrateLegacyProject(project: QualityProject): QualityProject {
  switch (project.status) {
    case 'Abstract Approved':
    case 'Planning Scheduled':
      return { ...project, status: 'In Progress', currentStep: 2 };
    case 'Pending Admin Full Submission':
      return { ...project, status: 'Pending Judge Detailed Review', currentStep: 3 };
    case 'Full Submission Revision Required':
      return { ...project, status: 'Detailed Revision Required', currentStep: 2 };
    case 'Presentation Scheduled': {
      const closedTime =
        project.closedAt ?? project.finalAppointment?.scheduledAt ?? project.updatedAt;
      return {
        ...project,
        status: 'Closed',
        currentStep: 4,
        presentationCompletedAt: project.presentationCompletedAt ?? closedTime,
        closedAt: closedTime,
      };
    }
    default:
      return project;
  }
}

// ======================================================
// Strict Role & State Workflow Guards (PLAN -> DO -> STUDY -> CLOSED)
// ======================================================

// Step 1: PLAN
export function canUserEditAbstract(project: QualityProject): boolean {
  return project.status === 'Draft' || project.status === 'Abstract Revision Required';
}

export function canAdminReviewAbstract(project: QualityProject): boolean {
  return project.status === 'Pending Admin Abstract';
}

export function canJudgeReviewAbstract(project: QualityProject): boolean {
  return project.status === 'Pending Judge Abstract';
}

/** No presentation scheduling in PLAN anymore (kept for compatibility, always false). */
export function canAdminSchedulePlan(_project: QualityProject): boolean {
  return false;
}
export function canUserSchedulePlan(_project: QualityProject): boolean {
  return false;
}
export function canUserStartStep2(_project: QualityProject): boolean {
  return false;
}

/** Judges only see projects explicitly assigned to them. */
export function isProjectAssignedToJudge(project: QualityProject, judgeId: string): boolean {
  if (project.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0) {
    return project.assignedWorkingTeamIds.includes(judgeId);
  }
  return project.assignedJudgeId === judgeId;
}

export interface Step1ApprovalProgress {
  currentPlanVer: string;
  teamIds: string[];
  approvedJudgeIds: string[];
  requiredCount: number;
  approvedCount: number;
  allApproved: boolean;
}

/** Tracks per-member Working Team approvals for the latest Step 1 Plan version (unanimous required). */
export function getStep1PlanApprovalProgress(project: QualityProject): Step1ApprovalProgress {
  const currentPlanVer = getLatestStepVersionLabel(project, 1) ?? 'Plan v1';
  const teamIds =
    project.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0
      ? project.assignedWorkingTeamIds
      : project.assignedJudgeId
        ? [project.assignedJudgeId]
        : [];

  const approvedSet = new Set<string>();
  for (const c of project.comments ?? []) {
    if (
      c.authorRole === 'judge' &&
      c.step === 1 &&
      c.decision === 'approved' &&
      (c.fileVersion ?? 'Plan v1') === currentPlanVer &&
      (teamIds.length === 0 || teamIds.includes(c.authorId))
    ) {
      approvedSet.add(c.authorId);
    }
  }

  const approvedJudgeIds = Array.from(approvedSet);
  const requiredCount = Math.max(1, teamIds.length);
  const approvedCount = approvedJudgeIds.length;
  const allApproved =
    teamIds.length > 0
      ? teamIds.every((id) => approvedSet.has(id))
      : approvedCount >= 1;

  return {
    currentPlanVer,
    teamIds,
    approvedJudgeIds,
    requiredCount,
    approvedCount,
    allApproved,
  };
}

/** Role-based file access check: Closed projects are public in Repository; active ones require owner/Admin/assigned Judge. */
export function canAccessProjectFiles(
  project: QualityProject,
  viewer: { id: string; role: UserRole } | null,
): boolean {
  if (project.status === 'Closed') return true;
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  if (viewer.role === 'user') return project.ownerUserId === viewer.id;
  if (viewer.role === 'judge') return isProjectAssignedToJudge(project, viewer.id);
  return false;
}

// Step 2: DO (User uploads PDF/PPT directly to Judge — no Admin screening)
export function canUserSubmitFull(project: QualityProject): boolean {
  return project.status === 'In Progress' || project.status === 'Detailed Revision Required';
}

export function canAdminReviewFull(_project: QualityProject): boolean {
  return false;
}

// Step 3: STUDY
export function canJudgeStartReviewFull(project: QualityProject): boolean {
  return project.status === 'Pending Judge Detailed Review';
}

export function canJudgeReviewFull(project: QualityProject): boolean {
  return (
    project.status === 'Pending Judge Detailed Review' || project.status === 'Judge Reviewing'
  );
}

// Step 4: CLOSED
export function canUserSubmitFinal(project: QualityProject): boolean {
  return project.status === 'Final Submission' || project.status === 'Final Revision Required';
}

export function canJudgeReviewFinalChange(project: QualityProject): boolean {
  return project.status === 'Pending Judge Final Change Review';
}

export function canAdminReviewFinal(project: QualityProject): boolean {
  return project.status === 'Pending Admin Final Review';
}

export function canAdminScheduleFinal(project: QualityProject): boolean {
  return project.status === 'Final Approved';
}

export function canUserScheduleFinal(_project: QualityProject): boolean {
  return false;
}

/** Admin confirms the presentation has been completed; only then can the project be closed. */
export function canAdminCloseProject(project: QualityProject): boolean {
  return project.status === 'Presentation Scheduled';
}

// ======================================================
// File Version Helpers (Plan v1/v2, Work v1/v2/v3, Final v1/v2)
// ======================================================

export function formatVersionLabel(step: 1 | 2 | 4, version: number): string {
  const prefix = step === 1 ? 'Plan' : step === 2 ? 'Result' : 'Final';
  return `${prefix} v${version}`;
}

export interface FileVersionGroup {
  step: 1 | 2 | 4;
  version: number;
  versionLabel: string;
  uploadedAt: string;
  uploadedBy: string;
  files: UploadedFileMeta[];
}

export function getStepFileVersions(
  project: QualityProject,
  step: 1 | 2 | 4,
): FileVersionGroup[] {
  const collected: UploadedFileMeta[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (file: UploadedFileMeta | null | undefined) => {
    if (!file || file.step !== step || seenIds.has(file.id)) return;
    seenIds.add(file.id);
    collected.push(file);
  };

  for (const file of project.fileHistory ?? []) {
    pushUnique(file);
  }
  if (step === 1) {
    pushUnique(project.abstractFile);
  } else if (step === 2) {
    for (const f of project.fullSubmissionFiles ?? []) pushUnique(f);
    pushUnique(project.fullSubmissionFile);
  } else if (step === 4) {
    // Confirmed-original final files point at Step 2 files; only real Step 4 uploads are listed here
    for (const f of project.finalSubmissionFiles ?? []) pushUnique(f);
    pushUnique(project.finalSubmissionFile);
  }

  if (collected.length === 0) return [];

  const chronological = [...collected].sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
  const byVersion = new Map<number, FileVersionGroup>();

  let autoVersion = 0;
  let lastTimestamp = '';
  for (const file of chronological) {
    let ver = file.version;
    if (!ver) {
      if (file.uploadedAt !== lastTimestamp) {
        autoVersion += 1;
        lastTimestamp = file.uploadedAt;
      }
      ver = Math.max(1, autoVersion);
    }
    const label =
      step === 2 && (!file.versionLabel || /^Work\s+v\d+$/i.test(file.versionLabel))
        ? formatVersionLabel(step, ver)
        : file.versionLabel || formatVersionLabel(step, ver);
    const enriched: UploadedFileMeta = { ...file, version: ver, versionLabel: label };

    const existing = byVersion.get(ver);
    if (existing) {
      existing.files.push(enriched);
    } else {
      byVersion.set(ver, {
        step,
        version: ver,
        versionLabel: label,
        uploadedAt: file.uploadedAt,
        uploadedBy: file.uploadedBy,
        files: [enriched],
      });
    }
  }

  return Array.from(byVersion.values()).sort((a, b) => b.version - a.version);
}

export function getLatestStepVersionLabel(
  project: QualityProject,
  step: 1 | 2 | 4,
): string | undefined {
  const versions = getStepFileVersions(project, step);
  return versions[0]?.versionLabel;
}

export function getNextStepVersionNumber(project: QualityProject, step: 1 | 2 | 4): number {
  const versions = getStepFileVersions(project, step);
  return versions.length > 0 ? versions[0].version + 1 : 1;
}

/** Files of the Work version the Judge approved in STUDY (falls back to the latest Work version). */
export function getApprovedWorkGroup(project: QualityProject): FileVersionGroup | null {
  const versions = getStepFileVersions(project, 2);
  if (versions.length === 0) return null;
  if (project.approvedWorkVersion) {
    const normalized = project.approvedWorkVersion.replace(/^Work\s+v/i, 'Result v');
    const match = versions.find(
      (v) => v.versionLabel === normalized || v.versionLabel === project.approvedWorkVersion,
    );
    if (match) return match;
  }
  return versions[0];
}

/** The file(s) that count as the project's final deliverable (after confirm/replace). */
export function getFinalDeliverableFiles(project: QualityProject): UploadedFileMeta[] {
  if (project.finalSubmissionFiles && project.finalSubmissionFiles.length > 0) {
    return project.finalSubmissionFiles;
  }
  if (project.finalSubmissionFile) return [project.finalSubmissionFile];
  return [];
}

// ======================================================
// Department Medal Tiers (1=Bronze, 2=Silver, 3=Gold, 4+=Platinum)
// ======================================================

export function computeMedalTierFromClosedCount(closedCount: number): MedalTier {
  if (closedCount >= 4) return 'Platinum';
  if (closedCount === 3) return 'Gold';
  if (closedCount === 2) return 'Silver';
  if (closedCount === 1) return 'Bronze';
  return 'None';
}

export interface MedalTierMeta {
  tier: MedalTier;
  thaiLabel: string;
  enLabel: string;
  badgeClass: string;
  requirementText: string;
  enRequirementText: string;
}

export function getMedalMeta(tier: MedalTier): MedalTierMeta {
  switch (tier) {
    case 'Platinum':
      return {
        tier: 'Platinum',
        thaiLabel: 'เหรียญแพลทินัม (Platinum)',
        enLabel: 'Platinum Medal',
        badgeClass: 'border-indigo-300 bg-gradient-to-r from-indigo-50 to-sky-50 text-indigo-900',
        requirementText: 'ปิดโครงการสมบูรณ์ 4+ โครงการ',
        enRequirementText: '4+ Closed Projects',
      };
    case 'Gold':
      return {
        tier: 'Gold',
        thaiLabel: 'เหรียญทอง (Gold)',
        enLabel: 'Gold Medal',
        badgeClass: 'border-amber-300 bg-amber-50 text-amber-900',
        requirementText: 'ปิดโครงการสมบูรณ์ 3 โครงการ',
        enRequirementText: '3 Closed Projects',
      };
    case 'Silver':
      return {
        tier: 'Silver',
        thaiLabel: 'เหรียญเงิน (Silver)',
        enLabel: 'Silver Medal',
        badgeClass: 'border-slate-300 bg-slate-100 text-slate-800',
        requirementText: 'ปิดโครงการสมบูรณ์ 2 โครงการ',
        enRequirementText: '2 Closed Projects',
      };
    case 'Bronze':
      return {
        tier: 'Bronze',
        thaiLabel: 'เหรียญทองแดง (Bronze)',
        enLabel: 'Bronze Medal',
        badgeClass: 'border-orange-300 bg-orange-50 text-orange-900',
        requirementText: 'ปิดโครงการสมบูรณ์ 1 โครงการ',
        enRequirementText: '1 Closed Project',
      };
    default:
      return {
        tier: 'None',
        thaiLabel: 'ยังไม่มีเหรียญ',
        enLabel: 'No Medal Yet',
        badgeClass: 'border-slate-200 bg-slate-50 text-slate-500',
        requirementText: 'ปิดโครงการแรกเพื่อรับเหรียญ Bronze',
        enRequirementText: 'Close 1st project for Bronze',
      };
  }
}

export interface DepartmentMedalSummary {
  department: string;
  closedCount: number;
  totalCount: number;
  tier: MedalTier;
}

export function computeDepartmentMedals(projects: QualityProject[]): DepartmentMedalSummary[] {
  const map = new Map<string, { closedCount: number; totalCount: number }>();
  for (const p of projects) {
    const entry = map.get(p.department) ?? { closedCount: 0, totalCount: 0 };
    entry.totalCount += 1;
    if (p.status === 'Closed') entry.closedCount += 1;
    map.set(p.department, entry);
  }
  return Array.from(map.entries())
    .map(([department, counts]) => ({
      department,
      closedCount: counts.closedCount,
      totalCount: counts.totalCount,
      tier: computeMedalTierFromClosedCount(counts.closedCount),
    }))
    .sort((a, b) => b.closedCount - a.closedCount || b.totalCount - a.totalCount);
}

export function getProjectDepartmentMedal(
  project: QualityProject,
  allProjects: QualityProject[],
): DepartmentMedalSummary {
  let closedCount = 0;
  let totalCount = 0;
  for (const p of allProjects) {
    if (p.department !== project.department) continue;
    totalCount += 1;
    if (p.status === 'Closed') closedCount += 1;
  }
  return {
    department: project.department,
    closedCount,
    totalCount,
    tier: computeMedalTierFromClosedCount(closedCount),
  };
}

// ======================================================
// Navigation, Formatting & Search Utilities
// ======================================================

export function getBackDestination(
  role: UserRole,
  currentPath: string,
  lang: 'th' | 'en' = 'th',
): BackDestination {
  const roleDefaults: Record<UserRole, { to: string; label: string }> = {
    user: {
      to: '/user/dashboard',
      label: lang === 'en' ? 'Submitter Dashboard' : 'แดชบอร์ดผู้ส่งผลงาน',
    },
    admin: {
      to: '/admin/dashboard',
      label: lang === 'en' ? 'Admin Dashboard' : 'แดชบอร์ดผู้ดูแลระบบ',
    },
    judge: {
      to: '/judge/dashboard',
      label: lang === 'en' ? 'Judge Dashboard' : 'แดชบอร์ดกรรมการ',
    },
  };

  const target = roleDefaults[role];
  if (currentPath === target.to) {
    return {
      to: '/',
      label: lang === 'en' ? 'Home' : 'หน้าข้อมูลแนะนำระบบ',
      buttonText: lang === 'en' ? 'Back to Home' : 'ย้อนกลับไปหน้าข้อมูลแนะนำระบบ',
    };
  }

  return {
    to: target.to,
    label: target.label,
    buttonText: lang === 'en' ? `Back to ${target.label}` : `ย้อนกลับไป${target.label}`,
  };
}

export function formatThaiDateTime(iso: string, lang: 'th' | 'en' = 'th'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatThaiDate(dateString: string, lang: 'th' | 'en' = 'th'): string {
  if (!dateString) return '-';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function detectAllowedPresentationFileType(fileName: string): 'PDF' | 'PPT' | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'PPT';
  return null;
}

export function detectPdfOnlyFileType(fileName: string): 'PDF' | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'PDF';
  return null;
}

export function detectAbstractFileType(fileName: string): 'PDF' | 'WORD' | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) return 'WORD';
  return null;
}

/**
 * Lightweight browser-side sanity check for uploaded work files:
 * non-empty, supported extension, and matching file signature (PDF "%PDF-", PPTX zip "PK", PPT OLE).
 */
export async function validateWorkFile(
  file: Blob | undefined,
  fileName: string,
  declaredSizeBytes: number,
): Promise<{ ok: boolean; reason?: string }> {
  const type = detectAllowedPresentationFileType(fileName);
  if (!type) return { ok: false, reason: 'รองรับเฉพาะไฟล์ .pdf, .ppt และ .pptx เท่านั้น' };
  if (!file) {
    // Demo sample files have no binary; accept when a declared size exists
    return declaredSizeBytes > 0
      ? { ok: true }
      : { ok: false, reason: 'ไม่พบข้อมูลไฟล์' };
  }
  if (file.size <= 0) return { ok: false, reason: 'ไฟล์ว่างเปล่า (0 ไบต์)' };
  try {
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const asText = String.fromCharCode(...head);
    if (type === 'PDF') {
      if (!asText.startsWith('%PDF-')) return { ok: false, reason: 'ไฟล์ PDF เสียหายหรือไม่ใช่ไฟล์ PDF จริง' };
    } else {
      const isZip = head[0] === 0x50 && head[1] === 0x4b; // PPTX
      const isOle = head[0] === 0xd0 && head[1] === 0xcf; // legacy PPT
      if (!isZip && !isOle) return { ok: false, reason: 'ไฟล์ PowerPoint เสียหายหรือไม่ใช่ไฟล์ PPT/PPTX จริง' };
    }
  } catch {
    return { ok: false, reason: 'ไม่สามารถอ่านไฟล์ได้' };
  }
  return { ok: true };
}

/** Sorts a review/action queue FIFO (oldest / longest-waiting submission at the top). */
export function sortQueueOldestFirst(projects: QualityProject[]): QualityProject[] {
  return [...projects].sort(
    (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
  );
}

export interface ProjectQueuePosition {
  position: number;
  total: number;
  queueNameTh: string;
  queueNameEn: string;
}

/**
 * Computes the 1-based FIFO queue position of a project when it is waiting on Admin or Judge.
 * Returns null if the project is currently with the User or already Closed.
 */
export function getProjectQueuePosition(
  project: QualityProject,
  allProjects: QualityProject[],
): ProjectQueuePosition | null {
  let pool: QualityProject[] = [];
  let queueNameTh = '';
  let queueNameEn = '';

  switch (project.status) {
    case 'Pending Admin Abstract':
      pool = sortQueueOldestFirst(allProjects.filter(canAdminReviewAbstract));
      queueNameTh = 'คิวตรวจแผนงาน (Admin)';
      queueNameEn = 'Admin Plan Queue';
      break;
    case 'Pending Judge Abstract':
      pool = sortQueueOldestFirst(
        allProjects.filter(
          (p) =>
            canJudgeReviewAbstract(p) &&
            (!project.assignedJudgeId || p.assignedJudgeId === project.assignedJudgeId),
        ),
      );
      queueNameTh = 'คิวพิจารณาแผน (Judge)';
      queueNameEn = 'Judge Plan Queue';
      break;
    case 'Pending Judge Detailed Review':
    case 'Judge Reviewing':
      pool = sortQueueOldestFirst(
        allProjects.filter(
          (p) =>
            canJudgeReviewFull(p) &&
            (!project.assignedJudgeId || p.assignedJudgeId === project.assignedJudgeId),
        ),
      );
      queueNameTh = 'คิวตรวจผลงานเต็ม (Judge)';
      queueNameEn = 'Judge Study Queue';
      break;
    case 'Pending Judge Final Change Review':
      pool = sortQueueOldestFirst(
        allProjects.filter(
          (p) =>
            canJudgeReviewFinalChange(p) &&
            (!project.assignedJudgeId || p.assignedJudgeId === project.assignedJudgeId),
        ),
      );
      queueNameTh = 'คิวตรวจการเปลี่ยนไฟล์ (Judge)';
      queueNameEn = 'Judge Change Queue';
      break;
    case 'Pending Admin Final Review':
      pool = sortQueueOldestFirst(allProjects.filter(canAdminReviewFinal));
      queueNameTh = 'คิวตรวจเอกสารสุดท้าย (Admin)';
      queueNameEn = 'Admin Final Check Queue';
      break;
    case 'Final Approved':
      pool = sortQueueOldestFirst(allProjects.filter(canAdminScheduleFinal));
      queueNameTh = 'คิวรอนัดวันนำเสนอ (Admin)';
      queueNameEn = 'Presentation Schedule Queue';
      break;
    default:
      return null;
  }

  const idx = pool.findIndex((p) => p.id === project.id);
  if (idx === -1) return null;
  return {
    position: idx + 1,
    total: pool.length,
    queueNameTh,
    queueNameEn,
  };
}

export function searchPublicProjects(
  projects: QualityProject[],
  rawQuery: string,
): QualityProject[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  return projects.filter(
    (project) =>
      project.projectCode.toLowerCase().includes(query) ||
      project.title.toLowerCase().includes(query),
  );
}

export interface DashboardAnalytics {
  total: number;
  closedCount: number;
  waitingPresentationCount: number;
  pendingReviewCount: number;
  revisionRequiredCount: number;
  approvedOrClosedCount: number;
  byCategory: Array<{ category: ProjectCategory; count: number }>;
  byDepartment: Array<{ department: string; count: number }>;
  byStatus: Array<{ status: WorkflowStatus; thaiLabel: string; count: number; tone: StatusTone }>;
  byStep: Array<{ step: PdcaStep; code: string; title: string; count: number }>;
  departmentMedals: DepartmentMedalSummary[];
}

export function computeDashboardAnalytics(projects: QualityProject[]): DashboardAnalytics {
  const pendingStatuses = new Set<WorkflowStatus>([
    'Pending Admin Abstract',
    'Pending Judge Abstract',
    'Pending Judge Detailed Review',
    'Judge Reviewing',
    'Pending Judge Final Change Review',
    'Pending Admin Final Review',
  ]);
  const revisionStatuses = new Set<WorkflowStatus>([
    'Abstract Revision Required',
    'Detailed Revision Required',
    'Final Revision Required',
  ]);
  const approvedOrClosedStatuses = new Set<WorkflowStatus>([
    'In Progress',
    'Final Submission',
    'Final Approved',
    'Presentation Scheduled',
    'Closed',
  ]);

  const categoryCounts = new Map<ProjectCategory, number>();
  for (const cat of PROJECT_CATEGORIES) {
    categoryCounts.set(cat, 0);
  }

  const deptCounts = new Map<string, number>();
  const statusCounts = new Map<WorkflowStatus, number>();
  for (const meta of WORKFLOW_STATUS_LIST) {
    statusCounts.set(meta.status, 0);
  }

  const stepCounts = new Map<PdcaStep, number>([
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
  ]);

  let closedCount = 0;
  let waitingPresentationCount = 0;
  let pendingReviewCount = 0;
  let revisionRequiredCount = 0;
  let approvedOrClosedCount = 0;

  for (const p of projects) {
    categoryCounts.set(p.category, (categoryCounts.get(p.category) ?? 0) + 1);
    deptCounts.set(p.department, (deptCounts.get(p.department) ?? 0) + 1);
    statusCounts.set(p.status, (statusCounts.get(p.status) ?? 0) + 1);
    stepCounts.set(p.currentStep, (stepCounts.get(p.currentStep) ?? 0) + 1);

    if (p.status === 'Closed') closedCount += 1;
    if (p.status === 'Final Approved') {
      waitingPresentationCount += 1;
    }
    if (pendingStatuses.has(p.status)) pendingReviewCount += 1;
    if (revisionStatuses.has(p.status)) revisionRequiredCount += 1;
    if (approvedOrClosedStatuses.has(p.status)) approvedOrClosedCount += 1;
  }

  return {
    total: projects.length,
    closedCount,
    waitingPresentationCount,
    pendingReviewCount,
    revisionRequiredCount,
    approvedOrClosedCount,
    byCategory: Array.from(categoryCounts.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    byDepartment: Array.from(deptCounts.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count),
    byStatus: WORKFLOW_STATUS_LIST.map((meta) => ({
      status: meta.status,
      thaiLabel: meta.thaiLabel,
      count: statusCounts.get(meta.status) ?? 0,
      tone: meta.tone,
    })),
    byStep: PDCA_STEPS_META.map((meta) => ({
      step: meta.step,
      code: meta.code,
      title: meta.title,
      count: stepCounts.get(meta.step) ?? 0,
    })),
    departmentMedals: computeDepartmentMedals(projects),
  };
}
