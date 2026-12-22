import type {
  BackDestination,
  EvaluationCriterionSection,
  EvaluationDimensionKey,
  EvaluationFormConfig,
  EvaluationRatingOption,
  EvaluationSummary,
  HeroBannerSlide,
  MedalTier,
  PdcaStep,
  ProgramLevel,
  ProjectCategory,
  QualityProject,
  UploadedFileMeta,
  UserRole,
  WorkflowStatus,
  WorkingTeamEvaluation,
} from '../types/quality';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Simple / Innovative',
  'CQI-Intermediate (PDSA 2nd loop)',
  'CQI-Stronger (PDSA 3rd loop up)',
  'R2R / Research',
];

const PROJECT_CATEGORIES_STORAGE_KEY = 'bpk_project_categories_v1';

export function loadProjectCategories(): string[] {
  try {
    const raw = localStorage.getItem(PROJECT_CATEGORIES_STORAGE_KEY);
    if (!raw) return PROJECT_CATEGORIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : PROJECT_CATEGORIES;
  } catch {
    return PROJECT_CATEGORIES;
  }
}

export function saveProjectCategories(categories: string[]): void {
  try {
    localStorage.setItem(PROJECT_CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors
  }
}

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
    thaiLabel: 'ประเมินครบแล้ว · รอ Admin ปิดโครงการ',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'amber',
    description: 'Working Team ประเมินผลงานครบแล้ว รอ Admin ตรวจสอบความครบถ้วนและปิดโครงการ (พร้อมคำนวณเกณฑ์ 2 ใน 3)',
    enDescription: 'Working Team evaluation completed; awaiting Admin verification and closure (with 2/3 rule calculation).',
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
    thaiLabel: 'เอกสารครบ · รอ Admin ปิดโครงการ',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'emerald',
    description: 'Admin ตรวจสอบเอกสารครบถ้วนแล้ว รอปิดโครงการและคำนวณผลเกณฑ์ 2 ใน 3',
    enDescription: 'Documents verified; awaiting Admin closure and 2/3 evaluation calculation.',
    responsibleRole: 'admin',
  },
  {
    status: 'Closed',
    thaiLabel: 'ปิดโครงการแล้ว (Closed)',
    step: 4,
    stepLabel: 'Step 4: Closed',
    tone: 'emerald',
    description: 'Admin ปิดโครงการและคำนวณผลเกณฑ์ 2 ใน 3 เรียบร้อยแล้ว นำผลงานขึ้นคลังผลงานอัตโนมัติ',
    enDescription: 'Project closed with 2/3 evaluation summary and archived to Repository.',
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
    subtitle: 'อัปโหลดแผน (AI กรอก+สรุป) → User ยืนยัน → Admin เลือก Working Team → Working Team พิจารณา',
    enSubtitle: 'Upload Plan (AI Fill & Summary) → User Confirm → Admin Assigns Working Team → Working Team Review',
  },
  {
    step: 2,
    code: 'STEP 2: DO',
    title: 'ลงมือดำเนินการตามแผน',
    enTitle: 'Execute & Upload Full Work',
    subtitle: 'ดำเนินโครงการ → อัปโหลด PDF/PPT → ส่งตรงให้ Working Team ทันที',
    enSubtitle: 'Execute Project → Upload PDF/PPT → Route Directly to Working Team',
  },
  {
    step: 3,
    code: 'STEP 3: STUDY',
    title: 'ตรวจสอบและเรียนรู้',
    enTitle: 'Study & Page/Slide Feedback',
    subtitle: 'Working Team ตรวจฉบับเต็ม + ระบุเลขหน้า/สไลด์ → ปรับปรุง (กลับ DO เพิ่ม Version) หรือ ผ่าน',
    enSubtitle: 'Working Team Review with Page/Slide Refs → Revise (Back to Do, New Version) or Approve',
  },
  {
    step: 4,
    code: 'STEP 4: CLOSED',
    title: 'ปิดโครงการและสรุปผลประเมิน',
    enTitle: 'Verify, Close & 2/3 Evaluation',
    subtitle: 'Working Team ประเมินเสร็จ → Admin ตรวจสอบและปิดโครงการ → คำนวณผล 2 ใน 3 → ส่งประกวด / Loop ถัดไป',
    enSubtitle: 'Working Team Evaluated → Admin Verifies & Closes → 2/3 Rule → Contest / Next Cycle',
  },
];

