export type UserRole = 'user' | 'admin' | 'judge';

export type ProjectCategory = string;

export type PdcaStep = 1 | 2 | 3 | 4;

export type MedalTier = 'None' | 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export type WorkflowStatus =
  | 'Draft'
  | 'Pending Admin Abstract'
  | 'Abstract Revision Required'
  | 'Pending Judge Abstract'
  | 'Abstract Approved'
  | 'Planning Scheduled'
  | 'In Progress'
  | 'Pending Admin Full Submission'
  | 'Full Submission Revision Required'
  | 'Pending Judge Detailed Review'
  | 'Judge Reviewing'
  | 'Detailed Revision Required'
  | 'Final Submission'
  | 'Pending Judge Final Change Review'
  | 'Pending Admin Final Review'
  | 'Final Revision Required'
  | 'Final Approved'
  | 'Presentation Scheduled'
  | 'Closed';

export interface UserAccount {
  id: string;
  employeeId?: string;
  username?: string;
  password?: string;
  name: string;
  role: UserRole;
  department: string;
  email: string;
  phone: string;
  specialty?: string;
  active: boolean;
  createdAt: string;
}

export type FileReviewStatus =
  | 'pending'
  | 'approved'
  | 'revision_requested'
  | 'final_confirmed'
  | 'final_replaced';

export interface UploadedFileMeta {
  id: string;
  projectId?: string;
  fileName: string;
  fileType: 'PDF' | 'PPT' | 'WORD';
  fileSizeBytes: number;
  storagePath?: string;
  uploadedAt: string;
  uploadedBy: string;
  mockUrl: string;
  step: 1 | 2 | 4;
  version?: number;
  versionLabel?: string;
  reviewStatus?: FileReviewStatus;
  isApprovedStudyFile?: boolean;
  isFinalDeliverable?: boolean;
}

export interface AppointmentSlot {
  id: string;
  scheduleSlotId?: string;
  activityType: 'planning' | 'final';
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g., "09:00 - 09:30 น."
  location: string;
  note?: string;
  scheduledBy: string;
  scheduledAt: string;
}

export interface ScheduleSlot {
  id: string;
  activityType: 'planning' | 'final';
  date: string; // YYYY-MM-DD
  timeSlot: string;
  location: string;
  capacity?: number;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface PageSlideReference {
  id: string;
  targetType: 'page' | 'slide';
  number: string;
  note: string;
}

export interface ReviewComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: 'admin' | 'judge';
  step: PdcaStep;
  decision: 'approved' | 'revision_required' | 'forwarded' | 'closed';
  comment: string;
  fileVersion?: string;
  pageReferences?: PageSlideReference[];
  attachmentFile?: UploadedFileMeta;
  attachmentFiles?: UploadedFileMeta[];
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  action: string;
  fromStatus: WorkflowStatus | null;
  toStatus: WorkflowStatus;
  actorName: string;
  actorRole: UserRole;
  note?: string;
  createdAt: string;
}

export interface TeamMemberDetail {
  fullName: string;
  employeeId: string;
  position: string;
  department: string;
}

export type FinalFileStatus = 'Pending Confirm' | 'Confirmed Original' | 'Replaced';

export type NotificationEventType =
  | 'plan_submitted'
  | 'plan_returned_by_admin'
  | 'judge_assigned'
  | 'plan_rejected'
  | 'plan_approved'
  | 'work_submitted'
  | 'work_revision_requested'
  | 'work_resubmitted'
  | 'work_approved'
  | 'final_confirmed_original'
  | 'final_uploaded_new'
  | 'final_change_review_requested'
  | 'final_change_decided'
  | 'final_returned_by_admin'
  | 'final_verified'
  | 'presentation_scheduled'
  | 'presentation_completed';

export interface AppNotification {
  id: string;
  eventKey: string;
  eventType: NotificationEventType;
  projectId: string;
  projectCode: string;
  recipientRole: UserRole;
  recipientUserId?: string;
  title: string;
  message: string;
  channel: string;
  hasIcs: boolean;
  createdAt: string;
  read: boolean;
}

export type ProgramLevel =
  | 'SIMPLE_INNOVATIVE'
  | 'CQI_INTERMEDIATE'
  | 'CQI_STRONGER'
  | 'R2R_RESEARCH'
  | (string & {});

export type EvaluationDimensionKey =
  | 'Value'
  | 'Acceptable'
  | 'Suitable'
  | 'Feasible'
  | 'Enduring';

export type EvaluationScoreType = 'numeric' | 'rating';

export interface EvaluationRatingOption {
  id: string;
  label: string;
  score: number;
}

export interface EvaluationSubCriterion {
  id: string;
  title: string;
  description?: string;
  scoreType: EvaluationScoreType;
  maxScore: number;
  ratingOptions?: EvaluationRatingOption[];
}

