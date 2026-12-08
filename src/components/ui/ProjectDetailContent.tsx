import {
  Award,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  History,
  Layers,
  Mail,
  MessageSquareText,
  Pencil,
  Phone,
  RefreshCw,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { downloadProjectDocument } from '../../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../../types/quality';
import { downloadAppointmentIcs } from '../../utils/icsGenerator';
import {
  canAccessProjectFiles,
  canJudgeReviewAbstract,
  canJudgeReviewFull,
  computeEvaluationSummary,
  EVALUATION_DIMENSION_KEYS,
  formatFileSize,
  formatThaiDate,
  formatThaiDateTime,
  getApprovedWorkGroup,
  getFinalDeliverableFiles,
  getStep1PlanApprovalProgress,
  getStep3StudyApprovalProgress,
  getStepFileVersions,
  getSummaryProgramLevel,
  PROGRAM_LEVEL_META,
} from '../../utils/workflowEngine';
import { PdfPreviewModal } from './PdfPreviewModal';
import { ProjectTimelineTracker } from './ProjectTimelineTracker';
import { StatusBadge } from './StatusBadge';
import { BTN, SELECT_CLASS } from './uiTokens';
import { WorkingTeamEvaluationsPanel } from './WorkingTeamEvaluationsPanel';

type DetailTab = 'overview' | 'documents' | 'feedback' | 'history';

export function ProjectDetailContent({
  project,
  hideAdminEvaluationsPanel = false,
}: {
  project: QualityProject;
  hideAdminEvaluationsPanel?: boolean;
}) {
  const { lang, t } = useLanguage();
  const { projects, accounts, currentUser, adminChangeProjectLead } = useQuality();
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [editingLead, setEditingLead] = useState(false);
  const [selectedLeadName, setSelectedLeadName] = useState(project.ownerName);
  const [leadNotice, setLeadNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canAccessFiles = canAccessProjectFiles(project, currentUser);
  const approvedWorkGroup = getApprovedWorkGroup(project);
  const finalDeliverables = getFinalDeliverableFiles(project);
  const ownerAccount = accounts.find((a) => a.id === project.ownerUserId) ?? null;
  const previousCycleProject = project.previousCycleProjectId
    ? projects.find((p) => p.id === project.previousCycleProjectId)
    : undefined;
  const isFollowUpCycle = (project.cycleNumber ?? 1) > 1 || Boolean(previousCycleProject);
  const evalSummary =
    project.status === 'Closed'
      ? (project.evaluationSummary ?? computeEvaluationSummary(project))
      : undefined;

  const assignedTeamIds =
    project.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0
      ? project.assignedWorkingTeamIds
      : project.assignedJudgeId
        ? [project.assignedJudgeId]
        : [];
  const assignedTeamMembers = assignedTeamIds
    .map((memberId) => accounts.find((a) => a.id === memberId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const activeReviewProgress = canJudgeReviewAbstract(project)
    ? getStep1PlanApprovalProgress(project)
    : canJudgeReviewFull(project)
      ? getStep3StudyApprovalProgress(project)
      : null;

  const planVersions = getStepFileVersions(project, 1);
  const workVersions = getStepFileVersions(project, 2);
  const finalVersions = getStepFileVersions(project, 4);

  const stepSections = [
    {
      step: 4 as const,
      isFinal: true,
      title: t('ผลงานฉบับสุดท้าย (Step 4: Closed)', 'Final Submission Versions (Step 4: Closed)'),
      versions: finalVersions,
    },
    {
      step: 2 as const,
      isFinal: false,
      title: t('ผลงานฉบับเต็ม (Step 2–3: Do / Study)', 'Full Work Versions (Step 2–3: Do / Study)'),
      versions: workVersions,
    },
    {
      step: 1 as const,
      isFinal: false,
      title: t('ไฟล์แผนงานและบทคัดย่อ (Step 1: Plan)', 'Plan & Abstract Versions (Step 1: Plan)'),
      versions: planVersions,
    },
  ].filter((sec) => sec.versions.length > 0);

  const uploadedFileCount = stepSections.reduce(
    (sum, sec) => sum + sec.versions.reduce((vSum, v) => vSum + v.files.length, 0),
    0,
  );

  const summaryText = (project.aiSummary || project.abstractText || '').trim();
  const hasDistinctAbstract =
    Boolean(project.abstractText?.trim()) &&
    Boolean(project.aiSummary?.trim()) &&
    project.abstractText.trim() !== project.aiSummary!.trim() &&
    !project.abstractText.trim().startsWith(project.aiSummary!.trim().slice(0, 60));

  const tabs: { id: DetailTab; label: string; count?: number; icon: typeof FileText }[] = [
    {
      id: 'overview',
      label: t('ภาพรวมโครงการ', 'Overview'),
      icon: Sparkles,
    },
    {
      id: 'documents',
      label: t('เอกสาร', 'Documents'),
      count: uploadedFileCount,
      icon: Layers,
    },
    {
      id: 'feedback',
      label: t('ข้อเสนอแนะ', 'Feedback'),
      count: project.comments.length,
      icon: MessageSquareText,
    },
    {
      id: 'history',
      label: t('ประวัติการดำเนินการ', 'History'),
      count: project.history.length,
      icon: History,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Header Summary Card + Judge Contact Info */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 space-y-5">
        {/* Top Row: Code & Badges on Left | Timestamp & Status on Right */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-bold text-navy-900 tabular-nums">
                {project.projectCode}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {project.category}
              </span>
              <span className="text-xs text-slate-500">{project.department}</span>
              {isFollowUpCycle && (
                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/80 bg-indigo-50/80 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {previousCycleProject
                      ? t(
                          `พัฒนาต่อเนื่องรอบที่ ${project.cycleNumber ?? 2} (ต่อจาก ${previousCycleProject.projectCode})`,
                          `Cycle ${project.cycleNumber ?? 2} (Follow-up to ${previousCycleProject.projectCode})`,
                        )
                      : t(
                          `พัฒนาต่อเนื่องรอบที่ ${project.cycleNumber ?? 2}`,
                          `Cycle ${project.cycleNumber ?? 2}`,
                        )}
                  </span>
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-bold leading-snug tracking-tight text-navy-950 sm:text-xl">
              {project.title}
            </h2>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <StatusBadge status={project.status} />
            <span className="text-[11px] text-slate-400 tabular-nums">
              {t('อัปเดตล่าสุด', 'Updated')} {formatThaiDateTime(project.updatedAt, lang)}
            </span>
          </div>
        </div>

        {/* Compact 7-Stage Project Status Tracker */}
        <ProjectTimelineTracker
          projects={[project]}
          viewerRole={currentUser?.role ?? 'user'}
          singleProjectMode
        />

        {/* Contact Cards: Submitter & Assigned Working Team */}
        <div className="space-y-3">
          {/* Project Lead Info */}
          <div className="space-y-1.5">
            {currentUser?.role === 'admin' && project.members.length > 0 && !editingLead && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLeadName(project.ownerName);
                    setLeadNotice(null);
                    setEditingLead(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50/80 px-3 py-1.5 text-xs font-semibold text-navy-800 shadow-2xs transition-colors hover:border-navy-300 hover:bg-navy-100"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('เปลี่ยนผู้ดำเนินโครงการ', 'Change Project Lead')}</span>
                </button>
              </div>
            )}

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {t('ผู้ดำเนินโครงการ', 'Project Lead')}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <p className="text-sm font-bold text-navy-950">{project.ownerName}</p>
                    <span className="text-xs text-slate-500">· {project.department}</span>
                  </div>
                </div>
              <div className="flex flex-col items-start gap-1 text-xs text-slate-700 sm:border-l sm:border-slate-200/80 sm:pl-5">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {project.contactPhone || ownerAccount?.phone || '-'}
                </span>
                {ownerAccount?.email && (
                  <a
                    href={`mailto:${ownerAccount.email}`}
                    className="inline-flex items-center gap-1.5 font-medium text-navy-800 underline-offset-2 hover:text-crimson-600 hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{ownerAccount.email}</span>
                  </a>
                )}
              </div>
            </div>

            {currentUser?.role === 'admin' && editingLead && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                <select
                  value={selectedLeadName}
                  onChange={(e) => setSelectedLeadName(e.target.value)}
                  aria-label={t('เลือกผู้ดำเนินโครงการจากรายชื่อสมาชิก', 'Select Project Lead from members')}
                  className={`${SELECT_CLASS} h-9 min-w-[240px] flex-1 py-1 text-xs sm:max-w-sm`}
                >
                  {project.members.map((memberName) => {
                    const hasAccount = accounts.some(
                      (a) =>
                        a.active &&
                        a.name.trim().toLowerCase() === memberName.trim().toLowerCase(),
                    );
                    return (
                      <option key={memberName} value={memberName}>
                        {memberName}
                        {hasAccount
                          ? ''
                          : t(' (ยังไม่มีบัญชีในระบบ)', ' (No system account)')}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const res = adminChangeProjectLead(project.id, selectedLeadName);
                    if (!res.ok) {
                      setLeadNotice({
                        type: 'err',
                        text: res.error || t('ไม่สามารถเปลี่ยนผู้ดำเนินโครงการได้', 'Failed to update Project Lead.'),
                      });
                      return;
                    }
                    setLeadNotice({
                      type: 'ok',
                      text: t(
                        `เปลี่ยนผู้ดำเนินโครงการเป็น ${selectedLeadName} เรียบร้อยแล้ว`,
                        `Project Lead changed to ${selectedLeadName}.`,
                      ),
                    });
                    setEditingLead(false);
                  }}
                  className={`${BTN.primary} h-9 px-3.5 text-xs`}
                >
                  {t('บันทึก', 'Save')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingLead(false);
                    setLeadNotice(null);
                  }}
                  className={`${BTN.secondary} h-9 px-3 text-xs`}
                >
                  {t('ยกเลิก', 'Cancel')}
                </button>
              </div>
            )}

            {leadNotice && (
              <p
                className={`mt-2 text-xs font-medium ${
                  leadNotice.type === 'ok' ? 'text-emerald-700' : 'text-crimson-600'
                }`}
              >
                {leadNotice.text}
              </p>
            )}
            </div>
          </div>

          {/* Working Team Contact Box (for User to contact directly) */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                <span>
                  {t(
                    'Working Team ผู้ตรวจโครงการ (สำหรับติดต่อสอบถาม)',
                    'Assigned Working Team (Contact Information)',
                  )}
                </span>
              </p>
              {(assignedTeamMembers.length > 0 || project.assignedJudgeName) && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                  {assignedTeamMembers.length > 0
                    ? t(`มอบหมายแล้ว (${assignedTeamMembers.length} คน)`, `Assigned (${assignedTeamMembers.length})`)
                    : t('มอบหมายแล้ว', 'Assigned')}
                </span>
              )}
            </div>

            {assignedTeamMembers.length > 0 ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {assignedTeamMembers.map((member, idx) => {
                  const hasReviewed = Boolean(
                    activeReviewProgress?.reviewedJudgeIds.includes(member.id),
                  );
                  return (
                    <div
                      key={member.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-400">
                            #{idx + 1}
                          </span>
                          {activeReviewProgress && (
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                hasReviewed
                                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                  : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              }`}
                            >
                              {hasReviewed && (
                                <CheckCircle2
                                  className="h-3 w-3 text-emerald-600"
                                  aria-hidden="true"
                                />
                              )}
                              {hasReviewed
                                ? t('ดำเนินการแล้ว', 'Done')
                                : t('รอตรวจ', 'Pending')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-bold text-navy-950">{member.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {member.specialty || member.department}
                        </p>
                      </div>
                      {(member.phone || member.email) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          {member.phone && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              {member.phone}
                            </span>
                          )}
                          {member.email && (
                            <a
                              href={`mailto:${member.email}`}
                              className="inline-flex items-center gap-1 truncate text-navy-800 underline-offset-2 hover:text-crimson-600 hover:underline"
                            >
                              <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                              <span className="truncate">{member.email}</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : project.assignedJudgeName ? (
              <div className="mt-1">
                <p className="text-sm font-bold text-navy-950">{project.assignedJudgeName}</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {t('ทีมพัฒนาคุณภาพ (Working Team)', 'Hospital Quality Working Team')}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                {t(
                  'รอผู้ดูแลระบบ (Admin) ตรวจสอบแผนงานและมอบหมาย Working Team',
                  'Awaiting Admin to screen plan and assign Working Team.',
                )}
              </p>
            )}
          </div>
        </div>

        {/* Team Members Table */}
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Users className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>
              {t(
                `รายชื่อสมาชิกทีมพัฒนาคุณภาพ (${project.memberDetails?.length ?? project.members.length} คน)`,
                `Team Members (${project.memberDetails?.length ?? project.members.length})`,
              )}
            </span>
          </p>
          {project.memberDetails && project.memberDetails.length > 0 ? (
            <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="min-w-[540px] w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 font-semibold text-slate-700">
                    <th className="w-12 px-3 py-2 text-center">{t('ลำดับ', 'No.')}</th>
                    <th className="px-3 py-2">{t('ชื่อ-นามสกุล', 'Full Name')}</th>
                    <th className="px-3 py-2">{t('รหัสบุคลากร', 'Staff ID')}</th>
                    <th className="px-3 py-2">{t('ตำแหน่งในโครงการ', 'Project Role')}</th>
                    <th className="px-3 py-2">{t('หน่วยงาน', 'Department')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {project.memberDetails.map((member, idx) => (
                    <tr key={`${member.fullName}-${idx}`}>
                      <td className="px-3 py-2 text-center font-mono text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2 font-medium text-navy-950">{member.fullName}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{member.employeeId || '-'}</td>
                      <td className="px-3 py-2">{member.position || '-'}</td>
                      <td className="px-3 py-2">{member.department || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-1 text-sm font-medium text-navy-950">{project.members.join(' · ')}</p>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto">
        <div
          role="tablist"
          aria-label={t('หมวดหมู่รายละเอียดโครงการ', 'Project detail sections')}
          className="inline-flex min-w-full gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs sm:min-w-0"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-navy-950'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? 'text-white' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Focused Project Overview */}
      {activeTab === 'overview' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 space-y-5">
          {/* Admin-only Individual Evaluations Breakdown (shown once Step 3 completed or Closed) */}
          {!hideAdminEvaluationsPanel &&
            currentUser?.role === 'admin' &&
            ((project.evaluations?.length ?? 0) > 0 ||
              project.status === 'Pending Admin Final Review' ||
              project.status === 'Closed') && (
              <WorkingTeamEvaluationsPanel project={project} />
            )}

          {/* Evaluation Summary (Visible to User/all after project is Closed; shows averages only) */}
          {project.status === 'Closed' && evalSummary && currentUser?.role !== 'admin' && (
            <div className="rounded-xl border border-navy-200 bg-navy-50/45 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-navy-800" aria-hidden="true" />
                  <h3 className="text-xs font-bold text-navy-950">
                    {t(
                      `ผลคะแนนประเมินเฉลี่ย (ผู้ประเมิน ${evalSummary.totalEvaluators} ท่าน)`,
                      `Average Evaluation Scores (${evalSummary.totalEvaluators} Evaluators)`,
                    )}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-navy-900 px-2.5 py-1 font-mono text-xs font-bold text-white tabular-nums">
                    {t(
                      `คะแนนเฉลี่ยรวม ${evalSummary.averageTotalScore} / ${evalSummary.maxTotalScore ?? 100}`,
                      `Avg Total ${evalSummary.averageTotalScore} / ${evalSummary.maxTotalScore ?? 100}`,
                    )}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      evalSummary.contestEligible
                        ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {evalSummary.contestEligible
                      ? t(
                          PROGRAM_LEVEL_META[getSummaryProgramLevel(evalSummary)].shortLabel,
                          PROGRAM_LEVEL_META[getSummaryProgramLevel(evalSummary)].enLabel,
                        )
                      : 'Simple / Innovative'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {(evalSummary.sectionMeta && evalSummary.sectionMeta.length > 0
                  ? evalSummary.sectionMeta
                  : EVALUATION_DIMENSION_KEYS.map((k) => ({ id: k, title: k, maxScore: 20 }))
                ).map((sec) => {
                  const avg = evalSummary.averageScores[sec.id] ?? 0;
                  const pct =
                    sec.maxScore > 0 ? Math.min(100, Math.round((avg / sec.maxScore) * 100)) : 0;
                  return (
                    <div
                      key={sec.id}
                      className="rounded-lg border border-slate-200/80 bg-white px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11px] font-bold text-navy-900" title={sec.title}>
                          {sec.title}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-bold text-navy-950 tabular-nums">
                          {avg}/{sec.maxScore}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-navy-800 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {project.contestEntry?.submitted && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900">
                  <Trophy className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span className="font-bold">
                    {t('ส่งผลงานเข้าร่วมเวทีประกวดเรียบร้อยแล้ว', 'Submitted to Quality Contest')}
                  </span>
                  <span className="text-emerald-700 tabular-nums">
                    · {formatThaiDateTime(project.contestEntry.submittedAt, lang)}
                  </span>
                  {project.contestEntry.note && (
                    <span className="text-emerald-800">({project.contestEntry.note})</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* AI Summary */}
          {summaryText && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/35 p-4 space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>{t('บทสรุปเนื้อหาโครงการ (AI Summary)', 'Project Summary (AI)')}</span>
              </p>
              <p className="text-sm leading-relaxed text-slate-700">{summaryText}</p>
            </div>
          )}

          {/* Objectives & Expected Outcomes (if present) */}
          {(project.objectives?.trim() || project.expectedOutcomes?.trim()) && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {project.objectives?.trim() && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-1">
                  <p className="text-xs font-bold text-navy-900">
                    {t('วัตถุประสงค์โครงการ', 'Objectives')}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                    {project.objectives}
                  </p>
                </div>
              )}
              {project.expectedOutcomes?.trim() && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-1">
                  <p className="text-xs font-bold text-navy-900">
                    {t('ผลลัพธ์ที่คาดหวัง / ตัวชี้วัด', 'Expected Outcomes / KPIs')}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                    {project.expectedOutcomes}
                  </p>
                </div>
              )}
            </div>
          )}

          {hasDistinctAbstract && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-1">
              <p className="text-xs font-bold text-navy-900">
                {t('รายละเอียดบทคัดย่อเพิ่มเติม', 'Additional Abstract Details')}
              </p>
              <p className="text-xs leading-relaxed text-slate-700">{project.abstractText}</p>
            </div>
          )}

          {/* Presentation Schedule (only shown once scheduled) */}
          {project.finalAppointment && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                  <Calendar className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                  <span>{t('กำหนดการนำเสนอผลงาน (Step 4: Closed)', 'Presentation Schedule')}</span>
                </p>
                <button
                  type="button"
                  onClick={() => downloadAppointmentIcs(project, project.finalAppointment!)}
                  className={BTN.secondarySm}
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ปฏิทิน .ics', 'Calendar .ics')}</span>
                </button>
              </div>
              <div className="rounded-lg border border-slate-200/90 bg-white p-3 text-xs text-slate-700 space-y-1 tabular-nums">
                <p className="font-semibold text-navy-950">
                  {formatThaiDate(project.finalAppointment.date, lang)} ·{' '}
                  {project.finalAppointment.timeSlot}
                </p>
                <p className="text-slate-600">{project.finalAppointment.location}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Clean Versioned Documents History */}
      {activeTab === 'documents' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-navy-700" aria-hidden="true" />
              <h3 className="text-sm font-bold text-navy-950">
                {t('ไฟล์เอกสารและประวัติ Version', 'Documents & Version History')}
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {t('เรียงจากเวอร์ชันล่าสุดลงไปเวอร์ชันก่อนหน้า', 'Latest version first')}
            </span>
          </div>

          {stepSections.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              {t('ยังไม่มีไฟล์เอกสารแนบในโครงการนี้', 'No documents attached to this project yet')}
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {stepSections.map((section) => (
                <div key={section.step} className="space-y-2.5">
                  <h4 className="text-xs font-bold text-navy-900">{section.title}</h4>

                  <div className="space-y-3">
                    {section.versions.map((verGroup, vIdx) => {
                      const isLatest = vIdx === 0;
                      return (
                        <div
                          key={verGroup.versionLabel}
                          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                                  isLatest
                                    ? 'bg-navy-900 text-white'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {verGroup.versionLabel}
                              </span>
                              {isLatest && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  {t('เวอร์ชันล่าสุด', 'Latest')}
                                </span>
                              )}
                              {approvedWorkGroup?.versionLabel === verGroup.versionLabel && (
                                <span className="inline-flex items-center rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-bold text-navy-800 ring-1 ring-navy-200/70">
                                  {t('อนุมัติในขั้น STUDY', 'Approved in STUDY')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {verGroup.uploadedBy} · {formatThaiDateTime(verGroup.uploadedAt, lang)}
                            </p>
                          </div>

                          <ul className="divide-y divide-slate-100">
                            {verGroup.files.map((file) => (
                              <li
                                key={file.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-50/60"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                                    <FileText className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-bold text-navy-950 sm:text-sm">
                                      {file.fileName}
                                    </p>
                                    <p className="text-[11px] text-slate-500 tabular-nums">
                                      {file.fileType} · {formatFileSize(file.fileSizeBytes)}
                                    </p>
                                  </div>
                                </div>
                                {canAccessFiles && (
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewFile(file)}
                                      className={BTN.secondarySm}
                                    >
                                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void downloadProjectDocument(
                                          project,
                                          file,
                                          file.fileType === 'PDF',
                                        )
                                      }
                                      className={BTN.secondarySm}
                                    >
                                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{t('ดาวน์โหลด', 'Download')}</span>
                                    </button>
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Feedback */}
      {activeTab === 'feedback' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <h3 className="text-base font-bold text-navy-950">
              {t(
                'ข้อเสนอแนะจาก Admin และคณะกรรมการ (Comment / Coaching)',
                'Admin & Judge Feedback (Comment / Coaching)',
              )}
            </h3>
          </div>

          {project.comments.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              {t('ยังไม่มีข้อเสนอแนะจากผู้ตรวจสอบ', 'No feedback from reviewers yet')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {[...project.comments].reverse().map((cmt) => (
                <div
                  key={cmt.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy-950">{cmt.authorName}</span>
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {cmt.authorRole === 'judge' ? 'Judge' : 'Admin'} · Step {cmt.step}
                      </span>
                      {cmt.fileVersion && (
                        <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {cmt.fileVersion}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-400 tabular-nums">
                      {formatThaiDateTime(cmt.createdAt, lang)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800">{cmt.comment}</p>

                  {cmt.pageReferences && cmt.pageReferences.length > 0 && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
                        <BookOpen className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        <span>
                          {t('รายการแก้ไขระบุเลขหน้า PDF / สไลด์ PPT', 'Specific PDF Page / PPT Slide Revisions')}
                        </span>
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {cmt.pageReferences.map((ref) => (
                          <li key={ref.id} className="flex items-start gap-2">
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy-900">
                              {ref.targetType === 'page'
                                ? t(`หน้า ${ref.number}`, `Page ${ref.number}`)
                                : t(`สไลด์ ${ref.number}`, `Slide ${ref.number}`)}
                            </span>
                            <span className="pt-0.5 leading-relaxed">{ref.note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(() => {
                    const commentAttachments = cmt.attachmentFiles?.length
                      ? cmt.attachmentFiles
                      : cmt.attachmentFile
                        ? [cmt.attachmentFile]
                        : [];
                    if (commentAttachments.length === 0) return null;
                    return (
                      <div className="mt-3 space-y-2">
                        {commentAttachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText className="h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-navy-950">
                                  {att.fileName}
                                </p>
                                <p className="text-[11px] text-slate-400 tabular-nums">
                                  {t('ไฟล์ PDF แนบประกอบการพิจารณา', 'Annotated Feedback PDF')} ·{' '}
                                  {formatFileSize(att.fileSizeBytes)}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(att)}
                                className={BTN.secondarySm}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('เปิดดู', 'Preview')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void downloadProjectDocument(project, att, true)}
                                className={BTN.secondarySm}
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('ดาวน์โหลด', 'Download')}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Audit History */}
      {activeTab === 'history' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <h3 className="text-base font-bold text-navy-950">
              {t('ประวัติการดำเนินการและแก้ไขสถานะ', 'Activity & Status Audit History')}
            </h3>
          </div>

          <ol className="mt-4 divide-y divide-slate-100">
            {[...project.history].reverse().map((h) => (
              <li
                key={h.id}
                className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-navy-950">{h.action}</p>
                  <p className="text-xs text-slate-600">
                    {t('โดย', 'By')} {h.actorName} ({h.actorRole.toUpperCase()})
                    {h.note ? ` · ${h.note}` : ''}
                  </p>
                </div>
                <div className="shrink-0 text-left sm:text-right">
                  <p className="font-mono text-xs font-bold text-navy-800">{h.toStatus}</p>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {formatThaiDateTime(h.createdAt, lang)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <PdfPreviewModal
        project={project}
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
