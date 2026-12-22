import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { saveUploadedFileBlob } from '../services/pdfDocumentService';
import { storageRepository } from '../services/storageRepository';
import type {
  ActivityCategory,
  ActivityLog,
  AppNotification,
  AppointmentSlot,
  DimensionScoreMap,
  EvaluationFormConfig,
  HeroBannerSlide,
  HistoryEntry,
  NotificationEventType,
  PageSlideReference,
  PdcaStep,
  ProgramLevel,
  ProjectCategory,
  QualityProject,
  QualityStoreState,
  ScheduleSlot,
  TeamMemberDetail,
  UploadedFileMeta,
  UserAccount,
  UserRole,
  WorkflowStatus,
  WorkingTeamEvaluation,
} from '../types/quality';
import { appendDeduplicatedNotifications } from '../utils/notificationEvents';
import {
  canAdminCloseProject,
  canAdminReviewAbstract,
  canAdminReviewFinal,
  canAdminScheduleFinal,
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  canJudgeStartReviewFull,
  canUserEditAbstract,
  canUserSubmitFinal,
  canUserSubmitFull,
  computeEvaluationSummary,
  createDefaultEvaluationConfig,
  createDefaultHeroBanners,
  detectAbstractFileType,
  detectAllowedPresentationFileType,
  formatVersionLabel,
  getApprovedWorkGroup,
  getEvaluationConfigMaxTotal,
  getLatestStepVersionLabel,
  getNextStepVersionNumber,
  getStep1PlanApprovalProgress,
  getStep3StudyApprovalProgress,
  isProjectAssignedToJudge,
  PROGRAM_LEVEL_META,
} from '../utils/workflowEngine';

export interface AbstractFileInput {
  fileName: string;
  fileType?: 'PDF' | 'WORD';
  fileSizeBytes: number;
  blob?: Blob;
}

export interface AbstractFormInput {
  projectId?: string;
  title: string;
  category: ProjectCategory;
  department: string;
  projectLeader?: string;
  members: string[];
  memberDetails?: TeamMemberDetail[];
  contactPhone: string;
  objectives?: string;
  expectedOutcomes?: string;
  abstractText?: string;
  aiSummary?: string;
  abstractFile?: AbstractFileInput | null;
  removeAbstractFile?: boolean;
  aiConfirmed?: boolean;
  submitMode: 'draft' | 'submit';
}

export interface SubmissionFileInput {
  fileName: string;
  fileType: 'PDF' | 'PPT';
  fileSizeBytes: number;
  blob?: Blob;
}

export interface ActionResult<T = QualityProject> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface QualityContextValue {
  projects: QualityProject[];
  accounts: UserAccount[];
  scheduleSlots: ScheduleSlot[];
  notifications: AppNotification[];
  activityLogs: ActivityLog[];
  evaluationConfig: EvaluationFormConfig;
  heroBanners: HeroBannerSlide[];
  currentUser: UserAccount | null;
  loginAsAccount: (accountId: string) => ActionResult<UserAccount>;
  loginWithCredentials: (username: string, password: string) => ActionResult<UserAccount>;
  loginByRole: (role: UserRole) => ActionResult<UserAccount>;
  logout: () => void;
  resetDemoData: () => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  recordActivityLog: (
    entry: Omit<ActivityLog, 'id' | 'createdAt' | 'actorId' | 'actorName' | 'actorRole'> & {
      actorId?: string;
      actorName?: string;
      actorRole?: UserRole;
    },
  ) => void;
  saveOrSubmitAbstract: (input: AbstractFormInput) => ActionResult<QualityProject>;
  adminReviewAbstract: (
    projectId: string,
    decision: 'forwarded' | 'revision_required',
    comment: string,
    assignedJudgeId?: string | string[],
  ) => ActionResult<QualityProject>;
  judgeReviewAbstract: (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    attachmentFile?: SubmissionFileInput | SubmissionFileInput[],
  ) => ActionResult<QualityProject>;
  adminAssignPlanAppointment: (
    projectId: string,
    slot: Omit<AppointmentSlot, 'id' | 'activityType' | 'scheduledBy' | 'scheduledAt'>,
  ) => ActionResult<QualityProject>;
  startStep2Implementation: (projectId: string) => ActionResult<QualityProject>;
  submitFullDocument: (
    projectId: string,
    files: SubmissionFileInput | SubmissionFileInput[],
  ) => ActionResult<QualityProject>;
  judgeStartDetailedReview: (projectId: string) => ActionResult<QualityProject>;
  judgeReviewDetailed: (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    pageReferences?: PageSlideReference[],
    attachmentFile?: SubmissionFileInput | SubmissionFileInput[],
    evaluation?: { scores: DimensionScoreMap; programLevel: ProgramLevel },
  ) => ActionResult<QualityProject>;
  confirmApprovedFinalFile: (projectId: string) => ActionResult<QualityProject>;
  uploadReplacedFinalFile: (
    projectId: string,
    payload: {
      files: SubmissionFileInput[];
      isSubstantiveChange?: boolean;
      changeNote?: string;
    },
  ) => ActionResult<QualityProject>;
  judgeReviewFinalChange: (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
  ) => ActionResult<QualityProject>;
  submitFinalPackage: (
    projectId: string,
    payload: {
      useOriginalAbstract: boolean;
      finalAbstractText: string;
      file?: SubmissionFileInput;
      files?: SubmissionFileInput[];
    },
  ) => ActionResult<QualityProject>;
  adminReviewFinalSubmission: (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    summaryOptions?: {
      finalProgramLevel?: ProgramLevel;
      recommendedContestVenueIds?: string[];
      recommendedContestVenueTitles?: string[];
    },
  ) => ActionResult<QualityProject>;
  adminAssignFinalAppointment: (
    projectId: string,
    slot: Omit<AppointmentSlot, 'id' | 'activityType' | 'scheduledBy' | 'scheduledAt'>,
  ) => ActionResult<QualityProject>;
  adminCloseProject: (
    projectId: string,
    comment?: string,
    summaryOptions?: {
      finalProgramLevel?: ProgramLevel;
      recommendedContestVenueIds?: string[];
      recommendedContestVenueTitles?: string[];
    },
  ) => ActionResult<QualityProject>;
  adminChangeProjectLead: (projectId: string, memberName: string) => ActionResult<QualityProject>;
  submitProjectToContest: (projectId: string, note?: string) => ActionResult<QualityProject>;
  startNextProjectCycle: (projectId: string) => ActionResult<QualityProject>;
  createAccount: (input: Omit<UserAccount, 'id' | 'createdAt' | 'active'>) => ActionResult<UserAccount>;
  registerUserAccount: (input: {
    name: string;
    username: string;
    password: string;
    department?: string;
    email?: string;
    phone?: string;
  }) => ActionResult<UserAccount>;
  updateAccount: (account: UserAccount) => ActionResult<UserAccount>;
  toggleAccountActive: (accountId: string) => ActionResult<UserAccount>;
  addScheduleSlot: (
    input: Omit<ScheduleSlot, 'id' | 'createdBy' | 'createdAt'>,
  ) => ActionResult<ScheduleSlot>;
  deleteScheduleSlot: (slotId: string) => ActionResult<boolean>;
  updateEvaluationConfig: (config: EvaluationFormConfig) => ActionResult<EvaluationFormConfig>;
  resetEvaluationConfig: () => ActionResult<EvaluationFormConfig>;
  updateHeroBanners: (slides: HeroBannerSlide[]) => ActionResult<HeroBannerSlide[]>;
  resetHeroBanners: () => ActionResult<HeroBannerSlide[]>;
}

const QualityContext = createContext<QualityContextValue | null>(null);

