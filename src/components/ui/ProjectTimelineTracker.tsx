import {
  AlertTriangle,
  Award,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  Gavel,
  Send,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import type { QualityProject, UserRole, WorkflowStatus } from '../../types/quality';
import {
  formatThaiDateTime,
  getProjectQueuePosition,
  getStatusMeta,
} from '../../utils/workflowEngine';
import { StatusBadge } from './StatusBadge';
import { BTN, CARD_CLASS, SELECT_CLASS } from './uiTokens';

interface MilestoneStage {
  key: string;
  labelTh: string;
  labelEn: string;
  roleLabelTh: string;
  roleLabelEn: string;
  descriptionTh: string;
  descriptionEn: string;
  icon: typeof FileText;
}

const TRACKER_STAGES: MilestoneStage[] = [
  {
    key: 'plan_submit',
    labelTh: 'ส่งแผนงาน',
    labelEn: 'Submit Plan',
    roleLabelTh: 'User',
    roleLabelEn: 'User',
    descriptionTh: 'User ส่งแผนงานและยืนยันข้อมูลจาก AI',
    descriptionEn: 'User submits plan and confirms AI-extracted details',
    icon: FileText,
  },
  {
    key: 'admin_screen',
    labelTh: 'ตรวจสอบเอกสาร',
    labelEn: 'Verify Documents',
    roleLabelTh: 'Admin',
    roleLabelEn: 'Admin',
    descriptionTh: 'Admin ตรวจสอบและมอบหมาย Working Team',
    descriptionEn: 'Admin verifies documents and assigns Working Team',
    icon: ClipboardCheck,
  },
  {
    key: 'judge_plan',
    labelTh: 'พิจารณาแผนงาน',
    labelEn: 'Review Plan',
    roleLabelTh: 'Working Team',
    roleLabelEn: 'Working Team',
    descriptionTh: 'Working Team ตรวจสอบแผนงาน',
    descriptionEn: 'Working Team reviews the project plan',
    icon: Gavel,
  },
  {
    key: 'plan_sched_do',
    labelTh: 'ดำเนินงานและส่งผลงานฉบับเต็ม',
    labelEn: 'Execute & Full Submission',
    roleLabelTh: 'User',
    roleLabelEn: 'User',
    descriptionTh: 'User ดำเนินโครงการและส่งผลงาน',
    descriptionEn: 'User executes the project and submits full report',
    icon: CalendarCheck,
  },
  {
    key: 'judge_study',
    labelTh: 'ตรวจสอบและประเมินผลงาน (STUDY)',
    labelEn: 'Review & Score (STUDY)',
    roleLabelTh: 'Working Team',
    roleLabelEn: 'Working Team',
    descriptionTh: 'Working Team ตรวจสอบและประเมินคะแนน',
    descriptionEn: 'Working Team reviews and scores the submission',
    icon: FileCheck2,
  },
  {
    key: 'admin_closed',
    labelTh: 'ตรวจสอบความครบถ้วน (CLOSED)',
    labelEn: 'Completeness Check (CLOSED)',
    roleLabelTh: 'AI → Admin',
    roleLabelEn: 'AI → Admin',
    descriptionTh: 'AI ช่วยตรวจสอบและ Admin ตรวจเอกสาร',
    descriptionEn: 'AI assists verification and Admin reviews documents',
    icon: Send,
  },
  {
    key: 'closed',
    labelTh: 'ปิด Cycle',
    labelEn: 'Close Cycle',
    roleLabelTh: 'Admin',
    roleLabelEn: 'Admin',
    descriptionTh: 'Admin ปิด Cycle และจัดเก็บประวัติผลงาน',
    descriptionEn: 'Admin closes the cycle and archives project history',
    icon: Award,
  },
];

function getActiveStageIndex(status: WorkflowStatus): number {
  switch (status) {
    case 'Draft':
    case 'Abstract Revision Required':
      return 0;
    case 'Pending Admin Abstract':
      return 1;
    case 'Pending Judge Abstract':
      return 2;
    case 'Abstract Approved':
    case 'Planning Scheduled':
    case 'In Progress':
    case 'Detailed Revision Required':
    case 'Full Submission Revision Required':
      return 3;
    case 'Pending Admin Full Submission':
    case 'Pending Judge Detailed Review':
    case 'Judge Reviewing':
      return 4;
    case 'Final Submission':
    case 'Pending Judge Final Change Review':
    case 'Pending Admin Final Review':
    case 'Final Revision Required':
    case 'Final Approved':
    case 'Presentation Scheduled':
      return 5;
    case 'Closed':
      return 6;
    default:
      return 0;
  }
}

function getStageTimestamp(project: QualityProject, stageIndex: number): string | null {
  const findFirstHistory = (statuses: WorkflowStatus[]) =>
    project.history.find((h) => statuses.includes(h.toStatus))?.createdAt ?? null;

  switch (stageIndex) {
    case 0:
      return (
        findFirstHistory(['Pending Admin Abstract']) ??
        project.history[0]?.createdAt ??
        project.createdAt
      );
    case 1:
      return findFirstHistory(['Pending Judge Abstract', 'Abstract Approved']);
    case 2:
      return findFirstHistory(['Abstract Approved', 'Planning Scheduled', 'In Progress']);
    case 3:
      return (
        findFirstHistory(['Pending Judge Detailed Review', 'Pending Admin Full Submission']) ??
        project.planAppointment?.scheduledAt ??
        findFirstHistory(['In Progress'])
      );
    case 4:
      return findFirstHistory(['Final Submission']);
    case 5:
      return (
        findFirstHistory(['Presentation Scheduled', 'Final Approved', 'Pending Admin Final Review']) ??
        project.finalAppointment?.scheduledAt ??
        null
      );
    case 6:
      return project.closedAt ?? findFirstHistory(['Closed']);
    default:
      return null;
  }
}

function formatWaitingDuration(iso: string, lang: 'th' | 'en'): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  if (days > 0) {
    return lang === 'en'
      ? `${days}d ${hours > 0 ? `${hours}h` : ''}`.trim()
      : `${days} วัน${hours > 0 ? ` ${hours} ชม.` : ''}`;
  }
  if (totalHours > 0) {
    return lang === 'en' ? `${totalHours}h` : `${totalHours} ชม.`;
  }
  const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  return lang === 'en' ? `${mins}m` : `${mins} นาที`;
}