export interface EvaluationCriterionSection {
  id: string;
  title: string;
  description?: string;
  scoreType: EvaluationScoreType;
  maxScore: number;
  ratingOptions?: EvaluationRatingOption[];
  subItems: EvaluationSubCriterion[];
}

export interface EvaluationProgramLevelOption {
  code: ProgramLevel;
  label: string;
  passesTwoThirdsRule: boolean;
}

export interface EvaluationFormConfig {
  sections: EvaluationCriterionSection[];
  programLevelTitle: string;
  programLevelDescription?: string;
  programLevelOptions: EvaluationProgramLevelOption[];
  updatedAt?: string;
}

export interface DimensionScoreEntry {
  score: number;
  note?: string;
  ratingLabel?: string;
  title?: string;
  maxScore?: number;
  subScores?: Record<
    string,
    {
      title?: string;
      score: number;
      maxScore?: number;
      ratingLabel?: string;
      note?: string;
    }
  >;
}

export type DimensionScoreMap = Record<string, DimensionScoreEntry>;

export interface WorkingTeamEvaluation {
  id: string;
  judgeId: string;
  judgeName: string;
  fileVersion: string;
  scores: DimensionScoreMap;
  totalScore: number;
  maxTotalScore?: number;
  programLevel: ProgramLevel;
  comment?: string;
  submittedAt: string;
}

export interface EvaluationSummary {
  fileVersion?: string;
  averageScores: Record<string, number>;
  averageTotalScore: number;
  maxTotalScore?: number;
  sectionMeta?: Array<{ id: string; title: string; maxScore: number }>;
  totalEvaluators: number;
  passingCount: number;
  requiredPassingCount: number;
  contestEligible: boolean;
  levelCounts: Record<string, number>;
  adminOverrideLevel?: ProgramLevel;
  computedAt: string;
}

export interface ContestEntryInfo {
  submitted: boolean;
  submittedAt: string;
  submittedById: string;
  submittedByName: string;
  note?: string;
}

export interface QualityProject {
  id: string;
  projectCode: string;
  title: string;
  category: ProjectCategory;
  department: string;
  projectLeader?: string;
  members: string[];
  memberDetails?: TeamMemberDetail[];
  contactPhone: string;
  objectives?: string;
  expectedOutcomes?: string;
  ownerUserId: string;
  ownerName: string;
  cycleNumber?: number;
  previousCycleProjectId?: string;
  assignedJudgeId?: string;
  assignedJudgeName?: string;
  assignedWorkingTeamIds?: string[];
  assignedWorkingTeamNames?: string[];
  aiDataConfirmedAt?: string;
  approvedWorkVersion?: string;
  finalFileStatus?: FinalFileStatus;
  finalConfirmedAt?: string;
  finalChangeNote?: string;
  presentationCompletedAt?: string;
  abstractText: string;
  aiSummary?: string;
  abstractFile: UploadedFileMeta | null;
  finalAbstractText: string;
  usedOriginalAbstract: boolean | null;
  status: WorkflowStatus;
  currentStep: PdcaStep;
  fullSubmissionFile: UploadedFileMeta | null;
  fullSubmissionFiles?: UploadedFileMeta[];
  finalSubmissionFile: UploadedFileMeta | null;
  finalSubmissionFiles?: UploadedFileMeta[];
  fileHistory: UploadedFileMeta[];
  planAppointment: AppointmentSlot | null;
  finalAppointment: AppointmentSlot | null;
  comments: ReviewComment[];
  evaluations?: WorkingTeamEvaluation[];
  evaluationSummary?: EvaluationSummary;
  contestEntry?: ContestEntryInfo;
  adminFinalProgramLevel?: ProgramLevel;
  recommendedContestVenueIds?: string[];
  recommendedContestVenueTitles?: string[];
  history: HistoryEntry[];
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityCategory = 'auth' | 'submission' | 'review' | 'confirm';

export interface ActivityLog {
  id: string;
  category: ActivityCategory;
  action: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  projectId?: string;
  projectCode?: string;
  projectTitle?: string;
  detail?: string;
  createdAt: string;
}

export interface HeroBannerSlide {
  id: string;
  imageUrl: string;
  title?: string;
  alt?: string;
}

export interface QualityStoreState {
  version: number;
  projects: QualityProject[];
  accounts: UserAccount[];
  scheduleSlots?: ScheduleSlot[];
  notifications?: AppNotification[];
  activityLogs?: ActivityLog[];
  evaluationConfig?: EvaluationFormConfig;
  heroBanners?: HeroBannerSlide[];
  currentUserId: string | null;
}

export interface BackDestination {
  to: string;
  label: string;
  buttonText: string;
}
