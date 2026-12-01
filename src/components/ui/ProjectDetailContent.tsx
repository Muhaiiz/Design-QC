import {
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
  Phone,
  Sparkles,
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
  formatFileSize,
  formatThaiDate,
  formatThaiDateTime,
  getApprovedWorkGroup,
  getFinalDeliverableFiles,
  getProjectDepartmentMedal,
  getStepFileVersions,
} from '../../utils/workflowEngine';
import { PdfPreviewModal } from './PdfPreviewModal';
import { ProjectTimelineTracker } from './ProjectTimelineTracker';
import { MedalBadge, StatusBadge } from './StatusBadge';
import { WorkflowStepper } from './WorkflowStepper';
import { BTN } from './uiTokens';

type DetailTab = 'overview' | 'documents' | 'feedback' | 'history';

export function ProjectDetailContent({ project }: { project: QualityProject }) {
  const { lang, t } = useLanguage();
  const { projects, accounts, currentUser } = useQuality();
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  const canAccessFiles = canAccessProjectFiles(project, currentUser);
  const approvedWorkGroup = getApprovedWorkGroup(project);
  const finalDeliverables = getFinalDeliverableFiles(project);

  const assignedJudge = project.assignedJudgeId
    ? accounts.find((a) => a.id === project.assignedJudgeId) ?? null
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

  const deptMedal = getProjectDepartmentMedal(project, projects);

  const primaryActiveFile =
    finalDeliverables[0] ??
    approvedWorkGroup?.files[0] ??
    project.fullSubmissionFile ??
    project.abstractFile ??
    null;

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
      label: t('เอกสารและเวอร์ชัน', 'Documents & Versions'),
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
              {deptMedal.tier !== 'None' && (
                <MedalBadge tier={deptMedal.tier} closedCount={deptMedal.closedCount} />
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

        {/* 2-Column Contact Cards: Submitter (Left) & Assigned Judge Contact for User (Right) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Submitter Info */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
            <p className="text-xs font-semibold text-slate-500">
              {t('ผู้รับผิดชอบโครงการ (User)', 'Project Lead (Submitter)')}
            </p>
            <p className="mt-1 text-sm font-bold text-navy-950">{project.ownerName}</p>
            <p className="mt-0.5 text-xs text-slate-600">{project.department}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                <Phone className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {project.contactPhone || '-'}
              </span>
            </div>
          </div>

          {/* Judge Contact Box (for User to contact directly) */}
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
              {(assignedJudge || project.assignedJudgeName) && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                  {t('มอบหมายแล้ว', 'Assigned')}
                </span>
              )}
            </div>

            {assignedJudge || project.assignedJudgeName ? (
              <div className="mt-1">
                <p className="text-sm font-bold text-navy-950">
                  {assignedJudge?.name ?? project.assignedJudgeName}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {assignedJudge?.specialty
                    ? `${assignedJudge.specialty} · ${assignedJudge.department}`
                    : (assignedJudge?.department ?? t('ทีมพัฒนาคุณภาพ (Working Team)', 'Hospital Quality Working Team'))}
                </p>
                {assignedJudge && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                      <Phone className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      {t('โทร / ภายใน:', 'Tel / Ext:')} {assignedJudge.phone}
                    </span>
                    <a
                      href={`mailto:${assignedJudge.email}`}
                      className="inline-flex items-center gap-1.5 font-medium text-navy-800 underline-offset-2 hover:text-crimson-600 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>{assignedJudge.email}</span>
                    </a>
                  </div>
                )}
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

      {/* 4-Step PDCA Stepper */}
      <WorkflowStepper project={project} />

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

      {/* Tab 1: Clean Single-Card Project Overview */}
      {activeTab === 'overview' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 space-y-5">
          {/* AI Summary */}
          {summaryText && (
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span>{t('บทสรุปเนื้อหาโครงการ (AI Summary)', 'Project Summary (AI)')}</span>
              </p>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-700">
                {summaryText}
              </div>
            </div>
          )}

          {hasDistinctAbstract && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-500">
                {t('รายละเอียดบทคัดย่อเพิ่มเติม', 'Additional Abstract Details')}
              </p>
              <div className="rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed text-slate-700">
                {project.abstractText}
              </div>
            </div>
          )}

          {/* Current / Latest Deliverable File + Presentation Schedule in 1 Clean Grid */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 lg:grid-cols-2">
            {/* Active Document Box */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">
                  {t('ไฟล์เอกสารล่าสุดของโครงการ', 'Latest Project Document')}
                </p>
                {project.approvedWorkVersion && (
                  <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {t(`อนุมัติ: ${project.approvedWorkVersion}`, `Approved: ${project.approvedWorkVersion}`)}
                  </span>
                )}
              </div>

              {primaryActiveFile && canAccessFiles ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/90 bg-white p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {primaryActiveFile.versionLabel ?? 'v1'}
                        </span>
                        <p className="truncate text-xs font-bold text-navy-950">
                          {primaryActiveFile.fileName}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {primaryActiveFile.fileType} · {formatFileSize(primaryActiveFile.fileSizeBytes)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(primaryActiveFile)}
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
                          primaryActiveFile,
                          primaryActiveFile.fileType === 'PDF',
                        )
                      }
                      className={BTN.secondarySm}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ดาวน์โหลด', 'Download')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {t('ยังไม่มีไฟล์เอกสาร', 'No document attached yet')}
                </p>
              )}
            </div>

            {/* Presentation Schedule Box */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>{t('กำหนดการนำเสนอผลงาน (Step 4: Closed)', 'Presentation Schedule')}</span>
                </p>
                {project.finalAppointment && (
                  <button
                    type="button"
                    onClick={() => downloadAppointmentIcs(project, project.finalAppointment!)}
                    className={BTN.secondarySm}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ปฏิทิน .ics', 'Calendar .ics')}</span>
                  </button>
                )}
              </div>

              {project.finalAppointment ? (
                <div className="rounded-lg border border-slate-200/90 bg-white p-3 text-xs text-slate-700 space-y-1 tabular-nums">
                  <p className="font-semibold text-navy-950">
                    {formatThaiDate(project.finalAppointment.date, lang)} ·{' '}
                    {project.finalAppointment.timeSlot}
                  </p>
                  <p className="text-slate-600">{project.finalAppointment.location}</p>
                </div>
              ) : (
                <p className="pt-1 text-xs text-slate-500">
                  {t(
                    'จะกำหนดวัน-เวลานำเสนอเมื่อผลงานผ่านเข้าสู่ขั้นตอน CLOSED',
                    'Scheduled by Admin once the project reaches Step 4 (CLOSED).',
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Versioned Documents History */}
      {activeTab === 'documents' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-600" aria-hidden="true" />
              <h3 className="text-base font-bold text-navy-950">
                {t('ไฟล์เอกสารและประวัติ Version (ไม่ทับไฟล์เดิม)', 'Documents & Version History')}
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {t('เรียงจากเวอร์ชันล่าสุดลงไปเวอร์ชันก่อนหน้า', 'Ordered from latest version to previous versions')}
            </span>
          </div>

          {stepSections.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              {t('ยังไม่มีไฟล์เอกสารแนบในโครงการนี้', 'No documents attached to this project yet')}
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {stepSections.map((section) => (
                <div
                  key={section.step}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                    <span className="text-xs font-bold text-navy-950">{section.title}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 tabular-nums">
                      {t(`${section.versions.length} เวอร์ชัน`, `${section.versions.length} version(s)`)}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 bg-white">
                    {section.versions.map((verGroup, vIdx) => {
                      const isLatest = vIdx === 0;
                      const linkedComments = project.comments.filter(
                        (c) => c.fileVersion === verGroup.versionLabel,
                      );

                      return (
                        <div
                          key={verGroup.versionLabel}
                          className={`p-4 space-y-3 ${isLatest ? 'bg-white' : 'bg-slate-50/40'}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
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
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                                  {t('อนุมัติในขั้น STUDY', 'Approved in STUDY')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {t('ส่งโดย', 'Submitted by')}{' '}
                              <strong className="text-slate-700">{verGroup.uploadedBy}</strong> ·{' '}
                              {formatThaiDateTime(verGroup.uploadedAt, lang)}
                            </p>
                          </div>

                          <div className="space-y-2">
                            {verGroup.files.map((file) => (
                              <div
                                key={file.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-bold text-navy-950">
                                    {file.fileName}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                    {file.fileType} · {formatFileSize(file.fileSizeBytes)}
                                  </p>
                                </div>
                                {canAccessFiles && (
                                  <div className="flex shrink-0 items-center gap-2">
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
                              </div>
                            ))}
                          </div>

                          {linkedComments.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                              <p className="text-[11px] font-bold text-slate-700">
                                {t(
                                  `ข้อเสนอแนะของ ${verGroup.versionLabel}:`,
                                  `Feedback for ${verGroup.versionLabel}:`,
                                )}
                              </p>
                              {linkedComments.map((cmt) => (
                                <div key={cmt.id} className="text-xs text-slate-700 space-y-1">
                                  <p>
                                    <strong className="text-navy-950">{cmt.authorName}</strong> (
                                    {cmt.authorRole.toUpperCase()}): {cmt.comment}
                                  </p>
                                  {cmt.pageReferences && cmt.pageReferences.length > 0 && (
                                    <ul className="ml-3 list-disc space-y-0.5 text-slate-700">
                                      {cmt.pageReferences.map((ref) => (
                                        <li key={ref.id}>
                                          <span className="font-semibold text-navy-900">
                                            {ref.targetType === 'page'
                                              ? t(`PDF หน้า ${ref.number}`, `PDF Page ${ref.number}`)
                                              : t(`PPT สไลด์ ${ref.number}`, `PPT Slide ${ref.number}`)}
                                            :
                                          </span>{' '}
                                          {ref.note}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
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

                  {cmt.attachmentFile && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-navy-950">
                            {cmt.attachmentFile.fileName}
                          </p>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {t('ไฟล์ PDF แนบประกอบการพิจารณา', 'Annotated Feedback PDF')} ·{' '}
                            {formatFileSize(cmt.attachmentFile.fileSizeBytes)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(cmt.attachmentFile!)}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('เปิดดู', 'Preview')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void downloadProjectDocument(project, cmt.attachmentFile!, true)
                          }
                          className={BTN.primarySm}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('ดาวน์โหลด', 'Download')}</span>
                        </button>
                      </div>
                    </div>
                  )}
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