export function getStatusMeta(status: WorkflowStatus): WorkflowStatusMeta {
  return (
    WORKFLOW_STATUS_LIST.find((item) => item.status === status) ??
    LEGACY_STATUS_FALLBACK[status] ??
    WORKFLOW_STATUS_LIST[0]
  );
}

const DEFAULT_WORKING_TEAM: Array<{ id: string; name: string }> = [
  { id: 'jdg-demo-1', name: 'รศ.ดร.นพ.กิตติพงศ์ ปรีชาชาญ' },
  { id: 'jdg-1', name: 'พญ.อารยา วิทยาคุณ' },
  { id: 'jdg-2', name: 'ภก.สมชาย ประเสริฐผล' },
];

function buildBackfillWorkingTeamEvaluations(
  project: QualityProject,
): WorkingTeamEvaluation[] {
  const cycle = project.cycleNumber ?? 1;
  const latestWorkVer = getLatestStepVersionLabel(project, 2);
  const targetVer =
    project.approvedWorkVersion
      ?.replace(/^Work\s+v/i, 'Result v')
      .replace(/^(Plan|Result|Final)\s+v(\d+)$/i, (_m, pfx, num) => `${pfx} v${cycle}.${num}`) ??
    latestWorkVer ??
    `Result v${cycle}.1`;

  const ids =
    project.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0
      ? project.assignedWorkingTeamIds
      : DEFAULT_WORKING_TEAM.map((m) => m.id);
  const names =
    project.assignedWorkingTeamNames && project.assignedWorkingTeamNames.length === ids.length
      ? project.assignedWorkingTeamNames
      : ids.map(
          (id, idx) =>
            DEFAULT_WORKING_TEAM.find((m) => m.id === id)?.name ??
            (idx === 0 && project.assignedJudgeName
              ? project.assignedJudgeName
              : `Working Team #${idx + 1}`),
        );

  const codeDigits = Number(project.projectCode.replace(/\D/g, '').slice(-2) || '1');
  const shouldPassTwoThirds = codeDigits % 3 !== 0;

  const passingLevels: ProgramLevel[] = ['CQI_INTERMEDIATE', 'CQI_STRONGER', 'R2R_RESEARCH'];
  const step3Comments = (project.comments ?? []).filter(
    (c) => c.step === 3 && c.authorRole === 'judge',
  );

  return ids.map((judgeId, idx) => {
    const judgeName = names[idx] ?? `Working Team #${idx + 1}`;
    const matchingComment = step3Comments.find((c) => c.authorId === judgeId);

    const level: ProgramLevel = shouldPassTwoThirds
      ? idx < Math.ceil((ids.length * 2) / 3)
        ? passingLevels[(codeDigits + idx) % passingLevels.length]
        : 'SIMPLE_INNOVATIVE'
      : idx === 0
        ? 'CQI_INTERMEDIATE'
        : 'SIMPLE_INNOVATIVE';

    const baseOffset = ((codeDigits + idx * 2) % 4) + (level === 'SIMPLE_INNOVATIVE' ? 13 : 16);
    const scoreEntries = {
      Value: { score: Math.min(20, baseOffset + 1) },
      Acceptable: { score: Math.min(20, baseOffset) },
      Suitable: { score: Math.min(20, baseOffset + 1) },
      Feasible: { score: Math.min(20, Math.max(12, baseOffset - 1)) },
      Enduring: { score: Math.min(20, baseOffset) },
    };
    const totalScore =
      scoreEntries.Value.score +
      scoreEntries.Acceptable.score +
      scoreEntries.Suitable.score +
      scoreEntries.Feasible.score +
      scoreEntries.Enduring.score;

    return {
      id: `eval-backfill-${project.id}-${judgeId}`,
      judgeId,
      judgeName,
      fileVersion: targetVer,
      scores: scoreEntries,
      totalScore,
      programLevel: level,
      comment: matchingComment?.comment,
      submittedAt: matchingComment?.createdAt ?? project.updatedAt,
    };
  });
}

/**
 * Migrates projects stored with the previous workflow (plan scheduling, Admin screening of
 * full submissions) onto the current statuses, and backfills Step 3 5-dimension evaluations
 * for any Step 4 / Closed project created before evaluation persistence. Never deletes data.
 */
