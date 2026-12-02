import assert from 'node:assert/strict';
import test from 'node:test';
import { MOCK_PROJECTS, createInitialMockStore } from '../data/mockData';
import type { AppNotification, QualityProject, UploadedFileMeta } from '../types/quality';
import { buildAppointmentIcs } from './icsGenerator';
import {
  appendDeduplicatedNotifications,
  isNotificationForUser,
} from './notificationEvents';
import {
  WORKFLOW_STATUS_LIST,
  canAccessProjectFiles,
  canAdminCloseProject,
  canAdminReviewAbstract,
  canAdminReviewFinal,
  canAdminReviewFull,
  canAdminScheduleFinal,
  canAdminSchedulePlan,
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  canJudgeStartReviewFull,
  canUserEditAbstract,
  canUserScheduleFinal,
  canUserSchedulePlan,
  canUserStartStep2,
  canUserSubmitFinal,
  canUserSubmitFull,
  computeDashboardAnalytics,
  computeDepartmentMedals,
  computeMedalTierFromClosedCount,
  detectAbstractFileType,
  detectAllowedPresentationFileType,
  detectPdfOnlyFileType,
  formatVersionLabel,
  getApprovedWorkGroup,
  getBackDestination,
  getFinalDeliverableFiles,
  getNextStepVersionNumber,
  getStepFileVersions,
  isProjectAssignedToJudge,
  migrateLegacyProject,
  searchPublicProjects,
  validateWorkFile,
} from './workflowEngine';

function makeProject(overrides: Partial<QualityProject> = {}): QualityProject {
  return {
    ...MOCK_PROJECTS[0],
    ...overrides,
  };
}

test('WORKFLOW_STATUS_LIST covers all 14 active PDCA workflow statuses without duplicates', () => {
  assert.equal(WORKFLOW_STATUS_LIST.length, 14);
  const statuses = new Set(WORKFLOW_STATUS_LIST.map((s) => s.status));
  assert.equal(statuses.size, 14);
  assert.equal(statuses.has('Pending Judge Final Change Review'), true);
  // Removed legacy PLAN scheduling and intermediate Presentation Scheduled states from active list
  assert.equal(statuses.has('Abstract Approved'), false);
  assert.equal(statuses.has('Planning Scheduled'), false);
  assert.equal(statuses.has('Presentation Scheduled'), false);
});

test('migrateLegacyProject migrates old statuses (including Presentation Scheduled -> Closed) non-destructively', () => {
  const legacyPlan = makeProject({ status: 'Planning Scheduled', currentStep: 1 });
  const migratedPlan = migrateLegacyProject(legacyPlan);
  assert.equal(migratedPlan.status, 'In Progress');
  assert.equal(migratedPlan.currentStep, 2);
  assert.equal(migratedPlan.history.length, legacyPlan.history.length);

  const legacyFull = makeProject({ status: 'Pending Admin Full Submission', currentStep: 2 });
  const migratedFull = migrateLegacyProject(legacyFull);
  assert.equal(migratedFull.status, 'Pending Judge Detailed Review');
  assert.equal(migratedFull.currentStep, 3);

  const legacyScheduled = makeProject({ status: 'Presentation Scheduled', currentStep: 4 });
  const migratedClosed = migrateLegacyProject(legacyScheduled);
  assert.equal(migratedClosed.status, 'Closed');
  assert.equal(migratedClosed.currentStep, 4);
  assert.ok(migratedClosed.closedAt);
});