function getRoleHolderBadge(
  status: WorkflowStatus,
  responsibleRole: UserRole | 'completed',
  lang: 'th' | 'en',
) {
  const isRevision =
    status === 'Abstract Revision Required' ||
    status === 'Detailed Revision Required' ||
    status === 'Full Submission Revision Required' ||
    status === 'Final Revision Required';

  if (responsibleRole === 'completed') {
    return {
      text: lang === 'en' ? 'Completed (Closed)' : 'เสร็จสมบูรณ์ (Closed)',
      className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      isRevision: false,
    };
  }
  if (responsibleRole === 'admin') {
    return {
      text: lang === 'en' ? 'Current Step: Admin' : 'ผู้ดำเนินการปัจจุบัน: Admin (ศูนย์คุณภาพ)',
      className: 'border-amber-200 bg-amber-50 text-amber-800',
      isRevision: false,
    };
  }
  if (responsibleRole === 'judge') {
    return {
      text: lang === 'en' ? 'Current Step: Judge' : 'ผู้ดำเนินการปัจจุบัน: กรรมการ (Judge)',
      className: 'border-indigo-200 bg-indigo-50 text-indigo-800',
      isRevision: false,
    };
  }
  if (isRevision) {
    return {
      text: lang === 'en' ? 'Action Required: User (Revision)' : 'รอคุณแก้ไขเอกสารส่งกลับ',
      className: 'border-rose-200 bg-rose-50 text-rose-700',
      isRevision: true,
    };
  }
  return {
    text: lang === 'en' ? 'Current Step: User (Submitter)' : 'ถึงขั้นตอนของคุณดำเนินการต่อ',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    isRevision: false,
  };
}