function generateProjectCode(projects: QualityProject[], cycleNumber = 1): string {
  const existing = new Set(projects.map((p) => p.projectCode));
  const sameCycleProjects = projects.filter((p) => (p.cycleNumber ?? 1) === cycleNumber);
  let maxSeq = sameCycleProjects.length;
  for (const p of sameCycleProjects) {
    const m = p.projectCode.match(/QC-\d{4}-(?:\d)?(\d{3})(?:-C\d+)?$/i);
    if (m) {
      const seq = Number(m[1]);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  for (let seq = maxSeq + 1; seq < maxSeq + 200; seq += 1) {
    const code = `QC-2569-${cycleNumber}${String(seq).padStart(3, '0')}`;
    if (!existing.has(code)) return code;
  }
  return `QC-2569-${cycleNumber}${Date.now().toString().slice(-3)}`;
}

export function QualityProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<QualityStoreState>(() => storageRepository.loadState());
  const hydratedFromServerRef = useRef(false);
  const skipNextRemotePushRef = useRef(false);
  const lastRemoteUpdatedAtRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    storageRepository.saveState(store);
  }, [store]);

  useEffect(() => {
    let active = true;

    const syncFromServer = async () => {
      const remote = await storageRepository.fetchRemoteState();
      if (!active || !remote) return;

      if (!remote.exists || !remote.state) {
        if (!hydratedFromServerRef.current) {
          hydratedFromServerRef.current = true;
          const stamp = await storageRepository.pushRemoteState(store);
          lastRemoteUpdatedAtRef.current = stamp;
        }
        return;
      }

      hydratedFromServerRef.current = true;
      if (remote.updatedAt && remote.updatedAt === lastRemoteUpdatedAtRef.current) {
        return;
      }

      lastRemoteUpdatedAtRef.current = remote.updatedAt;
      skipNextRemotePushRef.current = !remote.migratedLegacy;
      setStore((prev) => ({
        ...remote.state!,
        currentUserId: prev.currentUserId,
      }));
    };

    void syncFromServer();

    const intervalId = window.setInterval(() => {
      void syncFromServer();
    }, 4000);

    const handleFocus = () => {
      void syncFromServer();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  useEffect(() => {
    if (!hydratedFromServerRef.current) return;
    if (skipNextRemotePushRef.current) {
      skipNextRemotePushRef.current = false;
      return;
    }
    void storageRepository.pushRemoteState(store).then((stamp) => {
      if (stamp) lastRemoteUpdatedAtRef.current = stamp;
    });
  }, [store.projects, store.accounts, store.scheduleSlots, store.notifications, store.activityLogs]);

  const currentUser =
    store.currentUserId !== null
      ? store.accounts.find((a) => a.id === store.currentUserId && a.active) ?? null
      : null;

  const MAX_ACTIVITY_LOGS = 500;

  const inferActivityCategory = (entry: HistoryEntry): ActivityCategory => {
    const text = entry.action.toLowerCase();
    if (
      entry.toStatus === 'Closed' ||
      text.includes('ยืนยัน') ||
      text.includes('ปิดโครงการ') ||
      text.includes('ประกวด') ||
      text.includes('cycle')
    ) {
      return 'confirm';
    }
    if (
      entry.actorRole === 'judge' ||
      text.includes('ตรวจ') ||
      text.includes('ประเมิน') ||
      text.includes('ส่งกลับ') ||
      text.includes('แก้ไขเพิ่มเติม')
    ) {
      return 'review';
    }
    return 'submission';
  };

  const appendActivityLog = (
    existing: ActivityLog[] | undefined,
    entry: Omit<ActivityLog, 'id' | 'createdAt'> & { createdAt?: string },
  ): ActivityLog[] => {
    const nextItem: ActivityLog = {
      ...entry,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: entry.createdAt ?? new Date().toISOString(),
    };
    return [nextItem, ...(existing ?? [])].slice(0, MAX_ACTIVITY_LOGS);
  };

  const recordActivityLog: QualityContextValue['recordActivityLog'] = (entry) => {
    setStore((prev) => {
      const actor =
        prev.currentUserId !== null
          ? prev.accounts.find((a) => a.id === prev.currentUserId) ?? null
          : null;
      return {
        ...prev,
        activityLogs: appendActivityLog(prev.activityLogs, {
          category: entry.category,
          action: entry.action,
          actorId: entry.actorId ?? actor?.id ?? 'system',
          actorName: entry.actorName ?? actor?.name ?? 'ระบบ AI',
          actorRole: entry.actorRole ?? actor?.role ?? 'user',
          projectId: entry.projectId,
          projectCode: entry.projectCode,
          projectTitle: entry.projectTitle,
          detail: entry.detail,
        }),
      };
    });
  };

  const loginAsAccount = (accountId: string): ActionResult<UserAccount> => {
    const account = store.accounts.find((a) => a.id === accountId && a.active);
    if (!account) {
      return { ok: false, error: 'ไม่พบบัญชีผู้ใช้งาน หรือบัญชีถูกระงับการใช้งาน' };
    }
    setStore((prev) => ({
      ...prev,
      currentUserId: account.id,
      activityLogs: appendActivityLog(prev.activityLogs, {
        category: 'auth',
        action: 'เข้าสู่ระบบ',
        actorId: account.id,
        actorName: account.name,
        actorRole: account.role,
        detail: account.department || undefined,
      }),
    }));
    return { ok: true, data: account };
  };

  const loginWithCredentials = (
    usernameInput: string,
    passwordInput: string,
  ): ActionResult<UserAccount> => {
    const normalized = usernameInput.trim().toLowerCase();
    if (!normalized || !passwordInput) {
      return { ok: false, error: 'กรุณากรอก Username และ Password ให้ครบถ้วน' };
    }

    const account = store.accounts.find((a) => {
      const accountUsername = (a.username ?? a.email.split('@')[0]).toLowerCase();
      return accountUsername === normalized || a.email.toLowerCase() === normalized;
    });

    if (!account) {
      return { ok: false, error: 'ไม่พบชื่อผู้ใช้งานนี้ในระบบ' };
    }

    if (!account.active) {
      return { ok: false, error: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' };
    }

    const expectedPassword = account.password ?? '1234';
    if (passwordInput !== expectedPassword) {
      return { ok: false, error: 'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' };
    }

    setStore((prev) => ({
      ...prev,
      currentUserId: account.id,
      activityLogs: appendActivityLog(prev.activityLogs, {
        category: 'auth',
        action: 'เข้าสู่ระบบ',
        actorId: account.id,
        actorName: account.name,
        actorRole: account.role,
        detail: account.department || undefined,
      }),
    }));
    return { ok: true, data: account };
  };

  const loginByRole = (role: UserRole): ActionResult<UserAccount> => {
    const account = store.accounts.find((a) => a.role === role && a.active);
    if (!account) {
      return { ok: false, error: 'ไม่พบบัญชีสำหรับบทบาทที่เลือก' };
    }
    setStore((prev) => ({
      ...prev,
      currentUserId: account.id,
      activityLogs: appendActivityLog(prev.activityLogs, {
        category: 'auth',
        action: 'เข้าสู่ระบบ',
        actorId: account.id,
        actorName: account.name,
        actorRole: account.role,
        detail: account.department || undefined,
      }),
    }));
    return { ok: true, data: account };
  };

  const logout = () => {
    setStore((prev) => {
      const actor =
        prev.currentUserId !== null
          ? prev.accounts.find((a) => a.id === prev.currentUserId) ?? null
          : null;
      return {
        ...prev,
        currentUserId: null,
        activityLogs: actor
          ? appendActivityLog(prev.activityLogs, {
              category: 'auth',
              action: 'ออกจากระบบ',
              actorId: actor.id,
              actorName: actor.name,
              actorRole: actor.role,
              detail: actor.department || undefined,
            })
          : prev.activityLogs,
      };
    });
  };

  const resetDemoData = () => {
    const fresh = storageRepository.resetDemoData(store.currentUserId);
    skipNextRemotePushRef.current = true;
    setStore(fresh);
    void storageRepository.resetRemoteState(fresh).then((stamp) => {
      if (stamp) lastRemoteUpdatedAtRef.current = stamp;
    });
  };

  const markNotificationRead = (notificationId: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: (prev.notifications ?? []).map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      notifications: (prev.notifications ?? []).map((n) => {
        const matchesUser =
          n.recipientRole === currentUser.role &&
          (!n.recipientUserId || n.recipientUserId === currentUser.id);
        return matchesUser ? { ...n, read: true } : n;
      }),
    }));
  };

  const updateProjectWithNotifications = (
    projectId: string,
    updater: (project: QualityProject) => QualityProject,
    event?: { type: NotificationEventType; suffix: string; nowIso?: string },
  ): QualityProject | null => {
    let updatedProject: QualityProject | null = null;
    setStore((prev) => {
      const prevProject = prev.projects.find((p) => p.id === projectId) ?? null;
      const nextProjects = prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        updatedProject = updater(p);
        return updatedProject;
      });
      const nextNotifications =
        updatedProject && event
          ? appendDeduplicatedNotifications(
              prev.notifications ?? [],
              event.type,
              updatedProject,
              event.suffix,
              event.nowIso,
            )
          : (prev.notifications ?? []);

      let nextActivityLogs = prev.activityLogs ?? [];
      if (
        updatedProject &&
        prevProject &&
        updatedProject.history.length > prevProject.history.length
      ) {
        const latestHistory = updatedProject.history[updatedProject.history.length - 1];
        nextActivityLogs = appendActivityLog(nextActivityLogs, {
          category: inferActivityCategory(latestHistory),
          action: latestHistory.action,
          actorId: currentUser?.id ?? updatedProject.ownerUserId,
          actorName: latestHistory.actorName,
          actorRole: latestHistory.actorRole,
          projectId: updatedProject.id,
          projectCode: updatedProject.projectCode,
          projectTitle: updatedProject.title,
          detail: latestHistory.note,
          createdAt: latestHistory.createdAt,
        });
      }

      return {
        ...prev,
        projects: nextProjects,
        notifications: nextNotifications,
        activityLogs: nextActivityLogs,
      };
    });
    return updatedProject;
  };

  // ======================================================
  // STEP 1: PLAN — Submit / Edit Plan (with AI Auto-Fill + Summary + User Confirmation)
  // ======================================================

  const saveOrSubmitAbstract = (input: AbstractFormInput): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะบทบาทผู้ส่งผลงาน (User) เท่านั้นที่สามารถส่งแผนงานได้' };
    }
    if (!input.title.trim() || !input.category.trim() || !input.department.trim()) {
      return { ok: false, error: 'กรุณากรอกชื่อผลงาน ประเภทผลงาน และหน่วยงานให้ครบถ้วน' };
    }

    const cleanedMemberDetails: TeamMemberDetail[] | undefined = input.memberDetails
      ? input.memberDetails
          .map((m) => ({
            fullName: m.fullName.trim(),
            employeeId: m.employeeId.trim(),
            position: m.position.trim(),
            department: m.department.trim(),
          }))
          .filter((m) => m.fullName.length > 0)
      : undefined;

    const resolvedMembers =
      cleanedMemberDetails !== undefined
        ? cleanedMemberDetails.map((m) => m.fullName)
        : input.members.map((m) => m.trim()).filter(Boolean);

    if (resolvedMembers.length === 0) {
      return { ok: false, error: 'กรุณาระบุรายชื่อสมาชิกอย่างน้อย 1 คน' };
    }

    const existingTarget = input.projectId
      ? store.projects.find((p) => p.id === input.projectId) ?? null
      : null;

    if (input.projectId && !existingTarget) {
      return { ok: false, error: 'ไม่พบข้อมูลโครงการที่ต้องการแก้ไข' };
    }
    if (existingTarget && existingTarget.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'เฉพาะเจ้าของโครงการเท่านั้นที่สามารถแก้ไขแผนงานได้' };
    }
    if (existingTarget && !canUserEditAbstract(existingTarget)) {
      return { ok: false, error: 'โครงการนี้ไม่อยู่ในสถานะที่สามารถแก้ไขแผนงานได้' };
    }

    const hasFileAfterSave = Boolean(
      input.abstractFile || (!input.removeAbstractFile && existingTarget?.abstractFile),
    );
    const normalizedAbstractText = (input.abstractText ?? '').trim();
    const normalizedAiSummary = (input.aiSummary ?? '').trim();

    if (input.submitMode === 'submit') {
      if (!hasFileAfterSave && !normalizedAbstractText) {
        return {
          ok: false,
          error: 'กรุณาแนบไฟล์แผนงาน (.pdf หรือ .docx/.doc) ก่อนยืนยันการส่งแผนงาน',
        };
      }
      if (input.aiConfirmed === false) {
        return {
          ok: false,
          error: 'กรุณาตรวจสอบและยืนยันความถูกต้องของข้อมูลที่ AI ดึงมาก่อนส่งแผนงาน',
        };
      }
    }

    const now = new Date().toISOString();
    const nextStatus: WorkflowStatus =
      input.submitMode === 'submit' ? 'Pending Admin Abstract' : 'Draft';

    const targetProjectId = existingTarget?.id ?? `proj-${Date.now()}`;
    let newAbstractFileMeta: UploadedFileMeta | null = null;
    if (input.abstractFile) {
      const resolvedFileType =
        input.abstractFile.fileType ??
        detectAbstractFileType(input.abstractFile.fileName) ??
        'PDF';
      const cycleNum = existingTarget?.cycleNumber ?? 1;
      const nextVersion = existingTarget ? getNextStepVersionNumber(existingTarget, 1) : 1;
      const versionLabel = formatVersionLabel(1, nextVersion, cycleNum);
      const fileId = `file-plan-v${cycleNum}.${nextVersion}-${Date.now()}`;
      newAbstractFileMeta = {
        id: fileId,
        projectId: targetProjectId,
        fileName: input.abstractFile.fileName,
        fileType: resolvedFileType,
        fileSizeBytes: input.abstractFile.fileSizeBytes,
        storagePath: `/api/files/${encodeURIComponent(fileId)}`,
        uploadedAt: now,
        uploadedBy: currentUser.name,
        mockUrl: `https://quality-center.hospital.local/files/${encodeURIComponent(input.abstractFile.fileName)}`,
        step: 1,
        version: nextVersion,
        versionLabel,
        reviewStatus: 'pending',
      };
      if (input.abstractFile.blob) {
        void saveUploadedFileBlob(newAbstractFileMeta.id, input.abstractFile.blob);
      }
    }

    if (existingTarget) {
      const resolvedAbstractFile = input.removeAbstractFile
        ? null
        : (newAbstractFileMeta ?? existingTarget.abstractFile ?? null);

      const fallbackSummary =
        normalizedAiSummary ||
        existingTarget.aiSummary ||
        `โครงการพัฒนาคุณภาพ "${input.title.trim()}" ประเภท ${input.category.trim()} โดย${input.department.trim()}`;

      const submitRound = existingTarget.history.length + 1;
      const updated = updateProjectWithNotifications(
        existingTarget.id,
        (p) => ({
          ...p,
          title: input.title.trim(),
          category: input.category.trim(),
          department: input.department.trim(),
          projectLeader:
            input.projectLeader !== undefined ? input.projectLeader.trim() : p.projectLeader,
          members: resolvedMembers,
          memberDetails: cleanedMemberDetails ?? p.memberDetails,
          contactPhone: input.contactPhone.trim(),
          objectives:
            input.objectives !== undefined ? input.objectives.trim() : p.objectives,
          expectedOutcomes:
            input.expectedOutcomes !== undefined
              ? input.expectedOutcomes.trim()
              : p.expectedOutcomes,
          abstractText:
            input.abstractText !== undefined ? normalizedAbstractText : p.abstractText,
          aiSummary: fallbackSummary,
          aiDataConfirmedAt:
            input.submitMode === 'submit' ? now : p.aiDataConfirmedAt,
          abstractFile: resolvedAbstractFile,
          fileHistory: newAbstractFileMeta
            ? [...p.fileHistory, newAbstractFileMeta]
            : p.fileHistory,
          status: nextStatus,
          currentStep: 1,
          updatedAt: now,
          history: [
            ...p.history,
            {
              id: `his-${Date.now()}`,
              action:
                input.submitMode === 'submit'
                  ? `แก้ไขและยืนยันส่งแผนงานเข้าสู่กระบวนการตรวจสอบ${newAbstractFileMeta?.versionLabel ? ` (${newAbstractFileMeta.versionLabel})` : ''}`
                  : 'บันทึกแบบร่างแผนงาน',
              fromStatus: p.status,
              toStatus: nextStatus,
              actorName: currentUser.name,
              actorRole: 'user',
              note: newAbstractFileMeta
                ? `แนบไฟล์ ${newAbstractFileMeta.fileName} (${newAbstractFileMeta.versionLabel})`
                : undefined,
              createdAt: now,
            },
          ],
        }),
        input.submitMode === 'submit'
          ? { type: 'plan_submitted', suffix: `resubmit-${submitRound}`, nowIso: now }
          : undefined,
      );

      return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกการแก้ไขไม่สำเร็จ' };
    }

    const fallbackSummary =
      normalizedAiSummary ||
      `โครงการพัฒนาคุณภาพ "${input.title.trim()}" ประเภท ${input.category.trim()} โดย${input.department.trim()} (สมาชิก ${resolvedMembers.length} คน)`;

    const newProject: QualityProject = {
      id: targetProjectId,
      projectCode: generateProjectCode(store.projects),
      title: input.title.trim(),
      category: input.category.trim(),
      department: input.department.trim(),
      projectLeader: (input.projectLeader ?? '').trim() || undefined,
      members: resolvedMembers,
      memberDetails: cleanedMemberDetails,
      contactPhone: input.contactPhone.trim(),
      objectives: (input.objectives ?? '').trim() || undefined,
      expectedOutcomes: (input.expectedOutcomes ?? '').trim() || undefined,
      ownerUserId: currentUser.id,
      ownerName: currentUser.name,
      cycleNumber: 1,
      aiDataConfirmedAt: input.submitMode === 'submit' ? now : undefined,
      abstractText: normalizedAbstractText,
      aiSummary: fallbackSummary,
      abstractFile: newAbstractFileMeta,
      finalAbstractText: '',
      usedOriginalAbstract: null,
      status: nextStatus,
      currentStep: 1,
      fullSubmissionFile: null,
      finalSubmissionFile: null,
      fileHistory: newAbstractFileMeta ? [newAbstractFileMeta] : [],
      planAppointment: null,
      finalAppointment: null,
      comments: [],
      history: [
        {
          id: `his-${Date.now()}`,
          action:
            input.submitMode === 'submit'
              ? `ยืนยันข้อมูล AI และส่งแผนงานเข้าสู่ระบบ (${newAbstractFileMeta?.versionLabel ?? 'Plan v1'})`
              : 'สร้างแบบร่างโครงการ (Draft)',
          fromStatus: null,
          toStatus: nextStatus,
          actorName: currentUser.name,
          actorRole: 'user',
          note: newAbstractFileMeta
            ? `แนบไฟล์ ${newAbstractFileMeta.fileName} (${newAbstractFileMeta.versionLabel})`
            : undefined,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setStore((prev) => {
      const nextNotifications =
        input.submitMode === 'submit'
          ? appendDeduplicatedNotifications(
              prev.notifications ?? [],
              'plan_submitted',
              newProject,
              'v1',
              now,
            )
          : (prev.notifications ?? []);
      const initialHistory = newProject.history[newProject.history.length - 1];
      return {
        ...prev,
        projects: [newProject, ...prev.projects],
        notifications: nextNotifications,
        activityLogs: initialHistory
          ? appendActivityLog(prev.activityLogs, {
              category: inferActivityCategory(initialHistory),
              action: initialHistory.action,
              actorId: currentUser.id,
              actorName: initialHistory.actorName,
              actorRole: initialHistory.actorRole,
              projectId: newProject.id,
              projectCode: newProject.projectCode,
              projectTitle: newProject.title,
              detail: initialHistory.note,
              createdAt: initialHistory.createdAt,
            })
          : prev.activityLogs,
      };
    });
    return { ok: true, data: newProject };
  };

  /**
   * Step 1 Admin Review:
   * - Admin reviews AI summary + plan file
   * - Admin MUST select an active Judge before forwarding ('Pending Judge Abstract')
   * - Or return to User for revision ('Abstract Revision Required')
   */
  const adminReviewAbstract = (
    projectId: string,
    decision: 'forwarded' | 'revision_required',
    comment: string,
    assignedJudgeId?: string | string[],
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถตรวจแผนงานและมอบหมาย Working Team ได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canAdminReviewAbstract(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในขั้นตอนรอ Admin ตรวจแผนงาน' };
    }
    const trimmed = comment.trim();
    if (decision === 'revision_required' && !trimmed) {
      return { ok: false, error: 'กรุณาระบุข้อเสนอแนะก่อนส่งกลับให้ผู้ส่งผลงานแก้ไข' };
    }

    let selectedTeam: UserAccount[] = [];
    if (decision === 'forwarded') {
      const rawIds = Array.isArray(assignedJudgeId)
        ? assignedJudgeId
        : assignedJudgeId
          ? [assignedJudgeId]
          : target.assignedWorkingTeamIds?.length
            ? target.assignedWorkingTeamIds
            : target.assignedJudgeId
              ? [target.assignedJudgeId]
              : [];
      const uniqueIds = Array.from(new Set(rawIds.map((id) => id.trim()).filter(Boolean)));
      selectedTeam = uniqueIds
        .map((id) => store.accounts.find((a) => a.id === id && a.role === 'judge' && a.active))
        .filter((a): a is UserAccount => Boolean(a));

      if (selectedTeam.length < 3) {
        return {
          ok: false,
          error: `กรุณาเลือกสมาชิก Working Team อย่างน้อย 3 คนก่อนมอบหมาย (เลือกแล้ว ${selectedTeam.length}/3 คน)`,
        };
      }
    }

    const primaryJudge = selectedTeam[0];
    const teamIds = selectedTeam.map((m) => m.id);
    const teamNames = selectedTeam.map((m) => m.name);

    const now = new Date().toISOString();
    const nextStatus: WorkflowStatus =
      decision === 'forwarded' ? 'Pending Judge Abstract' : 'Abstract Revision Required';
    const currentPlanVer = getLatestStepVersionLabel(target, 1) ?? 'Plan v1';
    const eventSuffix = `${currentPlanVer}-${target.history.length + 1}`;

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        assignedJudgeId: decision === 'forwarded' ? primaryJudge!.id : p.assignedJudgeId,
        assignedJudgeName:
          decision === 'forwarded' ? teamNames.join(', ') : p.assignedJudgeName,
        assignedWorkingTeamIds:
          decision === 'forwarded' ? teamIds : p.assignedWorkingTeamIds,
        assignedWorkingTeamNames:
          decision === 'forwarded' ? teamNames : p.assignedWorkingTeamNames,
        status: nextStatus,
        currentStep: 1,
        updatedAt: now,
        comments: trimmed
          ? [
              ...p.comments,
              {
                id: `cmt-${Date.now()}`,
                authorId: currentUser.id,
                authorName: currentUser.name,
                authorRole: 'admin',
                step: 1,
                decision,
                comment: trimmed,
                fileVersion: currentPlanVer,
                createdAt: now,
              },
            ]
          : p.comments,
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action:
              decision === 'forwarded'
                ? `Admin ตรวจสอบความครบถ้วนและมอบหมาย Working Team (${teamNames.length} คน: ${teamNames.join(', ')}) พิจารณาแผนงาน`
                : 'Admin ส่งแผนงานกลับให้ User แก้ไข',
            fromStatus: p.status,
            toStatus: nextStatus,
            actorName: currentUser.name,
            actorRole: 'admin',
            note:
              decision === 'forwarded'
                ? `มอบหมาย Working Team (${teamNames.length} คน): ${teamNames.join(', ')}${trimmed ? ` · ${trimmed}` : ''}`
                : trimmed || undefined,
            createdAt: now,
          },
        ],
      }),
      {
        type: decision === 'forwarded' ? 'judge_assigned' : 'plan_returned_by_admin',
        suffix: eventSuffix,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'อัปเดตสถานะไม่สำเร็จ' };
  };

  /**
   * Step 1 Judge Review:
   * - Assigned Judge reviews AI summary + actual PDF plan file
   * - Approved -> Automatically advances directly into DO ('In Progress', Step 2) with NO plan presentation scheduling!
   * - Not Approved -> Returns to User ('Abstract Revision Required', Step 1)
   */
  const judgeReviewAbstract = (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    attachmentFile?: SubmissionFileInput | SubmissionFileInput[],
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'judge') {
      return { ok: false, error: 'เฉพาะกรรมการ (Judge) เท่านั้นที่สามารถพิจารณาแผนงานได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canJudgeReviewAbstract(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในคิวรอพิจารณาแผนงาน' };
    }
    if (!isProjectAssignedToJudge(target, currentUser.id)) {
      return { ok: false, error: 'เฉพาะกรรมการที่ได้รับมอบหมายโครงการนี้เท่านั้นที่สามารถพิจารณาได้' };
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      return { ok: false, error: 'กรุณาระบุข้อเสนอแนะหรือเหตุผลประกอบการพิจารณา' };
    }

    const progress = getStep1PlanApprovalProgress(target);
    if (progress.reviewedJudgeIds.includes(currentUser.id)) {
      return {
        ok: false,
        error: 'คุณได้บันทึกผลการพิจารณาแผนงานเวอร์ชันนี้แล้ว (รอสมาชิก Working Team ท่านอื่น)',
      };
    }

    const now = new Date().toISOString();
    const currentPlanVer = progress.currentPlanVer;
    const willAllReview =
      progress.teamIds.length === 0 ||
      progress.teamIds.every(
        (id) => id === currentUser.id || progress.reviewedJudgeIds.includes(id),
      );
    const willAnyRevision =
      decision === 'revision_required' || progress.revisionJudgeIds.length > 0;
    const willAllApprove = willAllReview && !willAnyRevision;
    const willReturnRevision = willAllReview && willAnyRevision;
    const nextReviewedCount = Math.min(progress.requiredCount, progress.reviewedCount + 1);

    const nextStatus: WorkflowStatus = willAllApprove
      ? 'In Progress'
      : willReturnRevision
        ? 'Abstract Revision Required'
        : 'Pending Judge Abstract';
    const nextStep: PdcaStep = willAllApprove ? 2 : 1;
    const reviewStatus = willAllApprove
      ? ('approved' as const)
      : willReturnRevision
        ? ('revision_requested' as const)
        : ('pending' as const);
    const eventSuffix = `${currentPlanVer}-${target.history.length + 1}`;
    const attachmentInputs = Array.isArray(attachmentFile)
      ? attachmentFile
      : attachmentFile
        ? [attachmentFile]
        : [];
    const attachmentMetas: UploadedFileMeta[] = attachmentInputs.map((file, idx) => {
      const meta: UploadedFileMeta = {
        id: `file-cmt-${Date.now()}-${idx}`,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSizeBytes: file.fileSizeBytes,
        uploadedAt: now,
        uploadedBy: currentUser.name,
        mockUrl: `https://quality-center.hospital.local/files/${encodeURIComponent(file.fileName)}`,
        step: 1,
      };
      if (file.blob) {
        void import('../services/pdfDocumentService').then(({ saveUploadedFileBlob }) =>
          saveUploadedFileBlob(meta.id, file.blob!),
        );
      }
      return meta;
    });
    const attachmentMeta = attachmentMetas[0];

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        status: nextStatus,
        currentStep: nextStep,
        abstractFile: p.abstractFile ? { ...p.abstractFile, reviewStatus } : null,
        fileHistory: p.fileHistory.map((f) =>
          f.step === 1 && f.versionLabel === currentPlanVer ? { ...f, reviewStatus } : f,
        ),
        updatedAt: now,
        comments: [
          ...p.comments,
          {
            id: `cmt-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorRole: 'judge',
            step: 1,
            decision,
            comment: trimmed,
            fileVersion: currentPlanVer,
            attachmentFile: attachmentMeta,
            attachmentFiles: attachmentMetas.length > 0 ? attachmentMetas : undefined,
            createdAt: now,
          },
        ],
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action: willAllApprove
              ? 'Working Team อนุมัติแผนงานครบทุกคน · เปลี่ยนสถานะเข้าสู่ขั้นตอน DO อัตโนมัติ'
              : willReturnRevision
                ? 'Working Team สรุปผลให้แก้ไขแผนงาน · ส่งกลับให้ User แก้ไขและส่งใหม่'
                : `${currentUser.name} บันทึกผลพิจารณาแผนงาน (${nextReviewedCount}/${progress.requiredCount} คน) · รอสมาชิก Working Team ท่านอื่น`,
            fromStatus: p.status,
            toStatus: nextStatus,
            actorName: currentUser.name,
            actorRole: 'judge',
            note: trimmed,
            createdAt: now,
          },
        ],
      }),
      willAllApprove || willReturnRevision
        ? {
            type: willAllApprove ? 'plan_approved' : 'plan_rejected',
            suffix: eventSuffix,
            nowIso: now,
          }
        : undefined,
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกผลพิจารณาไม่สำเร็จ' };
  };

  /** Deprecated in new Workflow: PLAN no longer schedules presentations */
  const adminAssignPlanAppointment = (): ActionResult<QualityProject> => ({
    ok: false,
    error: 'ตาม Workflow ใหม่ ขั้นตอน PLAN ไม่มีการจัดคิวนำเสนอ (เมื่อ Judge อนุมัติจะเข้าสู่ DO อัตโนมัติ)',
  });

  const startStep2Implementation = (): ActionResult<QualityProject> => ({
    ok: false,
    error: 'เมื่อ Judge อนุมัติแผนงาน ระบบเปลี่ยนเข้าสู่ขั้นตอน DO โดยอัตโนมัติแล้ว',
  });

  // ======================================================
  // STEP 2: DO -> STEP 3: STUDY (Direct to Judge! Versioned Work v1, v2, v3)
  // ======================================================

  const submitFullDocument = (
    projectId: string,
    fileOrFiles: SubmissionFileInput | SubmissionFileInput[],
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะผู้ส่งผลงาน (User) เท่านั้นที่สามารถอัปโหลดผลงานฉบับเต็มได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canUserSubmitFull(target)) {
      return {
        ok: false,
        error: 'ไม่สามารถส่งผลงานฉบับเต็มได้จนกว่าแผนงานจะผ่านและเข้าสู่ขั้นตอน DO',
      };
    }
    if (target.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'เฉพาะเจ้าของโครงการเท่านั้นที่สามารถส่งผลงานฉบับเต็มได้' };
    }

    const files = (Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles]).slice(0, 3);
    if (files.length === 0) {
      return { ok: false, error: 'กรุณาแนบไฟล์ผลงาน (PDF หรือ PPT) อย่างน้อย 1 ไฟล์' };
    }

    for (const file of files) {
      if (!detectAllowedPresentationFileType(file.fileName)) {
        return { ok: false, error: `ไฟล์ "${file.fileName}" ไม่ใช่ประเภทที่รองรับ (.pdf, .ppt, .pptx)` };
      }
      if (!Number.isFinite(file.fileSizeBytes) || file.fileSizeBytes <= 0) {
        return { ok: false, error: `ไฟล์ "${file.fileName}" ว่างเปล่าหรือเสียหาย` };
      }
    }

    const now = new Date().toISOString();
    const baseTs = Date.now();
    const cycleNum = target.cycleNumber ?? 1;
    const nextVersion = getNextStepVersionNumber(target, 2);
    const versionLabel = formatVersionLabel(2, nextVersion, cycleNum);

    const uploadedMetas: UploadedFileMeta[] = files.map((file, idx) => {
      const fileId = `file-work-v${nextVersion}-${baseTs}-${idx}`;
      const meta: UploadedFileMeta = {
        id: fileId,
        projectId,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSizeBytes: file.fileSizeBytes,
        storagePath: `/api/files/${encodeURIComponent(fileId)}`,
        uploadedAt: now,
        uploadedBy: currentUser.name,
        mockUrl: `https://quality-center.hospital.local/files/${encodeURIComponent(file.fileName)}`,
        step: 2,
        version: nextVersion,
        versionLabel,
        reviewStatus: 'pending',
      };
      if (file.blob) {
        void saveUploadedFileBlob(meta.id, file.blob);
      }
      return meta;
    });

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        status: 'Pending Judge Detailed Review',
        currentStep: 3,
        fullSubmissionFile: uploadedMetas[0],
        fullSubmissionFiles: uploadedMetas,
        fileHistory: [...p.fileHistory, ...uploadedMetas],
        updatedAt: now,
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action:
              nextVersion > 1
                ? `อัปโหลดผลงานฉบับแก้ไข (${versionLabel}) ส่งกลับให้ Judge ตรวจในขั้น STUDY`
                : `อัปโหลดผลงานฉบับเต็ม (${versionLabel}) ส่งตรงให้ Judge พิจารณาในขั้น STUDY`,
            fromStatus: p.status,
            toStatus: 'Pending Judge Detailed Review',
            actorName: currentUser.name,
            actorRole: 'user',
            note: uploadedMetas
              .map((m) => `${m.fileName} (${m.fileType} · ${versionLabel})`)
              .join(', '),
            createdAt: now,
          },
        ],
      }),
      {
        type: nextVersion > 1 ? 'work_resubmitted' : 'work_submitted',
        suffix: versionLabel,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'ส่งผลงานฉบับเต็มไม่สำเร็จ' };
  };

  // ======================================================
  // STEP 3: STUDY — Judge Reviews Work v{n} with Page/Slide References
  // ======================================================

  const judgeStartDetailedReview = (projectId: string): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'judge') {
      return { ok: false, error: 'เฉพาะกรรมการ (Judge) เท่านั้นที่สามารถรับเรื่องตรวจผลงานได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canJudgeStartReviewFull(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในสถานะรอ Judge ตรวจสอบ' };
    }
    if (!isProjectAssignedToJudge(target, currentUser.id)) {
      return { ok: false, error: 'เฉพาะกรรมการที่ได้รับมอบหมายโครงการนี้เท่านั้นที่สามารถตรวจสอบได้' };
    }
    const now = new Date().toISOString();
    const updated = updateProjectWithNotifications(projectId, (p) => ({
      ...p,
      status: 'Judge Reviewing',
      currentStep: 3,
      updatedAt: now,
      history: [
        ...p.history,
        {
          id: `his-${Date.now()}`,
          action: `Judge เริ่มตรวจสอบผลงานฉบับเต็ม (${getLatestStepVersionLabel(p, 2) ?? 'Result v1'})`,
          fromStatus: p.status,
          toStatus: 'Judge Reviewing',
          actorName: currentUser.name,
          actorRole: 'judge',
          createdAt: now,
        },
      ],
    }));

    return updated ? { ok: true, data: updated } : { ok: false, error: 'อัปเดตสถานะไม่สำเร็จ' };
  };

  const judgeReviewDetailed = (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    pageReferences: PageSlideReference[] = [],
    attachmentFile?: SubmissionFileInput | SubmissionFileInput[],
    evaluation?: { scores: DimensionScoreMap; programLevel: ProgramLevel },
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'judge') {
      return { ok: false, error: 'เฉพาะกรรมการ (Judge) เท่านั้นที่สามารถตรวจผลงานในขั้น STUDY ได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canJudgeReviewFull(target)) {
      return { ok: false, error: 'โครงการยังไม่อยู่ในคิวรอ Judge ตรวจสอบผลงานฉบับเต็ม' };
    }
    if (!isProjectAssignedToJudge(target, currentUser.id)) {
      return { ok: false, error: 'เฉพาะกรรมการที่ได้รับมอบหมายโครงการนี้เท่านั้นที่สามารถบันทึกผลได้' };
    }

    const cleanedRefs = pageReferences
      .map((r) => ({
        ...r,
        number: r.number.trim(),
        note: r.note.trim(),
      }))
      .filter((r) => r.number.length > 0 && r.note.length > 0);

    const trimmed = comment.trim();
    if (!trimmed && cleanedRefs.length === 0) {
      return { ok: false, error: 'กรุณากรอกข้อเสนอแนะ หรือระบุรายการแก้ไขตามเลขหน้า/สไลด์' };
    }
    if (decision === 'revision_required' && cleanedRefs.length === 0) {
      return {
        ok: false,
        error: 'กรณีส่งกลับให้ปรับปรุง กรุณาระบุเลขหน้า PDF หรือหมายเลขสไลด์ PPT อย่างน้อย 1 รายการ',
      };
    }
    if (decision === 'approved' && !evaluation) {
      return {
        ok: false,
        error: 'กรุณากรอกคะแนนประเมิน 5 ด้านและเลือกระดับโครงการก่อนบันทึกผลการพิจารณา',
      };
    }

    const progress = getStep3StudyApprovalProgress(target);
    if (progress.reviewedJudgeIds.includes(currentUser.id)) {
      return {
        ok: false,
        error: 'คุณได้บันทึกผลการพิจารณาผลงานเวอร์ชันนี้แล้ว (รอสมาชิก Working Team ท่านอื่น)',
      };
    }

    const now = new Date().toISOString();
    const currentWorkVersion = progress.currentVer;
    const willAllReview =
      progress.teamIds.length === 0 ||
      progress.teamIds.every(
        (id) => id === currentUser.id || progress.reviewedJudgeIds.includes(id),
      );
    const willAnyRevision =
      decision === 'revision_required' || progress.revisionJudgeIds.length > 0;
    const willAllApprove = willAllReview && !willAnyRevision;
    const willReturnRevision = willAllReview && willAnyRevision;
    const nextReviewedCount = Math.min(progress.requiredCount, progress.reviewedCount + 1);

    // Working Team pass -> goes directly to Admin verification & closure (no User step)
    const nextStatus: WorkflowStatus = willAllApprove
      ? 'Pending Admin Final Review'
      : willReturnRevision
        ? 'Detailed Revision Required'
        : 'Judge Reviewing';
    const nextStep: PdcaStep = willAllApprove ? 4 : willReturnRevision ? 2 : 3;
    const reviewStatus = willAllApprove
      ? ('approved' as const)
      : willReturnRevision
        ? ('revision_requested' as const)
        : ('pending' as const);

    const finalCommentText =
      trimmed ||
      cleanedRefs
        .map(
          (r) =>
            `${r.targetType === 'page' ? 'PDF หน้า' : 'PPT สไลด์'} ${r.number}: ${r.note}`,
        )
        .join(' | ');

    let newEvaluation: WorkingTeamEvaluation | undefined;
    if (decision === 'approved' && evaluation) {
      const scoreValues = Object.values(evaluation.scores ?? {});
      const totalScore = scoreValues.reduce((sum, entry) => sum + (entry?.score ?? 0), 0);
      const maxTotalScore = getEvaluationConfigMaxTotal(store.evaluationConfig);
      newEvaluation = {
        id: `eval-${Date.now()}-${currentUser.id}`,
        judgeId: currentUser.id,
        judgeName: currentUser.name,
        fileVersion: currentWorkVersion,
        scores: evaluation.scores,
        totalScore,
        maxTotalScore,
        programLevel: evaluation.programLevel,
        comment: finalCommentText,
        submittedAt: now,
      };
    }

    const attachmentInputs = Array.isArray(attachmentFile)
      ? attachmentFile
      : attachmentFile
        ? [attachmentFile]
        : [];
    const attachmentMetas: UploadedFileMeta[] = attachmentInputs.map((file, idx) => {
      const meta: UploadedFileMeta = {
        id: `file-cmt-${Date.now()}-${idx}`,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSizeBytes: file.fileSizeBytes,
        uploadedAt: now,
        uploadedBy: currentUser.name,
        mockUrl: `https://quality-center.hospital.local/files/${encodeURIComponent(file.fileName)}`,
        step: 2,
      };
      if (file.blob) {
        void import('../services/pdfDocumentService').then(({ saveUploadedFileBlob }) =>
          saveUploadedFileBlob(meta.id, file.blob!),
        );
      }
      return meta;
    });
    const attachmentMeta = attachmentMetas[0];

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => {
        const nextEvaluations = newEvaluation
          ? [
              ...(p.evaluations ?? []).filter(
                (ev) => !(ev.judgeId === currentUser.id && ev.fileVersion === currentWorkVersion),
              ),
              newEvaluation,
            ]
          : p.evaluations;

        return {
          ...p,
          status: nextStatus,
          currentStep: nextStep,
          approvedWorkVersion: willAllApprove ? currentWorkVersion : p.approvedWorkVersion,
          finalFileStatus: undefined,
          evaluations: nextEvaluations,
          fullSubmissionFile: p.fullSubmissionFile
            ? {
                ...p.fullSubmissionFile,
                reviewStatus,
                isApprovedStudyFile: willAllApprove,
              }
            : null,
          fullSubmissionFiles: p.fullSubmissionFiles?.map((f) => ({
            ...f,
            reviewStatus,
            isApprovedStudyFile: willAllApprove,
          })),
          fileHistory: p.fileHistory.map((f) =>
            f.step === 2 &&
            (f.versionLabel === currentWorkVersion ||
              f.versionLabel?.replace(/^Work\s+v/i, 'Result v') === currentWorkVersion)
              ? {
                  ...f,
                  reviewStatus,
                  isApprovedStudyFile: willAllApprove,
                }
              : f,
          ),
          updatedAt: now,
          comments: [
            ...p.comments,
            {
              id: `cmt-${Date.now()}`,
              authorId: currentUser.id,
              authorName: currentUser.name,
              authorRole: 'judge',
              step: 3,
              decision,
              comment: finalCommentText,
              fileVersion: currentWorkVersion,
              pageReferences: cleanedRefs.length > 0 ? cleanedRefs : undefined,
              attachmentFile: attachmentMeta,
              attachmentFiles: attachmentMetas.length > 0 ? attachmentMetas : undefined,
              createdAt: now,
            },
          ],
          history: [
            ...p.history,
            {
              id: `his-${Date.now()}`,
              action: willAllApprove
                ? `Working Team ประเมินผลงาน (${currentWorkVersion}) ครบทุกคน · ส่งตรงให้ Admin ปิดโครงการ`
                : willReturnRevision
                  ? `Working Team สรุปผลส่งกลับปรับปรุง (${currentWorkVersion}) กลับขั้นตอน DO`
                  : `${currentUser.name} บันทึกผลประเมินผลงาน (${currentWorkVersion}) (${nextReviewedCount}/${progress.requiredCount} คน) · รอสมาชิก Working Team ท่านอื่น`,
              fromStatus: p.status,
              toStatus: nextStatus,
              actorName: currentUser.name,
              actorRole: 'judge',
              note: finalCommentText,
              createdAt: now,
            },
          ],
        };
      },
      willAllApprove || willReturnRevision
        ? {
            type: willAllApprove ? 'work_approved' : 'work_revision_requested',
            suffix: `${currentWorkVersion}-${target.history.length + 1}`,
            nowIso: now,
          }
        : undefined,
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกผลการพิจารณาไม่สำเร็จ' };
  };

  // ======================================================
  // STEP 4: CLOSED — Confirm Approved File OR Upload New Version -> (Substantive Judge Check) -> Admin Check -> Schedule (.ics) -> Confirm Presentation -> Closed
  // ======================================================

  /**
   * Option 1 in CLOSED: "ยืนยันไฟล์เดิม"
   * Uses the latest Judge-approved Work version from STUDY directly without re-uploading.
   */
  const confirmApprovedFinalFile = (projectId: string): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะผู้ส่งผลงาน (User) เท่านั้นที่สามารถยืนยันไฟล์ฉบับสุดท้ายได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canUserSubmitFinal(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในขั้นตอนยืนยันไฟล์ฉบับสุดท้าย (CLOSED)' };
    }
    if (target.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'เฉพาะเจ้าของโครงการเท่านั้นที่สามารถยืนยันไฟล์ฉบับสุดท้ายได้' };
    }

    const approvedGroup = getApprovedWorkGroup(target);
    if (!approvedGroup || approvedGroup.files.length === 0) {
      return { ok: false, error: 'ไม่พบไฟล์ผลงานจากขั้น STUDY ที่ได้รับอนุมัติ' };
    }

    const now = new Date().toISOString();
    const confirmedFiles: UploadedFileMeta[] = approvedGroup.files.map((f) => ({
      ...f,
      reviewStatus: 'final_confirmed',
      isApprovedStudyFile: true,
      isFinalDeliverable: true,
    }));
    const summaryFallback =
      target.finalAbstractText || target.aiSummary || target.abstractText || '';
    const eventSuffix = `confirm-${approvedGroup.versionLabel}-${target.history.length + 1}`;

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        usedOriginalAbstract: true,
        finalAbstractText: summaryFallback,
        finalFileStatus: 'Confirmed Original',
        finalConfirmedAt: now,
        finalChangeNote: undefined,
        finalSubmissionFile: confirmedFiles[0],
        finalSubmissionFiles: confirmedFiles,
        status: 'Pending Admin Final Review',
        currentStep: 4,
        updatedAt: now,
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action: `User กดยืนยันไฟล์เดิม (${approvedGroup.versionLabel}) เป็นผลงานฉบับสุดท้าย ส่งให้ Admin ตรวจเอกสาร`,
            fromStatus: p.status,
            toStatus: 'Pending Admin Final Review',
            actorName: currentUser.name,
            actorRole: 'user',
            note: confirmedFiles.map((f) => f.fileName).join(', '),
            createdAt: now,
          },
        ],
      }),
      {
        type: 'final_confirmed_original',
        suffix: eventSuffix,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'ยืนยันไฟล์ฉบับสุดท้ายไม่สำเร็จ' };
  };

  /**
   * Option 2 in CLOSED: "แก้ไขไฟล์"
   * Uploads a new version (Final v1, v2...) without overwriting the Judge-approved STUDY files.
   * - If substantive change (`isSubstantiveChange === true`), routes to Judge ('Pending Judge Final Change Review') first.
   * - Otherwise routes directly to Admin ('Pending Admin Final Review') within CLOSED.
   */
  const uploadReplacedFinalFile = (
    projectId: string,
    payload: {
      files: SubmissionFileInput[];
      isSubstantiveChange?: boolean;
      changeNote?: string;
    },
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะผู้ส่งผลงาน (User) เท่านั้นที่สามารถอัปโหลดไฟล์ฉบับสุดท้ายได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canUserSubmitFinal(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในขั้นตอนแก้ไขไฟล์ฉบับสุดท้าย (CLOSED)' };
    }
    if (target.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'เฉพาะเจ้าของโครงการเท่านั้นที่สามารถอัปโหลดไฟล์ฉบับสุดท้ายได้' };
    }

    const files = (payload.files ?? []).slice(0, 3);
    if (files.length === 0) {
      return { ok: false, error: 'กรุณาแนบไฟล์ฉบับใหม่ (.pdf หรือ .ppt/.pptx) อย่างน้อย 1 ไฟล์' };
    }
    for (const file of files) {
      if (!detectAllowedPresentationFileType(file.fileName)) {
        return { ok: false, error: `ไฟล์ "${file.fileName}" ไม่ใช่ประเภทที่รองรับ (.pdf, .ppt, .pptx)` };
      }
      if (!Number.isFinite(file.fileSizeBytes) || file.fileSizeBytes <= 0) {
        return { ok: false, error: `ไฟล์ "${file.fileName}" ว่างเปล่าหรือเสียหาย` };
      }
    }

    const substantive = Boolean(payload.isSubstantiveChange);
    const trimmedNote = (payload.changeNote ?? '').trim();
    if (substantive && !trimmedNote) {
      return {
        ok: false,
        error: 'กรณีเปลี่ยนแปลงสาระสำคัญของโครงการ กรุณาระบุรายละเอียดสิ่งที่เปลี่ยนแปลงเพื่อให้ Judge พิจารณา',
      };
    }

    const now = new Date().toISOString();
    const baseTs = Date.now();
    const nextVersion = getNextStepVersionNumber(target, 4);
    const versionLabel = formatVersionLabel(4, nextVersion);

    const uploadedMetas: UploadedFileMeta[] = files.map((file, idx) => {
      const fileId = `file-final-v${nextVersion}-${baseTs}-${idx}`;
      const meta: UploadedFileMeta = {
        id: fileId,
        projectId,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSizeBytes: file.fileSizeBytes,
        storagePath: `/api/files/${encodeURIComponent(fileId)}`,
        uploadedAt: now,
        uploadedBy: currentUser.name,
        mockUrl: `https://quality-center.hospital.local/files/${encodeURIComponent(file.fileName)}`,
        step: 4,
        version: nextVersion,
        versionLabel,
        reviewStatus: substantive ? 'pending' : 'final_replaced',
        isFinalDeliverable: !substantive,
      };
      if (file.blob) {
        void saveUploadedFileBlob(meta.id, file.blob);
      }
      return meta;
    });

    const nextStatus: WorkflowStatus = substantive
      ? 'Pending Judge Final Change Review'
      : 'Pending Admin Final Review';
    const summaryFallback =
      target.finalAbstractText || target.aiSummary || target.abstractText || '';

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        usedOriginalAbstract: true,
        finalAbstractText: summaryFallback,
        finalFileStatus: 'Replaced',
        finalConfirmedAt: now,
        finalChangeNote: trimmedNote || p.finalChangeNote,
        finalSubmissionFile: uploadedMetas[0],
        finalSubmissionFiles: uploadedMetas,
        fileHistory: [...p.fileHistory, ...uploadedMetas],
        status: nextStatus,
        currentStep: 4,
        updatedAt: now,
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action: substantive
              ? `User อัปโหลดไฟล์ใหม่ (${versionLabel}) ที่มีการเปลี่ยนสาระสำคัญ · ส่งให้ Judge พิจารณาก่อน`
              : `User อัปโหลดไฟล์ฉบับสุดท้ายใหม่ (${versionLabel}) ส่งให้ Admin ตรวจเอกสาร`,
            fromStatus: p.status,
            toStatus: nextStatus,
            actorName: currentUser.name,
            actorRole: 'user',
            note: [
              uploadedMetas.map((m) => `${m.fileName} (${versionLabel})`).join(', '),
              trimmedNote ? `หมายเหตุ: ${trimmedNote}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
            createdAt: now,
          },
        ],
      }),
      {
        type: substantive ? 'final_change_review_requested' : 'final_uploaded_new',
        suffix: versionLabel,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'อัปโหลดไฟล์ฉบับสุดท้ายไม่สำเร็จ' };
  };

  /**
   * Judge gate in CLOSED when User replaced the final file with substantive project changes.
   */
  const judgeReviewFinalChange = (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'judge') {
      return { ok: false, error: 'เฉพาะกรรมการ (Judge) เท่านั้นที่สามารถพิจารณาการเปลี่ยนแปลงได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canJudgeReviewFinalChange(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในขั้นตอนรอ Judge พิจารณาการเปลี่ยนแปลงสาระสำคัญ' };
    }
    if (!isProjectAssignedToJudge(target, currentUser.id)) {
      return { ok: false, error: 'เฉพาะกรรมการที่ได้รับมอบหมายโครงการนี้เท่านั้นที่สามารถพิจารณาได้' };
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      return { ok: false, error: 'กรุณาระบุความเห็นประกอบการพิจารณา' };
    }

    const now = new Date().toISOString();
    const latestFinalVer = getLatestStepVersionLabel(target, 4) ?? 'Final v1';
    const nextStatus: WorkflowStatus =
      decision === 'approved' ? 'Pending Admin Final Review' : 'Final Revision Required';
    const reviewStatus = decision === 'approved' ? ('approved' as const) : ('revision_requested' as const);

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        status: nextStatus,
        currentStep: 4,
        finalSubmissionFile: p.finalSubmissionFile
          ? {
              ...p.finalSubmissionFile,
              reviewStatus,
              isFinalDeliverable: decision === 'approved',
            }
          : null,
        finalSubmissionFiles: p.finalSubmissionFiles?.map((f) => ({
          ...f,
          reviewStatus,
          isFinalDeliverable: decision === 'approved',
        })),
        fileHistory: p.fileHistory.map((f) =>
          f.step === 4 && f.versionLabel === latestFinalVer
            ? {
                ...f,
                reviewStatus,
                isFinalDeliverable: decision === 'approved',
              }
            : f,
        ),
        updatedAt: now,
        comments: [
          ...p.comments,
          {
            id: `cmt-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorRole: 'judge',
            step: 4,
            decision,
            comment: trimmed,
            fileVersion: latestFinalVer,
            createdAt: now,
          },
        ],
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action:
              decision === 'approved'
                ? `Judge อนุมัติการเปลี่ยนแปลงไฟล์ฉบับสุดท้าย (${latestFinalVer}) · ส่งต่อ Admin ตรวจเอกสาร`
                : `Judge ไม่อนุมัติการเปลี่ยนแปลง (${latestFinalVer}) · ส่งกลับให้ User แก้ไขในขั้น CLOSED`,
            fromStatus: p.status,
            toStatus: nextStatus,
            actorName: currentUser.name,
            actorRole: 'judge',
            note: trimmed,
            createdAt: now,
          },
        ],
      }),
      {
        type: 'final_change_decided',
        suffix: `${latestFinalVer}-${target.history.length + 1}`,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกผลไม่สำเร็จ' };
  };

  /** Backward-compatible wrapper */
  const submitFinalPackage = (
    projectId: string,
    payload: {
      useOriginalAbstract: boolean;
      finalAbstractText: string;
      file?: SubmissionFileInput;
      files?: SubmissionFileInput[];
    },
  ): ActionResult<QualityProject> => {
    const files = payload.files ?? (payload.file ? [payload.file] : []);
    if (files.length === 0) {
      return confirmApprovedFinalFile(projectId);
    }
    return uploadReplacedFinalFile(projectId, { files, isSubstantiveChange: false });
  };

  /**
   * Step 4 Admin Verification:
   * - Incomplete -> Final Revision Required (stays STRICTLY inside Step 4 CLOSED!)
   * - Complete -> Final Approved (ready for Admin final presentation scheduling)
   */
  const adminReviewFinalSubmission = (
    projectId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    summaryOptions?: {
      finalProgramLevel?: ProgramLevel;
      recommendedContestVenueIds?: string[];
      recommendedContestVenueTitles?: string[];
    },
  ): ActionResult<QualityProject> => {
    if (decision === 'approved') {
      return adminCloseProject(projectId, comment, summaryOptions);
    }
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถตรวจเอกสารในขั้น CLOSED ได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canAdminReviewFinal(target)) {
      return { ok: false, error: 'โครงการไม่อยู่ในขั้นตอนรอ Admin ตรวจสอบและปิดโครงการ' };
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      return { ok: false, error: 'กรุณาระบุเหตุผลในการส่งกลับแก้ไขผลงานในขั้น DO' };
    }

    const now = new Date().toISOString();
    const currentWorkVer =
      getLatestStepVersionLabel(target, 2) ?? target.approvedWorkVersion ?? 'Result v1.1';

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        status: 'Detailed Revision Required',
        currentStep: 2,
        updatedAt: now,
        comments: [
          ...p.comments,
          {
            id: `cmt-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorRole: 'admin',
            step: 4,
            decision: 'revision_required',
            comment: trimmed,
            fileVersion: currentWorkVer,
            createdAt: now,
          },
        ],
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action: 'Admin ส่งกลับให้ User แก้ไขผลงานฉบับเต็ม (ขั้น DO)',
            fromStatus: p.status,
            toStatus: 'Detailed Revision Required',
            actorName: currentUser.name,
            actorRole: 'admin',
            note: trimmed,
            createdAt: now,
          },
        ],
      }),
      {
        type: 'final_returned_by_admin',
        suffix: `${currentWorkVer}-${target.history.length + 1}`,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกผลการตรวจไม่สำเร็จ' };
  };

  /** Step 4 Admin Presentation Scheduling (.ics sent to User & Judge) */
  const adminAssignFinalAppointment = (
    projectId: string,
    slot: Omit<AppointmentSlot, 'id' | 'activityType' | 'scheduledBy' | 'scheduledAt'>,
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถจัดคิวนำเสนอผลงานได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canAdminScheduleFinal(target)) {
      return {
        ok: false,
        error: 'Admin ต้องยืนยันความครบถ้วนของเอกสารฉบับสุดท้ายก่อนจัดคิวนำเสนอ',
      };
    }
    if (!slot.date || !slot.timeSlot || !slot.location) {
      return { ok: false, error: 'กรุณาระบุวันที่ เวลา และสถานที่นัดนำเสนอให้ครบถ้วน' };
    }

    if (slot.scheduleSlotId) {
      const targetSlot = (store.scheduleSlots ?? []).find((s) => s.id === slot.scheduleSlotId);
      const maxCapacity = targetSlot?.capacity ?? 1;
      const bookedCount = store.projects.filter(
        (p) => p.finalAppointment?.scheduleSlotId === slot.scheduleSlotId,
      ).length;
      if (bookedCount >= maxCapacity) {
        return { ok: false, error: 'รอบนัดหมายนี้เต็มแล้ว กรุณาเลือกรอบอื่น' };
      }
    }

    const now = new Date().toISOString();
    const appointment: AppointmentSlot = {
      id: `apt-final-${Date.now()}`,
      scheduleSlotId: slot.scheduleSlotId,
      activityType: 'final',
      date: slot.date,
      timeSlot: slot.timeSlot,
      location: slot.location,
      note: slot.note?.trim() || undefined,
      scheduledBy: currentUser.name,
      scheduledAt: now,
    };

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => ({
        ...p,
        finalAppointment: appointment,
        status: 'Closed',
        currentStep: 4,
        presentationCompletedAt: now,
        closedAt: now,
        updatedAt: now,
        history: [
          ...p.history,
          {
            id: `his-${Date.now()}`,
            action:
              'Admin กำหนดวันนำเสนอผลงาน (.ics) และปิดโครงการสมบูรณ์ (Closed) · นำผลงานขึ้นคลังและอัปเดตเหรียญอัตโนมัติ',
            fromStatus: p.status,
            toStatus: 'Closed',
            actorName: currentUser.name,
            actorRole: 'admin',
            note: `${slot.date} เวลา ${slot.timeSlot} · ${slot.location}`,
            createdAt: now,
          },
        ],
      }),
      {
        type: 'presentation_scheduled',
        suffix: `${slot.date}-${slot.timeSlot}`,
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'จัดคิวนำเสนอไม่สำเร็จ' };
  };

  /**
   * Step 4 Closure:
   * Admin confirms presentation completion -> Status becomes 'Closed',
   * final file enters Repository, Dashboard & Medal Tiers update automatically.
   */
  const adminCloseProject = (
    projectId: string,
    comment = '',
    summaryOptions?: {
      finalProgramLevel?: ProgramLevel;
      recommendedContestVenueIds?: string[];
      recommendedContestVenueTitles?: string[];
    },
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถปิดโครงการได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || !canAdminCloseProject(target)) {
      return {
        ok: false,
        error: 'โครงการไม่อยู่ในขั้นตอนรอ Admin ตรวจสอบความครบถ้วนและปิดโครงการ',
      };
    }

    const now = new Date().toISOString();
    const trimmed = comment.trim();
    const chosenLevel = summaryOptions?.finalProgramLevel;
    const recIds = summaryOptions?.recommendedContestVenueIds ?? [];
    const recTitles = summaryOptions?.recommendedContestVenueTitles ?? [];

    const updated = updateProjectWithNotifications(
      projectId,
      (p) => {
        const baseSummary = computeEvaluationSummary(p, store.evaluationConfig);
        const finalSummary = baseSummary
          ? {
              ...baseSummary,
              adminOverrideLevel: chosenLevel ?? baseSummary.adminOverrideLevel,
              contestEligible:
                recIds.length > 0
                  ? true
                  : chosenLevel
                    ? chosenLevel !== 'SIMPLE_INNOVATIVE'
                    : baseSummary.contestEligible,
            }
          : undefined;

        const levelLabel = chosenLevel
          ? ` · ประเภท: ${PROGRAM_LEVEL_META[chosenLevel].shortLabel}`
          : '';
        const recLabel =
          recTitles.length > 0 ? ` · แนะนำเวที: ${recTitles.join(', ')}` : '';
        const scoreLabel = finalSummary
          ? ` · คะแนนเฉลี่ย ${finalSummary.averageTotalScore}/${finalSummary.maxTotalScore ?? 100}`
          : '';

        return {
          ...p,
          status: 'Closed',
          currentStep: 4,
          evaluationSummary: finalSummary,
          adminFinalProgramLevel: chosenLevel ?? p.adminFinalProgramLevel,
          recommendedContestVenueIds: recIds.length > 0 ? recIds : p.recommendedContestVenueIds,
          recommendedContestVenueTitles:
            recTitles.length > 0 ? recTitles : p.recommendedContestVenueTitles,
          presentationCompletedAt: p.presentationCompletedAt ?? now,
          closedAt: now,
          updatedAt: now,
          comments: trimmed
            ? [
                ...p.comments,
                {
                  id: `cmt-${Date.now()}`,
                  authorId: currentUser.id,
                  authorName: currentUser.name,
                  authorRole: 'admin',
                  step: 4,
                  decision: 'closed',
                  comment: trimmed,
                  fileVersion: getLatestStepVersionLabel(p, 2) ?? p.approvedWorkVersion,
                  createdAt: now,
                },
              ]
            : p.comments,
          history: [
            ...p.history,
            {
              id: `his-${Date.now()}`,
              action: `Admin สรุปผลและปิดโครงการ (Closed)${levelLabel}${recLabel}${scoreLabel}`,
              fromStatus: p.status,
              toStatus: 'Closed',
              actorName: currentUser.name,
              actorRole: 'admin',
              note: trimmed || undefined,
              createdAt: now,
            },
          ],
        };
      },
      {
        type: 'presentation_completed',
        suffix: 'closed',
        nowIso: now,
      },
    );

    return updated ? { ok: true, data: updated } : { ok: false, error: 'ปิดโครงการไม่สำเร็จ' };
  };

  const adminChangeProjectLead = (
    projectId: string,
    memberName: string,
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถเปลี่ยนผู้ดำเนินโครงการได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'ไม่พบข้อมูลโครงการ' };

    const trimmedName = memberName.trim();
    if (!trimmedName) {
      return { ok: false, error: 'กรุณาเลือกผู้ดำเนินโครงการ' };
    }

    const isInMembers = (target.members ?? []).some(
      (m) => m.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (!isInMembers) {
      return { ok: false, error: 'สามารถเลือกได้เฉพาะรายชื่อสมาชิกในโครงการนี้เท่านั้น' };
    }

    const matchedAccount = store.accounts.find(
      (a) => a.active && a.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    const prevOwnerName = target.ownerName;

    if (
      prevOwnerName.trim().toLowerCase() === trimmedName.toLowerCase() &&
      (!matchedAccount || target.ownerUserId === matchedAccount.id)
    ) {
      return { ok: true, data: target };
    }

    const now = new Date().toISOString();
    const updated = updateProjectWithNotifications(projectId, (p) => ({
      ...p,
      ownerName: matchedAccount ? matchedAccount.name : trimmedName,
      ownerUserId: matchedAccount ? matchedAccount.id : p.ownerUserId,
      contactPhone: matchedAccount?.phone || p.contactPhone,
      updatedAt: now,
      history: [
        ...p.history,
        {
          id: `his-${Date.now()}`,
          action: `เปลี่ยนผู้ดำเนินโครงการจาก ${prevOwnerName} เป็น ${matchedAccount ? matchedAccount.name : trimmedName}`,
          fromStatus: p.status,
          toStatus: p.status,
          actorName: currentUser.name,
          actorRole: 'admin',
          note: matchedAccount
            ? 'โอนสิทธิ์การจัดการโครงการให้บัญชีผู้ใช้งานในระบบแล้ว'
            : 'อัปเดตชื่อผู้ดำเนินโครงการ (ยังไม่มีบัญชีผู้ใช้ที่ชื่อตรงกันในระบบ)',
          createdAt: now,
        },
      ],
    }));

    return updated ? { ok: true, data: updated } : { ok: false, error: 'ไม่สามารถอัปเดตข้อมูลโครงการได้' };
  };

  /** Post-Closure (User): Submit eligible Closed project to Contest (when 2/3 rule passed). */
  const submitProjectToContest = (
    projectId: string,
    note = '',
  ): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะเจ้าของผลงาน (User) เท่านั้นที่สามารถส่งผลงานเข้าประกวดได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || target.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'ไม่พบโครงการหรือคุณไม่ใช่เจ้าของโครงการนี้' };
    }
    if (target.status !== 'Closed') {
      return { ok: false, error: 'ต้องปิดโครงการ (Closed) ก่อนจึงจะส่งเข้าประกวดได้' };
    }
    const summary =
      target.evaluationSummary ?? computeEvaluationSummary(target, store.evaluationConfig);
    if (!summary?.contestEligible) {
      return {
        ok: false,
        error: 'โครงการนี้ไม่ผ่านเกณฑ์ 2 ใน 3 (ไม่เป็น Simple/Innovative) จึงไม่สามารถส่งเข้าประกวดได้',
      };
    }
    if (target.contestEntry?.submitted) {
      return { ok: true, data: target };
    }

    const now = new Date().toISOString();
    const trimmed = note.trim();
    const updated = updateProjectWithNotifications(projectId, (p) => ({
      ...p,
      evaluationSummary: p.evaluationSummary ?? summary,
      contestEntry: {
        submitted: true,
        submittedAt: now,
        submittedById: currentUser.id,
        submittedByName: currentUser.name,
        note: trimmed || undefined,
      },
      updatedAt: now,
      history: [
        ...p.history,
        {
          id: `his-${Date.now()}`,
          action: 'ยืนยันส่งผลงานเข้าร่วมเวทีประกวด',
          fromStatus: p.status,
          toStatus: p.status,
          actorName: currentUser.name,
          actorRole: 'user',
          note: trimmed || undefined,
          createdAt: now,
        },
      ],
    }));

    return updated ? { ok: true, data: updated } : { ok: false, error: 'บันทึกการส่งเข้าประกวดไม่สำเร็จ' };
  };

  /** Post-Closure (User): Start Continuous Improvement Loop (Cycle N+1, starting at Step 1 PLAN v{N+1}.1). */
  const startNextProjectCycle = (projectId: string): ActionResult<QualityProject> => {
    if (!currentUser || currentUser.role !== 'user') {
      return { ok: false, error: 'เฉพาะเจ้าของผลงาน (User) เท่านั้นที่สามารถเริ่ม Loop ถัดไปได้' };
    }
    const target = store.projects.find((p) => p.id === projectId);
    if (!target || target.ownerUserId !== currentUser.id) {
      return { ok: false, error: 'ไม่พบโครงการหรือคุณไม่ใช่เจ้าของโครงการนี้' };
    }
    if (target.status !== 'Closed') {
      return { ok: false, error: 'สามารถเริ่ม Loop ใหม่ได้เมื่อโครงการเดิมปิดสมบูรณ์แล้วเท่านั้น' };
    }

    const existingChild = store.projects.find(
      (p) => p.previousCycleProjectId === target.id && p.status !== 'Closed',
    );
    if (existingChild) {
      return { ok: true, data: existingChild };
    }

    const nextCycle = (target.cycleNumber ?? 1) + 1;
    const nextProjectCode = generateProjectCode(store.projects, nextCycle);
    const now = new Date().toISOString();
    const newProjectId = `proj-${Date.now()}`;

    const nextCycleProject: QualityProject = {
      id: newProjectId,
      projectCode: nextProjectCode,
      title: target.title,
      category: target.category,
      department: target.department,
      projectLeader: target.projectLeader,
      members: [...target.members],
      memberDetails: target.memberDetails ? target.memberDetails.map((m) => ({ ...m })) : undefined,
      contactPhone: target.contactPhone,
      objectives: target.objectives,
      expectedOutcomes: target.expectedOutcomes,
      ownerUserId: currentUser.id,
      ownerName: currentUser.name,
      cycleNumber: nextCycle,
      previousCycleProjectId: target.id,
      abstractText: target.abstractText,
      aiSummary: target.aiSummary,
      abstractFile: null,
      finalAbstractText: '',
      usedOriginalAbstract: null,
      status: 'Draft',
      currentStep: 1,
      fullSubmissionFile: null,
      fullSubmissionFiles: [],
      finalSubmissionFile: null,
      finalSubmissionFiles: [],
      fileHistory: [],
      planAppointment: null,
      finalAppointment: null,
      comments: [],
      evaluations: [],
      history: [
        {
          id: `his-${Date.now()}`,
          action: `เริ่ม Continuous Improvement Loop (Cycle ${nextCycle}) ต่อเนื่องจาก ${target.projectCode}`,
          fromStatus: null,
          toStatus: 'Draft',
          actorName: currentUser.name,
          actorRole: 'user',
          note: `ไฟล์แผนใหม่จะเริ่มต้นที่ Plan v${nextCycle}.1 โดยยังคงโครงการเดิม (${target.projectCode}) ไว้ในคลังผลงาน`,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const cycleHistory = nextCycleProject.history[nextCycleProject.history.length - 1];
    setStore((prev) => ({
      ...prev,
      projects: [nextCycleProject, ...prev.projects],
      activityLogs: cycleHistory
        ? appendActivityLog(prev.activityLogs, {
            category: inferActivityCategory(cycleHistory),
            action: cycleHistory.action,
            actorId: currentUser.id,
            actorName: cycleHistory.actorName,
            actorRole: cycleHistory.actorRole,
            projectId: nextCycleProject.id,
            projectCode: nextCycleProject.projectCode,
            projectTitle: nextCycleProject.title,
            detail: cycleHistory.note,
            createdAt: cycleHistory.createdAt,
          })
        : prev.activityLogs,
    }));

    return { ok: true, data: nextCycleProject };
  };

  // ======================================================
  // Accounts & Schedule Slots Management (Preserved)
  // ======================================================

  const createAccount = (
    input: Omit<UserAccount, 'id' | 'createdAt' | 'active'>,
  ): ActionResult<UserAccount> => {
    if (!input.name.trim() || !input.email.trim() || !input.department.trim()) {
      return { ok: false, error: 'กรุณากรอกชื่อ หน่วยงาน และอีเมลให้ครบถ้วน' };
    }
    const duplicate = store.accounts.some(
      (a) => a.email.toLowerCase() === input.email.trim().toLowerCase(),
    );
    if (duplicate) {
      return { ok: false, error: 'อีเมลนี้มีอยู่ในระบบแล้ว' };
    }

    const nextEmpId =
      input.employeeId?.trim() ||
      String(
        Math.max(
          100000,
          ...store.accounts.map((a) => Number(a.employeeId) || 100000),
        ) + 1,
      );
    const newAccount: UserAccount = {
      ...input,
      employeeId: nextEmpId,
      id: `${input.role}-${Date.now()}`,
      name: input.name.trim(),
      department: input.department.trim(),
      email: input.email.trim(),
      phone: input.phone.trim() || '-',
      specialty: input.specialty?.trim() || undefined,
      active: true,
      createdAt: new Date().toISOString(),
    };

    setStore((prev) => ({ ...prev, accounts: [newAccount, ...prev.accounts] }));
    return { ok: true, data: newAccount };
  };

  const updateAccount = (account: UserAccount): ActionResult<UserAccount> => {
    setStore((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === account.id ? account : a)),
    }));
    return { ok: true, data: account };
  };

  const toggleAccountActive = (accountId: string): ActionResult<UserAccount> => {
    if (currentUser && currentUser.id === accountId) {
      return { ok: false, error: 'ไม่สามารถระงับบัญชีที่กำลังใช้งานอยู่ได้' };
    }
    let toggled: UserAccount | undefined;
    setStore((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id !== accountId) return a;
        toggled = { ...a, active: !a.active };
        return toggled;
      }),
    }));
    return toggled
      ? { ok: true, data: toggled }
      : { ok: false, error: 'ไม่พบบัญชีที่ระบุ' };
  };

  const addScheduleSlot = (
    input: Omit<ScheduleSlot, 'id' | 'createdBy' | 'createdAt'>,
  ): ActionResult<ScheduleSlot> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถเพิ่มตารางนัดหมายได้' };
    }
    if (!input.date || !input.timeSlot.trim() || !input.location.trim()) {
      return { ok: false, error: 'กรุณากรอกวันที่ ช่วงเวลา และสถานที่ให้ครบถ้วน' };
    }
    const capacity = Math.max(1, Math.floor(Number(input.capacity) || 1));
    const newSlot: ScheduleSlot = {
      id: `slot-final-${Date.now()}`,
      activityType: 'final',
      date: input.date,
      timeSlot: input.timeSlot.trim(),
      location: input.location.trim(),
      capacity,
      note: input.note?.trim() || undefined,
      createdBy: currentUser.name,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      scheduleSlots: [...(prev.scheduleSlots ?? []), newSlot],
    }));
    return { ok: true, data: newSlot };
  };

  const deleteScheduleSlot = (slotId: string): ActionResult<boolean> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถลบตารางนัดหมายได้' };
    }
    const isBooked = store.projects.some(
      (p) =>
        p.planAppointment?.scheduleSlotId === slotId ||
        p.finalAppointment?.scheduleSlotId === slotId,
    );
    if (isBooked) {
      return { ok: false, error: 'ไม่สามารถลบรอบนัดหมายที่มีโครงการจองแล้วได้' };
    }
    setStore((prev) => ({
      ...prev,
      scheduleSlots: (prev.scheduleSlots ?? []).filter((s) => s.id !== slotId),
    }));
    return { ok: true, data: true };
  };

  const registerUserAccount = (input: {
    name: string;
    username: string;
    password: string;
    department?: string;
    email?: string;
    phone?: string;
  }): ActionResult<UserAccount> => {
    const name = input.name.trim();
    const username = input.username.trim().toLowerCase();
    const password = input.password;
    const department = input.department?.trim() || 'รอระบุหน่วยงาน';
    const email = input.email?.trim().toLowerCase() || `${username}@hospital.local`;

    if (!name || !username || !password) {
      return { ok: false, error: 'กรุณากรอก ชื่อ Username และ Password ให้ครบถ้วน' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร' };
    }
    const duplicate = store.accounts.some(
      (a) =>
        a.email.toLowerCase() === email ||
        (a.username ?? a.email.split('@')[0]).toLowerCase() === username,
    );
    if (duplicate) {
      return { ok: false, error: 'Username นี้มีอยู่ในระบบแล้ว' };
    }

    const newAcc: UserAccount = {
      id: `usr-${Date.now()}`,
      username,
      password,
      name,
      role: 'user',
      department,
      email,
      phone: input.phone?.trim() || '-',
      active: true,
      createdAt: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAcc],
      currentUserId: newAcc.id,
    }));
    return { ok: true, data: newAcc };
  };

  const evaluationConfig = store.evaluationConfig ?? createDefaultEvaluationConfig();

  const updateEvaluationConfig = (
    config: EvaluationFormConfig,
  ): ActionResult<EvaluationFormConfig> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถแก้ไขเกณฑ์ประเมินได้' };
    }
    if (!config.sections || config.sections.length === 0) {
      return { ok: false, error: 'ต้องมีหัวข้อเกณฑ์การประเมินอย่างน้อย 1 หัวข้อ' };
    }
    if (!config.programLevelOptions || config.programLevelOptions.length === 0) {
      return { ok: false, error: 'ต้องมีเกณฑ์ระดับโครงการ (Simple) อย่างน้อย 1 ตัวเลือก' };
    }
    const nextConfig: EvaluationFormConfig = {
      ...config,
      updatedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      evaluationConfig: nextConfig,
    }));
    return { ok: true, data: nextConfig };
  };

  const resetEvaluationConfig = (): ActionResult<EvaluationFormConfig> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถรีเซ็ตเกณฑ์ประเมินได้' };
    }
    const nextConfig: EvaluationFormConfig = {
      ...createDefaultEvaluationConfig(),
      updatedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      evaluationConfig: nextConfig,
    }));
    return { ok: true, data: nextConfig };
  };

  const heroBanners =
    store.heroBanners && store.heroBanners.length > 0
      ? store.heroBanners
      : createDefaultHeroBanners();

  const updateHeroBanners = (slides: HeroBannerSlide[]): ActionResult<HeroBannerSlide[]> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถจัดการรูปภาพหน้าแรกได้' };
    }
    if (!slides || slides.length === 0) {
      return { ok: false, error: 'ต้องมีรูปภาพสไลด์อย่างน้อย 1 รูป' };
    }
    setStore((prev) => ({
      ...prev,
      heroBanners: slides,
    }));
    return { ok: true, data: slides };
  };

  const resetHeroBanners = (): ActionResult<HeroBannerSlide[]> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'เฉพาะ Admin เท่านั้นที่สามารถรีเซ็ตรูปภาพหน้าแรกได้' };
    }
    const defaults = createDefaultHeroBanners();
    setStore((prev) => ({
      ...prev,
      heroBanners: defaults,
    }));
    return { ok: true, data: defaults };
  };

  return (
    <QualityContext.Provider
      value={{
        projects: store.projects,
        accounts: store.accounts,
        scheduleSlots: store.scheduleSlots ?? [],
        notifications: store.notifications ?? [],
        activityLogs: store.activityLogs ?? [],
        evaluationConfig,
        heroBanners,
        currentUser,
        loginAsAccount,
        loginWithCredentials,
        loginByRole,
        logout,
        resetDemoData,
        markNotificationRead,
        markAllNotificationsRead,
        recordActivityLog,
        saveOrSubmitAbstract,
        adminReviewAbstract,
        judgeReviewAbstract,
        adminAssignPlanAppointment,
        startStep2Implementation,
        submitFullDocument,
        judgeStartDetailedReview,
        judgeReviewDetailed,
        confirmApprovedFinalFile,
        uploadReplacedFinalFile,
        judgeReviewFinalChange,
        submitFinalPackage,
        adminReviewFinalSubmission,
        adminAssignFinalAppointment,
        adminCloseProject,
        adminChangeProjectLead,
        submitProjectToContest,
        startNextProjectCycle,
        createAccount,
        registerUserAccount,
        updateAccount,
        toggleAccountActive,
        addScheduleSlot,
        deleteScheduleSlot,
        updateEvaluationConfig,
        resetEvaluationConfig,
        updateHeroBanners,
        resetHeroBanners,
      }}
    >
      {children}
    </QualityContext.Provider>
  );
}

export function useQuality(): QualityContextValue {
  const ctx = useContext(QualityContext);
  if (!ctx) {
    throw new Error('useQuality must be used within a QualityProvider');
  }
  return ctx;
}