test('Strict role, assignment, and file-access guards enforce PLAN -> DO -> STUDY -> CLOSED boundaries', () => {
  const pendingAdminAbs = makeProject({
    ownerUserId: 'usr-1',
    assignedJudgeId: 'jdg-1',
    status: 'Pending Admin Abstract',
    currentStep: 1,
  });
  assert.equal(canAdminReviewAbstract(pendingAdminAbs), true);
  assert.equal(canJudgeReviewAbstract(pendingAdminAbs), false);
  assert.equal(canAdminSchedulePlan(pendingAdminAbs), false);
  assert.equal(canUserSchedulePlan(pendingAdminAbs), false);
  assert.equal(canUserStartStep2(pendingAdminAbs), false);
  assert.equal(canUserSubmitFull(pendingAdminAbs), false);

  // Judge assignment isolation
  assert.equal(isProjectAssignedToJudge(pendingAdminAbs, 'jdg-1'), true);
  assert.equal(isProjectAssignedToJudge(pendingAdminAbs, 'jdg-2'), false);

  // File access permissions
  assert.equal(canAccessProjectFiles(pendingAdminAbs, null), false);
  assert.equal(canAccessProjectFiles(pendingAdminAbs, { id: 'usr-1', role: 'user' }), true);
  assert.equal(canAccessProjectFiles(pendingAdminAbs, { id: 'usr-2', role: 'user' }), false);
  assert.equal(canAccessProjectFiles(pendingAdminAbs, { id: 'adm-1', role: 'admin' }), true);
  assert.equal(canAccessProjectFiles(pendingAdminAbs, { id: 'jdg-1', role: 'judge' }), true);
  assert.equal(canAccessProjectFiles(pendingAdminAbs, { id: 'jdg-2', role: 'judge' }), false);

  const closedProj = makeProject({ status: 'Closed', currentStep: 4 });
  assert.equal(canAccessProjectFiles(closedProj, null), true);

  // DO -> STUDY direct routing (no Admin full submission gate)
  const inProgress = makeProject({ status: 'In Progress', currentStep: 2 });
  assert.equal(canUserSubmitFull(inProgress), true);
  assert.equal(canAdminReviewFull(inProgress), false);

  // CLOSED guards
  const finalSub = makeProject({ status: 'Final Submission', currentStep: 4 });
  assert.equal(canUserSubmitFinal(finalSub), true);
  assert.equal(canAdminReviewFinal(finalSub), false);

  const judgeChangeGate = makeProject({ status: 'Pending Judge Final Change Review', currentStep: 4 });
  assert.equal(canJudgeReviewFinalChange(judgeChangeGate), true);
  assert.equal(canAdminReviewFinal(judgeChangeGate), false);

  const finalRev = makeProject({ status: 'Final Revision Required', currentStep: 4 });
  assert.equal(canUserSubmitFinal(finalRev), true);
  assert.equal(canUserSubmitFull(finalRev), false); // Stays strictly inside CLOSED!

  const finalApproved = makeProject({ status: 'Final Approved', currentStep: 4 });
  assert.equal(canAdminScheduleFinal(finalApproved), true);
  assert.equal(canUserScheduleFinal(finalApproved), false);
  assert.equal(canAdminCloseProject(finalApproved), false); // Cannot close before presentation!

  const presScheduled = makeProject({ status: 'Presentation Scheduled', currentStep: 4 });
  assert.equal(canAdminCloseProject(presScheduled), true);
});

test('validateWorkFile verifies PDF/PPT signatures and rejects corrupted or unsupported files', async () => {
  const validPdf = new Blob(['%PDF-1.7\n1 0 obj\n<<>>\nendobj'], { type: 'application/pdf' });
  assert.equal((await validateWorkFile(validPdf, 'work.pdf', validPdf.size)).ok, true);

  const validPptx = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00])], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  assert.equal((await validateWorkFile(validPptx, 'slides.pptx', validPptx.size)).ok, true);

  const corruptedPdf = new Blob(['NOT_A_PDF_HEADER'], { type: 'application/pdf' });
  assert.equal((await validateWorkFile(corruptedPdf, 'broken.pdf', corruptedPdf.size)).ok, false);

  const emptyPdf = new Blob([], { type: 'application/pdf' });
  assert.equal((await validateWorkFile(emptyPdf, 'empty.pdf', 0)).ok, false);

  assert.equal((await validateWorkFile(validPdf, 'malware.exe', validPdf.size)).ok, false);
});