export function ProjectTimelineTracker({
  projects,
  viewerRole,
  singleProjectMode = false,
}: {
  projects: QualityProject[];
  viewerRole: UserRole;
  singleProjectMode?: boolean;
}) {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects: allProjects } = useQuality();

  const sortedProjects = useMemo(() => {
    const isViewerTurn = (p: QualityProject) =>
      getStatusMeta(p.status).responsibleRole === viewerRole;

    const viewerQueue = [...projects.filter((p) => p.status !== 'Closed' && isViewerTurn(p))].sort(
      (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    );
    const otherActive = [...projects.filter((p) => p.status !== 'Closed' && !isViewerTurn(p))].sort(
      (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    );
    const closed = [...projects.filter((p) => p.status === 'Closed')].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    return [...viewerQueue, ...otherActive, ...closed];
  }, [projects, viewerRole]);

  const defaultProjectId = useMemo(
    () => sortedProjects[0]?.id ?? '',
    [sortedProjects],
  );

  const [selectedId, setSelectedId] = useState(defaultProjectId);

  useEffect(() => {
    setSelectedId(defaultProjectId);
  }, [defaultProjectId]);

  const project = sortedProjects.find((p) => p.id === selectedId) ?? sortedProjects[0];

  if (!project) return null;

  const activeStageIndex = getActiveStageIndex(project.status);
  const isClosed = project.status === 'Closed';
  const isRevision =
    project.status === 'Abstract Revision Required' ||
    project.status === 'Detailed Revision Required' ||
    project.status === 'Full Submission Revision Required' ||
    project.status === 'Final Revision Required';

  const handleOpenDetail = () => {
    if (viewerRole === 'admin') {
      navigate(`/admin/projects/${project.id}`);
      return;
    }
    if (viewerRole === 'judge') {
      if (project.status === 'Pending Judge Abstract') {
        navigate(`/judge/abstracts/${project.id}`);
      } else if (
        project.status === 'Pending Judge Detailed Review' ||
        project.status === 'Judge Reviewing' ||
        project.status === 'Pending Judge Final Change Review'
      ) {
        navigate(`/judge/full-reviews/${project.id}`);
      } else {
        navigate('/judge/history');
      }
      return;
    }
    navigate(`/user/projects/${project.id}`);
  };

  return (
    <section
      className={
        singleProjectMode
          ? 'rounded-xl border border-slate-200/80 bg-slate-50/50 px-3 py-3.5'
          : `${CARD_CLASS} p-4 sm:px-5 sm:py-4 space-y-3.5`
      }
    >
      {/* Header Row: Clean Single-Line Title + Status/Queue + Project Selector */}
      {!singleProjectMode && (
        <div className="flex flex-col gap-2.5 border-b border-navy-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-navy-950">
              {t('ติดตามสถานะโครงการ', 'Project Status Tracker')}
            </h2>
            <StatusBadge status={project.status} />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={project.id}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label={t('เลือกโครงการเพื่อติดตามสถานะ', 'Select project to track')}
              className={`${SELECT_CLASS} max-w-[300px] py-1.5 text-xs font-semibold`}
            >
              {sortedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} · {p.title.slice(0, 42)}
                  {p.title.length > 42 ? '...' : ''}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleOpenDetail} className={BTN.secondarySm}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('เปิดโครงการ', 'Open')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Shopee-style Circular Milestone Timeline */}
      <div className="overflow-x-auto pb-0.5">
        <div className={singleProjectMode ? 'min-w-[640px] px-1 pt-0.5' : 'min-w-[740px] px-2 pt-2'}>
          <div className="grid grid-cols-7 items-start">
            {TRACKER_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isCompleted = isClosed ? true : idx < activeStageIndex;
              const isCurrent = !isClosed && idx === activeStageIndex;
              const isFinalFilled = isClosed && idx === TRACKER_STAGES.length - 1;
              const timestamp =
                isCompleted || isCurrent || isFinalFilled
                  ? getStageTimestamp(project, idx)
                  : null;

              const leftLineGreen = idx > 0 && (isClosed || idx <= activeStageIndex);
              const rightLineGreen =
                idx < TRACKER_STAGES.length - 1 && (isClosed || idx < activeStageIndex);

              const circleClass = isFinalFilled
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                : isCurrent
                  ? isRevision
                    ? 'border-rose-600 bg-rose-600 text-white ring-4 ring-rose-100'
                    : 'border-emerald-600 bg-emerald-600 text-white ring-4 ring-emerald-100'
                  : isCompleted
                    ? 'border-emerald-500 bg-white text-emerald-600'
                    : 'border-slate-300 bg-white text-slate-400';

              const stageDescription =
                lang === 'en' ? stage.descriptionEn : stage.descriptionTh;

              return (
                <div
                  key={stage.key}
                  title={stageDescription}
                  className="relative flex flex-col items-center text-center"
                >
                  {/* Connecting Line + Circle Row */}
                  <div className="relative flex w-full items-center justify-center">
                    {/* Left Connector */}
                    {idx > 0 && (
                      <div
                        aria-hidden="true"
                        className={`absolute left-0 right-1/2 top-1/2 h-[3px] -translate-y-1/2 ${
                          leftLineGreen ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                    )}
                    {/* Right Connector */}
                    {idx < TRACKER_STAGES.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`absolute left-1/2 right-0 top-1/2 h-[3px] -translate-y-1/2 ${
                          rightLineGreen ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                    )}

                    {/* Milestone Circle */}
                    <div
                      className={`relative z-10 flex items-center justify-center rounded-full border-2 transition-all ${
                        singleProjectMode ? 'h-8 w-8' : 'h-9 w-9'
                      } ${circleClass}`}
                    >
                      {isCompleted && !isCurrent ? (
                        <CheckCircle2
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      ) : (
                        <Icon
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>

                  {/* Labels & Timestamp Below Circle */}
                  <div className={singleProjectMode ? 'mt-1.5 px-1 space-y-0.5' : 'mt-2 px-1 space-y-0.5'}>
                    <p
                      className={`font-bold leading-snug ${
                        singleProjectMode ? 'text-[11px]' : 'text-xs'
                      } ${
                        isCurrent
                          ? isRevision
                            ? 'text-rose-700'
                            : 'text-emerald-700'
                          : isCompleted || isFinalFilled
                            ? 'text-navy-950'
                            : 'text-slate-400'
                      }`}
                    >
                      {idx + 1}. {lang === 'en' ? stage.labelEn : stage.labelTh}
                    </p>

                    <span
                      className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isCurrent
                          ? isRevision
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                          : isCompleted || isFinalFilled
                            ? 'bg-navy-50 text-navy-700'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {lang === 'en' ? stage.roleLabelEn : stage.roleLabelTh}
                    </span>

                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {timestamp
                        ? formatThaiDateTime(timestamp, lang)
                        : isCurrent
                          ? t('กำลังดำเนินการ', 'In progress')
                          : t('รอดำเนินการ', 'Pending')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Stage Description */}
      {(() => {
        const activeStage = TRACKER_STAGES[activeStageIndex];
        if (!activeStage) return null;
        return (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <span className="font-semibold text-navy-900">
              {activeStageIndex + 1}. {lang === 'en' ? activeStage.labelEn : activeStage.labelTh}
            </span>
            <span className="text-slate-400">—</span>
            <span>{lang === 'en' ? activeStage.descriptionEn : activeStage.descriptionTh}</span>
          </div>
        );
      })()}
    </section>
  );
}
