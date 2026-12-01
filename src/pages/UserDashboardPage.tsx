import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  FilePlus2,
  FolderKanban,
  Send,
  Upload,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { QualityProject } from '../types/quality';
import {
  canUserEditAbstract,
  canUserSubmitFinal,
  canUserSubmitFull,
  computeDashboardAnalytics,
  formatThaiDate,
  formatThaiDateTime,
  getProjectQueuePosition,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function UserDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();

  const scopedProjects = useMemo(() => {
    if (!currentUser) return [];
    return projects.filter((p) => p.ownerUserId === currentUser.id);
  }, [projects, currentUser]);

  const activeQueueProjects = useMemo(
    () => sortQueueOldestFirst(scopedProjects.filter((p) => p.status !== 'Closed')),
    [scopedProjects],
  );

  const resultProjects = useMemo(
    () =>
      [...scopedProjects.filter((p) => p.status === 'Closed')].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [scopedProjects],
  );

  const analytics = useMemo(() => computeDashboardAnalytics(scopedProjects), [scopedProjects]);

  const getPrimaryAction = (project: QualityProject) => {
    if (canUserEditAbstract(project)) {
      return {
        label:
          project.status === 'Draft'
            ? t('แก้ไข / ส่งแผนงาน', 'Edit / Submit Plan')
            : t('แก้ไขตามข้อเสนอแนะ', 'Revise per Feedback'),
        icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/edit`),
      };
    }
    if (canUserSubmitFull(project)) {
      return {
        label: t('ส่งผลงานฉบับเต็ม (DO)', 'Submit Full Work (DO)'),
        icon: <Upload className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/full-submission`),
      };
    }
    if (canUserSubmitFinal(project)) {
      return {
        label:
          project.status === 'Final Revision Required'
            ? t('แก้ไขเอกสาร (CLOSED)', 'Revise Final File')
            : t('ยืนยันไฟล์ฉบับสุดท้าย', 'Confirm Final File'),
        icon: <Send className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/final-submission`),
      };
    }
    return null;
  };

  const actionRequiredProjects = useMemo(
    () =>
      activeQueueProjects.filter(
        (p) => canUserEditAbstract(p) || canUserSubmitFull(p) || canUserSubmitFinal(p),
      ),
    [activeQueueProjects],
  );

  const kpiCards = [
    {
      id: 'all',
      label: t('โครงการทั้งหมด', 'Total Projects'),
      value: analytics.total,
      icon: FolderKanban,
      iconBoxClass: 'bg-navy-50 text-navy-800',
      valueClass: 'text-navy-950',
    },
    {
      id: 'active',
      label: t('กำลังดำเนินการ', 'In Progress'),
      value: activeQueueProjects.length,
      icon: Send,
      iconBoxClass: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
    },
    {
      id: 'pending',
      label: t('รอการตรวจสอบ', 'Pending Review'),
      value: analytics.pendingReviewCount,
      icon: Clock,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
    },
    {
      id: 'revision',
      label: t('ต้องปรับปรุง', 'Needs Revision'),
      value: analytics.revisionRequiredCount,
      icon: AlertCircle,
      iconBoxClass: 'bg-crimson-50 text-crimson-700',
      valueClass: 'text-crimson-600',
    },
    {
      id: 'closed',
      label: t('ปิด Cycle แล้ว', 'Closed Cycles'),
      value: analytics.closedCount,
      icon: CheckCircle2,
      iconBoxClass: 'bg-emerald-50 text-emerald-700',
      valueClass: 'text-emerald-700',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-crimson-600">
            {currentUser?.name} · {currentUser?.department}
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
            {t('แดชบอร์ดติดตามผลงานพัฒนาคุณภาพ', 'Quality Project Dashboard')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigate('/user/submit')}
          className={BTN.primary}
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>{t('ส่งแผนงานโครงการใหม่', 'Submit New Plan')}</span>
        </button>
      </div>

      {/* 5 Minimal KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex min-h-[120px] flex-col justify-between rounded-2xl border border-slate-200/90 bg-white px-4 py-4 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">{card.label}</p>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBoxClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className={`font-mono text-2xl font-bold leading-none tabular-nums ${card.valueClass}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Action Required Strip */}
      {actionRequiredProjects.length > 0 && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/45 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>
                {t(
                  `งานที่ต้องดำเนินการ (${actionRequiredProjects.length} โครงการ)`,
                  `Action Required (${actionRequiredProjects.length})`,
                )}
              </span>
            </p>
          </div>
          <div className="mt-3 space-y-2">
            {actionRequiredProjects.slice(0, 3).map((project) => {
              const primaryAction = getPrimaryAction(project);
              return (
                <div
                  key={project.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-crimson-600">
                        {project.projectCode}
                      </span>
                      <StatusBadge status={project.status} />
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold text-navy-950">
                      {project.title}
                    </p>
                  </div>
                  {primaryAction && (
                    <button
                      type="button"
                      onClick={primaryAction.onClick}
                      className={BTN.primarySm}
                    >
                      {primaryAction.icon}
                      <span>{primaryAction.label}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Project Tracker */}
      {scopedProjects.length > 0 && (
        <ProjectTimelineTracker projects={scopedProjects} viewerRole="user" />
      )}

      {/* Box 1 (Top): Active Queue & In-Progress Projects */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-navy-700" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('คิวดำเนินการและรอตรวจสอบ', 'Active Queue & In Progress')}
            </h2>
            <span className="rounded-full bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-700 tabular-nums">
              {activeQueueProjects.length}
            </span>
          </div>

          {scopedProjects.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/user/projects')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-crimson-600"
            >
              <span>{t('ดูโครงการทั้งหมด', 'View All')}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {activeQueueProjects.length === 0 ? (
          <div className="px-6 py-9 text-center">
            <p className="text-sm font-semibold text-navy-950">
              {t('ไม่มีโครงการที่ค้างอยู่ในคิวดำเนินการ', 'No active projects in queue')}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {t(
                'กดปุ่ม "ส่งแผนงานโครงการใหม่" ด้านบนเพื่อเริ่มต้นขั้นตอน PLAN',
                'Click "Submit New Plan" above to start Step 1 (PLAN).',
              )}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-navy-100">
            {activeQueueProjects.map((project) => {
              const action = getPrimaryAction(project);
              return (
                <div
                  key={project.id}
                  className="space-y-2.5 px-5 py-4 transition-colors hover:bg-navy-50/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {action && (
                        <span className="inline-flex items-center rounded-md bg-crimson-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          {t('รอคุณดำเนินการ', 'Action Needed')}
                        </span>
                      )}
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                        {project.projectCode}
                      </span>
                      <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy-800">
                        {project.category}
                      </span>
                      <StepTextLabel step={project.currentStep} />
                      <StatusBadge status={project.status} />
                    </div>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {formatThaiDateTime(project.updatedAt, lang)}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-navy-950">{project.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {project.department}
                        {project.assignedJudgeName ? ` · Judge: ${project.assignedJudgeName}` : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {action && (
                        <button
                          type="button"
                          onClick={action.onClick}
                          className={BTN.actionBlueSm}
                        >
                          {action.icon}
                          <span>{action.label}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(`/user/projects/${project.id}`)}
                        className={BTN.secondarySm}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('รายละเอียด', 'Details')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Box 2 (Bottom): Results & Closed Projects */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('ผลการพิจารณาและโครงการที่ปิดแล้ว', 'Results & Closed Projects')}
            </h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
              {resultProjects.length}
            </span>
          </div>
        </div>

        {resultProjects.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-xs text-slate-500">
              {t(
                'ยังไม่มีโครงการที่ปิดโครงการแล้ว (จะแสดงเมื่อโครงการผ่านครบทุกขั้นตอนและนัดนำเสนอเรียบร้อย)',
                'No closed projects yet. Completed projects will appear here.',
              )}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-navy-100">
            {resultProjects.map((project) => (
              <div
                key={project.id}
                className="space-y-2.5 px-5 py-4 transition-colors hover:bg-navy-50/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                      {project.projectCode}
                    </span>
                    <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy-800">
                      {project.category}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {formatThaiDateTime(project.updatedAt, lang)}
                  </span>
                </div>

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-navy-950">{project.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>
                        {project.department}
                        {project.assignedJudgeName ? ` · Judge: ${project.assignedJudgeName}` : ''}
                      </span>
                      {project.finalAppointment && (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('นัดนำเสนอ:', 'Presentation:')}{' '}
                            {formatThaiDate(project.finalAppointment.date, lang)} (
                            {project.finalAppointment.timeSlot} ·{' '}
                            {project.finalAppointment.location})
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/user/projects/${project.id}`)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('รายละเอียด', 'Details')}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