test('TEST 1 & TEST 2: PLAN flow (AI summary -> User confirm -> Admin assigns Judge -> Judge reject/resubmit OR Judge approve -> DO)', () => {
  let notifications: AppNotification[] = [];
  const planV1: UploadedFileMeta = {
    id: 'plan-v1',
    projectId: 'p-test-1',
    fileName: 'plan_v1.pdf',
    fileType: 'PDF',
    fileSizeBytes: 500000,
    storagePath: '/api/files/plan-v1',
    uploadedAt: '2026-11-24T09:00:00.000Z',
    uploadedBy: 'นพ.ธนกฤต วงศ์พัฒนา',
    mockUrl: 'https://local/plan_v1.pdf',
    step: 1,
    version: 1,
    versionLabel: 'Plan v1',
    reviewStatus: 'pending',
  };

  // User confirms AI data & submits Plan v1
  let proj = makeProject({
    id: 'p-test-1',
    projectCode: 'QC-2569-901',
    ownerUserId: 'usr-demo-1',
    ownerName: 'นพ.ธนกฤต วงศ์พัฒนา',
    aiSummary: 'สรุปโครงการโดย AI สำหรับประกอบการพิจารณา',
    aiDataConfirmedAt: '2026-11-24T09:00:00.000Z',
    abstractFile: planV1,
    fileHistory: [planV1],
    status: 'Pending Admin Abstract',
    currentStep: 1,
  });
  notifications = appendDeduplicatedNotifications(notifications, 'plan_submitted', proj, 'v1');
  // Calling again with same suffix must NOT duplicate notifications
  const countBeforeDup = notifications.length;
  notifications = appendDeduplicatedNotifications(notifications, 'plan_submitted', proj, 'v1');
  assert.equal(notifications.length, countBeforeDup);

  // Admin selects Judge & forwards
  assert.equal(canAdminReviewAbstract(proj), true);
  proj = {
    ...proj,
    assignedJudgeId: 'jdg-demo-1',
    assignedJudgeName: 'รศ.ดร.นพ.กิตติพงศ์ ปรีชาชาญ',
    status: 'Pending Judge Abstract',
    currentStep: 1,
  };
  notifications = appendDeduplicatedNotifications(notifications, 'judge_assigned', proj, 'v1');
  assert.equal(
    notifications.some((n) => isNotificationForUser(n, 'jdg-demo-1', 'judge')),
    true,
  );

  // TEST 1: Judge rejects -> returns to User -> User uploads Plan v2 & resubmits
  assert.equal(canJudgeReviewAbstract(proj), true);
  proj = { ...proj, status: 'Abstract Revision Required', currentStep: 1 };
  notifications = appendDeduplicatedNotifications(notifications, 'plan_rejected', proj, 'v1');
  assert.equal(canUserEditAbstract(proj), true);

  const nextPlanVer = getNextStepVersionNumber(proj, 1);
  assert.equal(nextPlanVer, 2);
  const planV2: UploadedFileMeta = {
    ...planV1,
    id: 'plan-v2',
    fileName: 'plan_v2.pdf',
    uploadedAt: '2026-11-24T10:00:00.000Z',
    version: 2,
    versionLabel: 'Plan v2',
  };
  proj = {
    ...proj,
    abstractFile: planV2,
    fileHistory: [...proj.fileHistory, planV2],
    status: 'Pending Admin Abstract',
    currentStep: 1,
  };
  assert.equal(getStepFileVersions(proj, 1).length, 2); // Plan v1 preserved!

  // TEST 2: Admin forwards to Judge -> Judge approves -> goes DIRECTLY to DO ('In Progress', Step 2)
  proj = { ...proj, status: 'Pending Judge Abstract', currentStep: 1 };
  proj = { ...proj, status: 'In Progress', currentStep: 2 };
  notifications = appendDeduplicatedNotifications(notifications, 'plan_approved', proj, 'v2');
  assert.equal(proj.currentStep, 2);
  assert.equal(canUserSubmitFull(proj), true);
});