export function migrateLegacyProject(project: QualityProject): QualityProject {
  let migrated: QualityProject;
  switch (project.status) {
    case 'Abstract Approved':
    case 'Planning Scheduled':
      migrated = { ...project, status: 'In Progress', currentStep: 2 };
      break;
    case 'Pending Admin Full Submission':
      migrated = { ...project, status: 'Pending Judge Detailed Review', currentStep: 3 };
      break;
    case 'Full Submission Revision Required':
      migrated = { ...project, status: 'Detailed Revision Required', currentStep: 2 };
      break;
    case 'Final Submission':
    case 'Final Approved':
    case 'Pending Judge Final Change Review':
      migrated = { ...project, status: 'Pending Admin Final Review', currentStep: 4 };
      break;
    case 'Presentation Scheduled': {
      const closedTime =
        project.closedAt ?? project.finalAppointment?.scheduledAt ?? project.updatedAt;
      migrated = {
        ...project,
        status: 'Closed',
        currentStep: 4,
        presentationCompletedAt: project.presentationCompletedAt ?? closedTime,
        closedAt: closedTime,
      };
      break;
    }
    default:
      migrated = project;
  }

  if (
    migrated.currentStep === 4 &&
    (!migrated.evaluations || migrated.evaluations.length === 0)
  ) {
    const backfilled = buildBackfillWorkingTeamEvaluations(migrated);
    migrated = {
      ...migrated,
      evaluations: backfilled,
    };
  }

  if (migrated.status === 'Closed' && !migrated.evaluationSummary && migrated.evaluations?.length) {
    migrated = {
      ...migrated,
      evaluationSummary: computeEvaluationSummary(migrated),
    };
  }

  // Normalize 3-digit project codes (e.g. QC-2569-013 -> QC-2569-1013) to {cycle}{3-digit}
  const cycleNum = migrated.cycleNumber ?? 1;
  const threeDigitMatch = migrated.projectCode.match(/^(QC-\d{4}-)(\d{3})$/i);
  if (threeDigitMatch) {
    migrated = {
      ...migrated,
      projectCode: `${threeDigitMatch[1]}${cycleNum}${threeDigitMatch[2]}`,
    };
  }

  return migrated;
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

/** Users see projects they own (Project Lead) OR where their name is listed in the team members. */
export function isUserInProjectTeam(
  project: QualityProject,
  user: { id: string; name: string } | null | undefined,
): boolean {
  if (!user) return false;
  if (project.ownerUserId === user.id) return true;
  const normalizedUserName = user.name.trim().toLowerCase();
  if (!normalizedUserName) return false;
  if (
    (project.members ?? []).some((m) => m.trim().toLowerCase() === normalizedUserName)
  ) {
    return true;
  }
  if (
    (project.memberDetails ?? []).some(
      (m) => m.fullName.trim().toLowerCase() === normalizedUserName,
    )
  ) {
    return true;
  }
  return false;
}

export interface StepApprovalProgress {
  currentVer: string;
  teamIds: string[];
  approvedJudgeIds: string[];
  revisionJudgeIds: string[];
  reviewedJudgeIds: string[];
  requiredCount: number;
  approvedCount: number;
  reviewedCount: number;
  allReviewed: boolean;
  allApproved: boolean;
}

export interface Step1ApprovalProgress extends StepApprovalProgress {
  currentPlanVer: string;
}

function getStepApprovalProgress(
  project: QualityProject,
  fileStep: 1 | 2,
  commentStep: 1 | 3,
  fallbackLabel: string,
): StepApprovalProgress {
  const cycle = project.cycleNumber ?? 1;
  const normalizeVer = (ver?: string) => {
    if (!ver) return ver;
    let v = fileStep === 2 ? ver.replace(/^Work\s+v/i, 'Result v') : ver;
    v = v.replace(/^(Plan|Result|Final)\s+v(\d+)$/i, (_m, pfx, num) => `${pfx} v${cycle}.${num}`);
    return v;
  };

  const currentVer =
    normalizeVer(getLatestStepVersionLabel(project, fileStep)) ?? fallbackLabel;
  const teamIds =
    project.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0
      ? project.assignedWorkingTeamIds
      : project.assignedJudgeId
        ? [project.assignedJudgeId]
        : [];

  const approvedSet = new Set<string>();
  const revisionSet = new Set<string>();
  const reviewedSet = new Set<string>();

  for (const c of project.comments ?? []) {
    const commentVer = normalizeVer(c.fileVersion) ?? fallbackLabel;
    if (
      c.authorRole === 'judge' &&
      c.step === commentStep &&
      commentVer === currentVer &&
      (teamIds.length === 0 || teamIds.includes(c.authorId))
    ) {
      if (c.decision === 'approved') {
        approvedSet.add(c.authorId);
        reviewedSet.add(c.authorId);
      } else if (c.decision === 'revision_required') {
        revisionSet.add(c.authorId);
        reviewedSet.add(c.authorId);
      }
    }
  }

  const approvedJudgeIds = Array.from(approvedSet);
  const revisionJudgeIds = Array.from(revisionSet);
  const reviewedJudgeIds = Array.from(reviewedSet);
  const requiredCount = Math.max(1, teamIds.length);
  const approvedCount = approvedJudgeIds.length;
  const reviewedCount = reviewedJudgeIds.length;
  const allReviewed =
    teamIds.length > 0
      ? teamIds.every((id) => reviewedSet.has(id))
      : reviewedCount >= 1;
  const allApproved =
    teamIds.length > 0
      ? teamIds.every((id) => approvedSet.has(id))
      : approvedCount >= 1;

  return {
    currentVer,
    teamIds,
    approvedJudgeIds,
    revisionJudgeIds,
    reviewedJudgeIds,
    requiredCount,
    approvedCount,
    reviewedCount,
    allReviewed,
    allApproved,
  };
}

/** Tracks per-member Working Team approvals for the latest Step 1 Plan version (unanimous required). */
export function getStep1PlanApprovalProgress(project: QualityProject): Step1ApprovalProgress {
  const progress = getStepApprovalProgress(project, 1, 1, 'Plan v1');
  return { ...progress, currentPlanVer: progress.currentVer };
}

/** Tracks per-member Working Team approvals for the latest Step 3 Study version (unanimous required). */
export function getStep3StudyApprovalProgress(project: QualityProject): StepApprovalProgress {
  return getStepApprovalProgress(project, 2, 3, 'Result v1');
}

/** Role-based file access check: Closed projects are public in Repository; active ones require owner/Admin/assigned Judge. */
export function canAccessProjectFiles(
  project: QualityProject,
  viewer: { id: string; role: UserRole; name?: string } | null,
): boolean {
  if (project.status === 'Closed') return true;
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  if (viewer.role === 'user') {
    return (
      project.ownerUserId === viewer.id ||
      (viewer.name ? isUserInProjectTeam(project, { id: viewer.id, name: viewer.name }) : false)
    );
  }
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

// Step 4: CLOSED (Working Team pass -> Admin direct verification & closure; no User re-upload or scheduling)
export function canUserSubmitFinal(_project: QualityProject): boolean {
  return false;
}

export function canJudgeReviewFinalChange(_project: QualityProject): boolean {
  return false;
}

export function canAdminReviewFinal(project: QualityProject): boolean {
  return project.status === 'Pending Admin Final Review';
}

export function canAdminScheduleFinal(_project: QualityProject): boolean {
  return false;
}

export function canUserScheduleFinal(_project: QualityProject): boolean {
  return false;
}

/** Admin verifies completeness and closes the project directly after Working Team STUDY approval. */
export function canAdminCloseProject(project: QualityProject): boolean {
  return (
    project.status === 'Pending Admin Final Review' ||
    project.status === 'Final Approved' ||
    project.status === 'Presentation Scheduled'
  );
}

// ======================================================
// Evaluation Summary & 2/3 Contest Eligibility Rule
// ======================================================

export const EVALUATION_DIMENSION_KEYS: EvaluationDimensionKey[] = [
  'Value',
  'Acceptable',
  'Suitable',
  'Feasible',
  'Enduring',
];

export const PROGRAM_LEVEL_META: Record<
  ProgramLevel,
  {
    code: ProgramLevel;
    label: string;
    shortLabel: string;
    enLabel: string;
    passesTwoThirdsRule: boolean;
  }
> = {
  SIMPLE_INNOVATIVE: {
    code: 'SIMPLE_INNOVATIVE',
    label: 'Simple / Innovative Project (ไม่ใช่ CQI/R2R)',
    shortLabel: 'Simple / Innovative',
    enLabel: 'Simple / Innovative',
    passesTwoThirdsRule: false,
  },
  CQI_INTERMEDIATE: {
    code: 'CQI_INTERMEDIATE',
    label: 'CQI ระดับกลาง (Intermediate)',
    shortLabel: 'CQI (Intermediate)',
    enLabel: 'CQI Intermediate',
    passesTwoThirdsRule: true,
  },
  CQI_STRONGER: {
    code: 'CQI_STRONGER',
    label: 'CQI ระดับเข้มแข็ง (Stronger)',
    shortLabel: 'CQI (Stronger)',
    enLabel: 'CQI Stronger',
    passesTwoThirdsRule: true,
  },
  R2R_RESEARCH: {
    code: 'R2R_RESEARCH',
    label: 'R2R (Routine to Research)',
    shortLabel: 'R2R Research',
    enLabel: 'R2R Research',
    passesTwoThirdsRule: true,
  },
};

export function createDefaultRatingOptions(maxScore = 20): EvaluationRatingOption[] {
  const safeMax = Math.max(4, Math.round(maxScore));
  return [
    { id: 'excellent', label: 'ดีมาก', score: safeMax },
    { id: 'good', label: 'ดี', score: Math.round(safeMax * 0.75) },
    { id: 'fair', label: 'ปานกลาง', score: Math.round(safeMax * 0.5) },
    { id: 'improve', label: 'ควรปรับปรุง', score: Math.round(safeMax * 0.25) },
  ];
}

export const DEFAULT_RATING_OPTIONS: EvaluationRatingOption[] = createDefaultRatingOptions(20);

export function getItemMaxScore(item: {
  scoreType: 'numeric' | 'rating';
  maxScore: number;
  ratingOptions?: EvaluationRatingOption[];
}): number {
  if (item.scoreType === 'rating' && item.ratingOptions && item.ratingOptions.length > 0) {
    return Math.max(0, ...item.ratingOptions.map((o) => Number(o.score) || 0));
  }
  return Math.max(0, Number(item.maxScore) || 0);
}

export function getSectionEffectiveMaxScore(section: EvaluationCriterionSection): number {
  if (section.subItems && section.subItems.length > 0) {
    if (section.scoreType === 'rating') {
      return section.subItems.reduce(
        (sum, sub) =>
          sum +
          getItemMaxScore({
            scoreType: 'rating',
            maxScore: sub.maxScore,
            ratingOptions:
              sub.ratingOptions && sub.ratingOptions.length > 0
                ? sub.ratingOptions
                : section.ratingOptions,
          }),
        0,
      );
    }
    return section.subItems.reduce((sum, sub) => sum + Math.max(0, Number(sub.maxScore) || 0), 0);
  }
  return getItemMaxScore(section);
}

export function getEvaluationConfigMaxTotal(config?: EvaluationFormConfig): number {
  if (!config || config.sections.length === 0) return 100;
  return config.sections.reduce((sum, sec) => sum + getSectionEffectiveMaxScore(sec), 0);
}

export function getConfigItemLookup(
  config?: EvaluationFormConfig,
): Map<string, { id: string; title: string; maxScore: number }> {
  const map = new Map<string, { id: string; title: string; maxScore: number }>();
  if (!config) return map;
  for (const sec of config.sections) {
    if (sec.subItems && sec.subItems.length > 0) {
      for (const sub of sec.subItems) {
        const subMax =
          sec.scoreType === 'rating'
            ? getItemMaxScore({
                scoreType: 'rating',
                maxScore: sub.maxScore,
                ratingOptions:
                  sub.ratingOptions && sub.ratingOptions.length > 0
                    ? sub.ratingOptions
                    : sec.ratingOptions,
              })
            : Math.max(0, Number(sub.maxScore) || 0);
        map.set(sub.id, {
          id: sub.id,
          title: sub.title,
          maxScore: subMax,
        });
      }
    } else {
      map.set(sec.id, { id: sec.id, title: sec.title, maxScore: getItemMaxScore(sec) });
    }
  }
  return map;
}

export function createDefaultHeroBanners(): HeroBannerSlide[] {
  return [
    {
      id: 'pdca-lifecycle',
      imageUrl: '/src/assets/images/hero_navy_red_pdca_1795077553232.jpg',
      title: 'PDCA 4-Step Quality Lifecycle',
      alt: 'ภาพกราฟิกศูนย์พัฒนาคุณภาพโรงพยาบาลและวงจร PDCA โทนสีน้ำเงินเข้ม แดงสด และขาว',
    },
    {
      id: 'announcement-submission-2569',
      imageUrl: '/src/assets/images/announcement_submission_2569.jpg',
      title: 'ประกาศเปิดรับผลงานคุณภาพ ประจำปี 2569',
      alt: 'ภาพประกาศเปิดรับส่งบทคัดย่อโครงการพัฒนาคุณภาพ ประจำปี 2569',
    },
    {
      id: 'announcement-coaching-schedule',
      imageUrl: '/src/assets/images/announcement_coaching_schedule.jpg',
      title: 'กำหนดการนำเสนอและคลินิก Coaching',
      alt: 'ภาพกำหนดการนำเสนอผลงานและคลินิก Coaching ศูนย์พัฒนาคุณภาพ',
    },
  ];
}

export function createDefaultEvaluationConfig(): EvaluationFormConfig {
  return {
    sections: [
      {
        id: 'sec-default-5d',
        title: 'เกณฑ์ประเมินผลงานคุณภาพ 5 ด้าน (Working Team)',
        description: 'กำหนดคำอธิบาย คะแนนสูงสุด และลำดับการแสดงผลสำหรับขั้นตอน STUDY - ประเมินคะแนน',
        scoreType: 'numeric',
        maxScore: 100,
        subItems: [
          {
            id: 'Value',
            title: 'Value (คุณค่าต่อผู้ป่วยและองค์กร)',
            description: 'ความคุ้มค่าและผลกระทบเชิงบวกต่อคุณภาพบริการและความปลอดภัยผู้ป่วย',
            scoreType: 'numeric',
            maxScore: 20,
            ratingOptions: createDefaultRatingOptions(20),
          },
          {
            id: 'Acceptable',
            title: 'Acceptable (การยอมรับจากผู้เกี่ยวข้อง)',
            description: 'ความสอดคล้องกับมาตรฐานวิชาชีพและการยอมรับจากทีมสหสาขาวิชาชีพ',
            scoreType: 'numeric',
            maxScore: 20,
            ratingOptions: createDefaultRatingOptions(20),
          },
          {
            id: 'Suitable',
            title: 'Suitable (ความเหมาะสมกับบริบท)',
            description: 'ความเหมาะสมของแนวทางแก้ไขปัญหาต่อบริบทของหน่วยงานและโรงพยาบาล',
            scoreType: 'numeric',
            maxScore: 20,
            ratingOptions: createDefaultRatingOptions(20),
          },
          {
            id: 'Feasible',
            title: 'Feasible (ความเป็นไปได้ในการปฏิบัติ)',
            description: 'ความสามารถในการนำไปใช้จริงด้วยทรัพยากรและระยะเวลาที่มีอยู่',
            scoreType: 'numeric',
            maxScore: 20,
            ratingOptions: createDefaultRatingOptions(20),
          },
          {
            id: 'Enduring',
            title: 'Enduring (ความยั่งยืนและการขยายผล)',
            description: 'ความต่อเนื่องหลังสิ้นสุดโครงการและศักยภาพในการขยายผลสู่หน่วยงานอื่น',
            scoreType: 'numeric',
            maxScore: 20,
            ratingOptions: createDefaultRatingOptions(20),
          },
        ],
      },
    ],
    programLevelTitle: 'เกณฑ์ระดับโครงการ',
    programLevelDescription:
      'จำแนกระดับโครงการเพื่อตรวจสอบเกณฑ์ 2 ใน 3 สำหรับการคัดเลือกเข้าสู่เวทีประกวด (หัวข้อนี้เป็นเกณฑ์บังคับของระบบ)',
    programLevelOptions: [
      {
        code: 'SIMPLE_INNOVATIVE',
        label: PROGRAM_LEVEL_META.SIMPLE_INNOVATIVE.label,
        passesTwoThirdsRule: PROGRAM_LEVEL_META.SIMPLE_INNOVATIVE.passesTwoThirdsRule,
      },
      {
        code: 'CQI_INTERMEDIATE',
        label: PROGRAM_LEVEL_META.CQI_INTERMEDIATE.label,
        passesTwoThirdsRule: PROGRAM_LEVEL_META.CQI_INTERMEDIATE.passesTwoThirdsRule,
      },
      {
        code: 'CQI_STRONGER',
        label: PROGRAM_LEVEL_META.CQI_STRONGER.label,
        passesTwoThirdsRule: PROGRAM_LEVEL_META.CQI_STRONGER.passesTwoThirdsRule,
      },
      {
        code: 'R2R_RESEARCH',
        label: PROGRAM_LEVEL_META.R2R_RESEARCH.label,
        passesTwoThirdsRule: PROGRAM_LEVEL_META.R2R_RESEARCH.passesTwoThirdsRule,
      },
    ],
  };
}

/**
 * Computes average criterion scores and checks the 2/3 contest eligibility rule:
 * Evaluators choosing non-Simple levels (or options marked passesTwoThirdsRule: true)
 * must be >= ceil((totalEvaluators * 2) / 3).
 */
export function computeEvaluationSummary(
  project: QualityProject,
  evaluationConfig?: EvaluationFormConfig,
): EvaluationSummary | undefined {
  const rawEvaluations = project.evaluations ?? [];
  if (rawEvaluations.length === 0) return undefined;

  const cycle = project.cycleNumber ?? 1;
  const normalizeVer = (ver?: string) =>
    ver
      ? ver
          .replace(/^Work\s+v/i, 'Result v')
          .replace(/^(Plan|Result|Final)\s+v(\d+)$/i, (_m, pfx, num) => `${pfx} v${cycle}.${num}`)
      : undefined;

  const targetVer =
    normalizeVer(project.approvedWorkVersion) ??
    normalizeVer(getLatestStepVersionLabel(project, 2));

  const matching = targetVer
    ? rawEvaluations.filter((ev) => normalizeVer(ev.fileVersion) === targetVer)
    : rawEvaluations;
  const pool = matching.length > 0 ? matching : rawEvaluations;

  // Keep latest evaluation per judge
  const byJudge = new Map<string, WorkingTeamEvaluation>();
  const sorted = [...pool].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  for (const ev of sorted) {
    byJudge.set(ev.judgeId, ev);
  }

  const evaluations = Array.from(byJudge.values());
  const totalEvaluators = evaluations.length;
  if (totalEvaluators === 0) return undefined;

  const defaultConfig = createDefaultEvaluationConfig();
  const defaultItemMap = getConfigItemLookup(defaultConfig);
  const configItemMap = getConfigItemLookup(evaluationConfig);

  // Collect ordered unique criterion keys across evaluations + config (fallback to default 5)
  const orderedKeys: string[] = [];
  const seenKeys = new Set<string>();
  const addKey = (key: string) => {
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      orderedKeys.push(key);
    }
  };

  for (const ev of evaluations) {
    for (const key of Object.keys(ev.scores ?? {})) {
      addKey(key);
    }
  }
  if (orderedKeys.length === 0) {
    for (const item of (configItemMap.size > 0 ? configItemMap : defaultItemMap).values()) {
      addKey(item.id);
    }
  }

  const sumScores: Record<string, number> = {};
  for (const key of orderedKeys) sumScores[key] = 0;

  const levelCounts: Record<string, number> = {
    SIMPLE_INNOVATIVE: 0,
    CQI_INTERMEDIATE: 0,
    CQI_STRONGER: 0,
    R2R_RESEARCH: 0,
  };

  const passMap = new Map<string, boolean>();
  if (evaluationConfig?.programLevelOptions) {
    for (const opt of evaluationConfig.programLevelOptions) {
      passMap.set(opt.code, opt.passesTwoThirdsRule);
    }
  }

  let totalSum = 0;
  let maxTotalSum = 0;
  let maxTotalCount = 0;
  let passingCount = 0;

  for (const ev of evaluations) {
    for (const key of orderedKeys) {
      sumScores[key] += ev.scores?.[key]?.score ?? 0;
    }
    totalSum += ev.totalScore;
    if (typeof ev.maxTotalScore === 'number' && ev.maxTotalScore > 0) {
      maxTotalSum += ev.maxTotalScore;
      maxTotalCount += 1;
    }
    levelCounts[ev.programLevel] = (levelCounts[ev.programLevel] ?? 0) + 1;
    const legacyMeta =
      ev.programLevel in PROGRAM_LEVEL_META
        ? PROGRAM_LEVEL_META[ev.programLevel as keyof typeof PROGRAM_LEVEL_META]
        : undefined;
    const passes =
      passMap.get(ev.programLevel) ??
      legacyMeta?.passesTwoThirdsRule ??
      (ev.programLevel !== 'SIMPLE_INNOVATIVE' &&
        ev.programLevel !== 'Simple / Innovative');
    if (passes) {
      passingCount += 1;
    }
  }

  const round1 = (val: number) => Math.round(val * 10) / 10;
  const averageScores: Record<string, number> = {};
  const sectionMeta: Array<{ id: string; title: string; maxScore: number }> = [];

  for (const key of orderedKeys) {
    averageScores[key] = round1(sumScores[key] / totalEvaluators);
    const fromEval = evaluations.find((ev) => ev.scores?.[key])?.scores?.[key];
    const fromConfig = configItemMap.get(key) ?? defaultItemMap.get(key);
    const title = fromEval?.title ?? fromConfig?.title ?? key;
    const maxScore = fromEval?.maxScore ?? fromConfig?.maxScore ?? 20;
    sectionMeta.push({ id: key, title, maxScore });
  }

  const computedMaxTotal =
    maxTotalCount > 0
      ? round1(maxTotalSum / maxTotalCount)
      : sectionMeta.reduce((sum, s) => sum + s.maxScore, 0) || 100;

  const averageTotalScore = round1(totalSum / totalEvaluators);
  const requiredPassingCount = Math.ceil((totalEvaluators * 2) / 3);
  const contestEligible = passingCount >= requiredPassingCount;

  return {
    fileVersion: targetVer,
    averageScores,
    averageTotalScore,
    maxTotalScore: computedMaxTotal,
    sectionMeta,
    totalEvaluators,
    passingCount,
    requiredPassingCount,
    contestEligible,
    levelCounts,
    computedAt: new Date().toISOString(),
  };
}

const LEGACY_PROGRAM_LEVEL_TO_CATEGORY: Record<string, string> = {
  SIMPLE_INNOVATIVE: 'Simple / Innovative',
  CQI_INTERMEDIATE: 'CQI-Intermediate (PDSA 2nd loop)',
  CQI_STRONGER: 'CQI-Stronger (PDSA 3rd loop up)',
  R2R_RESEARCH: 'R2R / Research',
};

/** Maps legacy ProgramLevel codes to readable project category labels, or returns custom labels as-is. */
export function formatProgramLevelLabel(level: ProgramLevel | undefined): string {
  if (!level) return '-';
  return LEGACY_PROGRAM_LEVEL_TO_CATEGORY[level] ?? level;
}

/** Returns the resulting ProgramLevel from evaluation summary (admin override > majority vote). */
export function getSummaryProgramLevel(summary: EvaluationSummary): ProgramLevel {
  if (summary.adminOverrideLevel) return summary.adminOverrideLevel;
  const counts = summary.levelCounts ?? {};
  const entries = Object.entries(counts).filter(([, c]) => c > 0);
  if (entries.length === 0) return 'CQI_INTERMEDIATE';

  // Preserve legacy 2/3 tie-breaking for legacy codes when all entries are legacy codes
  const legacyKeys = new Set([
    'SIMPLE_INNOVATIVE',
    'CQI_INTERMEDIATE',
    'CQI_STRONGER',
    'R2R_RESEARCH',
  ]);
  if (entries.every(([k]) => legacyKeys.has(k))) {
    if (!summary.contestEligible) return 'SIMPLE_INNOVATIVE';
    const passingOrder: ProgramLevel[] = ['R2R_RESEARCH', 'CQI_STRONGER', 'CQI_INTERMEDIATE'];
    let bestLevel: ProgramLevel = 'CQI_INTERMEDIATE';
    let bestCount = -1;
    for (const lvl of passingOrder) {
      const count = counts[lvl] ?? 0;
      if (count > bestCount) {
        bestCount = count;
        bestLevel = lvl;
      }
    }
    return bestLevel;
  }

  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

// ======================================================
// File Version Helpers (Plan v1.1/v1.2, Result v1.1/v1.2, Cycle v2.1...)
// ======================================================

export function formatVersionLabel(
  step: 1 | 2 | 4,
  version: number,
  cycleNumber = 1,
): string {
  const prefix = step === 1 ? 'Plan' : step === 2 ? 'Result' : 'Final';
  return `${prefix} v${cycleNumber}.${version}`;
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

  const cycle = project.cycleNumber ?? 1;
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
    const targetLabel = formatVersionLabel(step, ver, cycle);
    const hasDottedVersion =
      file.versionLabel && /^(Plan|Result|Final)\s+v\d+\.\d+$/i.test(file.versionLabel);
    const label = hasDottedVersion ? file.versionLabel! : targetLabel;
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
  const cycle = project.cycleNumber ?? 1;
  if (project.approvedWorkVersion) {
    const normalized = project.approvedWorkVersion
      .replace(/^Work\s+v/i, 'Result v')
      .replace(/^(Plan|Result|Final)\s+v(\d+)$/i, (_m, pfx, num) => `${pfx} v${cycle}.${num}`);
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
      to: '/admin/home',
      label: lang === 'en' ? 'Admin Home' : 'หน้าหลักผู้ดูแลระบบ',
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
      queueNameTh = 'คิวรอ Admin ปิดโครงการ (Closed)';
      queueNameEn = 'Admin Closure Queue';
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