test('TEST 3 & TEST 4: DO -> STUDY versioned loop (v1 -> revise with page/slide -> v2 -> approve -> CLOSED confirm original)', () => {
  const workV1: UploadedFileMeta = {
    id: 'work-v1',
    projectId: 'p-test-3',
    fileName: 'full_work_v1.pdf',
    fileType: 'PDF',
    fileSizeBytes: 2100000,
    storagePath: '/api/files/work-v1',
    uploadedAt: '2026-11-24T11:00:00.000Z',
    uploadedBy: 'User A',
    mockUrl: 'https://local/full_work_v1.pdf',
    step: 2,
    version: 1,
    versionLabel: 'Work v1',
    reviewStatus: 'pending',
  };

  // User uploads Work v1 in DO -> routes directly to Judge in STUDY
  let proj = makeProject({
    id: 'p-test-3',
    assignedJudgeId: 'jdg-demo-1',
    fullSubmissionFile: workV1,
    fullSubmissionFiles: [workV1],
    fileHistory: [workV1],
    finalSubmissionFile: null,
    finalSubmissionFiles: [],
    comments: [],
    status: 'Pending Judge Detailed Review',
    currentStep: 3,
  });
  assert.equal(canJudgeReviewFull(proj), true);

  // TEST 3: Judge requests revision with PDF page & PPT slide references -> returns to DO
  proj = {
    ...proj,
    status: 'Detailed Revision Required',
    currentStep: 2,
    comments: [
      {
        id: 'c-v1',
        authorId: 'jdg-demo-1',
        authorName: 'Judge 1',
        authorRole: 'judge',
        step: 3,
        decision: 'revision_required',
        comment: 'ปรับกราฟหน้า 4',
        fileVersion: 'Work v1',
        pageReferences: [{ id: 'r1', targetType: 'page', number: '4', note: 'เพิ่มค่า Baseline' }],
        createdAt: '2026-11-24T12:00:00.000Z',
      },
    ],
  };
  assert.equal(canUserSubmitFull(proj), true);
  assert.equal(getNextStepVersionNumber(proj, 2), 2);

  // User uploads Work v2 without overwriting Work v1 -> back to Judge in STUDY
  const workV2: UploadedFileMeta = {
    ...workV1,
    id: 'work-v2',
    fileName: 'full_work_v2.pdf',
    uploadedAt: '2026-11-24T13:00:00.000Z',
    version: 2,
    versionLabel: 'Work v2',
  };
  proj = {
    ...proj,
    fullSubmissionFile: workV2,
    fullSubmissionFiles: [workV2],
    fileHistory: [...proj.fileHistory, workV2],
    status: 'Pending Judge Detailed Review',
    currentStep: 3,
  };
  const studyVersions = getStepFileVersions(proj, 2);
  assert.equal(studyVersions.length, 2);
  assert.equal(studyVersions[0].versionLabel, 'Work v2');
  assert.equal(studyVersions[1].versionLabel, 'Work v1');

  // TEST 4: Judge approves Work v2 -> records approvedWorkVersion & advances automatically to CLOSED
  proj = {
    ...proj,
    approvedWorkVersion: 'Work v2',
    finalFileStatus: 'Pending Confirm',
    status: 'Final Submission',
    currentStep: 4,
  };
  const pulledApproved = getApprovedWorkGroup(proj);
  assert.ok(pulledApproved);
  assert.equal(pulledApproved.versionLabel, 'Work v2');
  assert.equal(pulledApproved.files[0].fileName, 'full_work_v2.pdf');

  // User clicks "ยืนยันไฟล์เดิม" (Confirm Original) -> no re-upload, goes to Admin check
  const confirmedFiles = pulledApproved.files.map((f) => ({
    ...f,
    reviewStatus: 'final_confirmed' as const,
    isFinalDeliverable: true,
  }));
  proj = {
    ...proj,
    finalFileStatus: 'Confirmed Original',
    finalConfirmedAt: '2026-11-24T14:00:00.000Z',
    finalSubmissionFile: confirmedFiles[0],
    finalSubmissionFiles: confirmedFiles,
    status: 'Pending Admin Final Review',
    currentStep: 4,
  };
  assert.equal(canAdminReviewFinal(proj), true);
  assert.equal(getFinalDeliverableFiles(proj)[0].id, 'work-v2');
});

test('TEST 5, TEST 6 & TEST 7: CLOSED replace file, substantive change gate, Admin closed-only revision, .ics schedule, presentation completion & Repository closure', () => {
  const approvedWorkV1: UploadedFileMeta = {
    id: 'work-approved-1',
    projectId: 'p-test-5',
    fileName: 'approved_study_v1.pdf',
    fileType: 'PDF',
    fileSizeBytes: 1800000,
    storagePath: '/api/files/work-approved-1',
    uploadedAt: '2026-11-20T10:00:00.000Z',
    uploadedBy: 'User B',
    mockUrl: 'https://local/approved_study_v1.pdf',
    step: 2,
    version: 1,
    versionLabel: 'Work v1',
    reviewStatus: 'approved',
    isApprovedStudyFile: true,
  };

  let proj = makeProject({
    id: 'p-test-5',
    projectCode: 'QC-2569-905',
    department: 'กลุ่มงานทันตกรรม',
    assignedJudgeId: 'jdg-demo-1',
    approvedWorkVersion: 'Work v1',
    finalFileStatus: 'Pending Confirm',
    fullSubmissionFile: approvedWorkV1,
    fullSubmissionFiles: [approvedWorkV1],
    finalSubmissionFile: null,
    finalSubmissionFiles: [],
    fileHistory: [approvedWorkV1],
    status: 'Final Submission',
    currentStep: 4,
  });

  // TEST 5: User selects "แก้ไขไฟล์" (uploads Final v1 without overwriting approved Work v1)
  const finalV1: UploadedFileMeta = {
    id: 'final-v1',
    projectId: 'p-test-5',
    fileName: 'final_polished_v1.pptx',
    fileType: 'PPT',
    fileSizeBytes: 3500000,
    storagePath: '/api/files/final-v1',
    uploadedAt: '2026-11-24T15:00:00.000Z',
    uploadedBy: 'User B',
    mockUrl: 'https://local/final_polished_v1.pptx',
    step: 4,
    version: 1,
    versionLabel: 'Final v1',
    reviewStatus: 'final_replaced',
    isFinalDeliverable: true,
  };

  // Substantive change routes to Judge first
  proj = {
    ...proj,
    finalFileStatus: 'Replaced',
    finalChangeNote: 'ปรับตัวชี้วัดรองในสไลด์สรุป',
    finalSubmissionFile: finalV1,
    finalSubmissionFiles: [finalV1],
    fileHistory: [...proj.fileHistory, finalV1],
    status: 'Pending Judge Final Change Review',
    currentStep: 4,
  };
  assert.equal(canJudgeReviewFinalChange(proj), true);
  assert.equal(getApprovedWorkGroup(proj)?.files[0].id, 'work-approved-1'); // Approved STUDY file intact!

  // Judge approves substantive change -> forwards to Admin
  proj = { ...proj, status: 'Pending Admin Final Review', currentStep: 4 };
  assert.equal(canAdminReviewFinal(proj), true);

  // TEST 6: Admin finds incomplete docs -> returns strictly inside CLOSED (never DO/STUDY)
  proj = { ...proj, status: 'Final Revision Required', currentStep: 4 };
  assert.equal(proj.currentStep, 4);
  assert.equal(canUserSubmitFinal(proj), true);
  assert.equal(canUserSubmitFull(proj), false);

  // User uploads Final v2 -> Admin verifies complete
  const finalV2: UploadedFileMeta = {
    ...finalV1,
    id: 'final-v2',
    fileName: 'final_complete_v2.pptx',
    uploadedAt: '2026-11-24T16:00:00.000Z',
    version: 2,
    versionLabel: 'Final v2',
  };
  proj = {
    ...proj,
    finalSubmissionFile: finalV2,
    finalSubmissionFiles: [finalV2],
    fileHistory: [...proj.fileHistory, finalV2],
    status: 'Pending Admin Final Review',
    currentStep: 4,
  };
  assert.equal(getStepFileVersions(proj, 4).length, 2);

  // TEST 7: Admin verifies complete -> schedules presentation (.ics) & closes project immediately!
  proj = { ...proj, status: 'Final Approved', currentStep: 4 };
  assert.equal(canAdminScheduleFinal(proj), true);

  proj = {
    ...proj,
    finalAppointment: {
      id: 'apt-final-905',
      activityType: 'final',
      date: '2026-12-10',
      timeSlot: '09:30 - 10:00 น.',
      location: 'ห้องประชุมศูนย์คุณภาพ ชั้น 3 อาคารอำนวยการ',
      scheduledBy: 'Admin',
      scheduledAt: '2026-11-24T16:30:00.000Z',
    },
    status: 'Closed',
    currentStep: 4,
    presentationCompletedAt: '2026-11-24T16:30:00.000Z',
    closedAt: '2026-11-24T16:30:00.000Z',
  };

  let notifications: AppNotification[] = [];
  notifications = appendDeduplicatedNotifications(
    notifications,
    'presentation_scheduled',
    proj,
    '2026-12-10',
  );
  assert.equal(notifications.some((n) => n.hasIcs && n.recipientRole === 'user'), true);
  assert.equal(notifications.some((n) => n.hasIcs && n.recipientRole === 'judge'), true);

  const ics = buildAppointmentIcs(proj, proj.finalAppointment!);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;TZID=Asia/Bangkok:20261210T093000'));

  assert.equal(proj.status, 'Closed');
  assert.equal(getFinalDeliverableFiles(proj)[0].versionLabel, 'Final v2');

  const analytics = computeDashboardAnalytics([proj]);
  assert.equal(analytics.closedCount, 1);
  assert.equal(analytics.departmentMedals[0].tier, 'Bronze');
});

test('Department Medal Tiers compute automatically from Closed project count (1=Bronze, 2=Silver, 3=Gold, 4+=Platinum)', () => {
  assert.equal(computeMedalTierFromClosedCount(0), 'None');
  assert.equal(computeMedalTierFromClosedCount(1), 'Bronze');
  assert.equal(computeMedalTierFromClosedCount(2), 'Silver');
  assert.equal(computeMedalTierFromClosedCount(3), 'Gold');
  assert.equal(computeMedalTierFromClosedCount(4), 'Platinum');

  const sample = [
    makeProject({ id: 'a1', department: 'OPD', status: 'Closed' }),
    makeProject({ id: 'a2', department: 'OPD', status: 'Closed' }),
    makeProject({ id: 'b1', department: 'ICU', status: 'Closed' }),
  ];
  const medals = computeDepartmentMedals(sample);
  assert.equal(medals[0].tier, 'Silver');
  assert.equal(medals[1].tier, 'Bronze');
});

test('Initial Mock Store migrates all 12 projects cleanly with zero numeric scores and valid analytics', () => {
  const initial = createInitialMockStore();
  assert.equal(initial.projects.length, 12);
  const analytics = computeDashboardAnalytics(initial.projects);
  assert.equal(analytics.total, 12);
  for (const project of initial.projects) {
    assert.notEqual(project.status, 'Abstract Approved');
    assert.notEqual(project.status, 'Planning Scheduled');
    assert.equal('score' in project, false);
    assert.equal('judgeScore' in project, false);
  }
  assert.equal(detectAllowedPresentationFileType('report.pdf'), 'PDF');
  assert.equal(detectAbstractFileType('plan.pdf'), 'PDF');
  assert.equal(detectPdfOnlyFileType('abstract-plan.pdf'), 'PDF');
  assert.equal(formatVersionLabel(2, 3), 'Result v3');
  assert.equal(getBackDestination('admin', '/admin/projects/1').to, '/admin/dashboard');
  assert.equal(searchPublicProjects(initial.projects, 'qc-2569-001').length, 1);
});
