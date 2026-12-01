import {
  AlertCircle,
  ArrowRight,
  Award,
  BookMarked,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnalyticsCharts } from '../components/ui/AnalyticsCharts';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { MedalBadge, StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { QualityProject } from '../types/quality';
import {
  canAdminCloseProject,
  canAdminReviewAbstract,
  canAdminReviewFinal,
  canAdminScheduleFinal,
  computeDashboardAnalytics,
  formatThaiDateTime,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, projects, accounts } = useQuality();
  const { lang, t } = useLanguage();

  const analytics = useMemo(() => computeDashboardAnalytics(projects), [projects]);

  const pendingAbstracts = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminReviewAbstract)),
    [projects],
  );
  const pendingFinalReview = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminReviewFinal)),
    [projects],
  );
  const pendingScheduling = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminScheduleFinal)),
    [projects],
  );
  const readyToClose = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminCloseProject)),
    [projects],
  );
  const activeUsers = useMemo(
    () => accounts.filter((a) => a.role === 'user' && a.active).length,
    [accounts],
  );
  const activeJudges = useMemo(
    () => accounts.filter((a) => a.role === 'judge' && a.active).length,
    [accounts],
  );

  const actionQueue = useMemo(() => {
    const items: {
      project: QualityProject;
      actionLabel: string;
      to: string;
      icon: typeof ClipboardCheck;
    }[] = [
      ...pendingAbstracts.map((project) => ({
        project,
        actionLabel: t('ตรวจสอบเอกสาร (PLAN)', 'Review Document (PLAN)'),
        to: '/admin/document-review',
        icon: ClipboardCheck,
      })),
      ...pendingFinalReview.map((project) => ({
        project,
        actionLabel: t('ตรวจเอกสารสุดท้าย (CLOSED)', 'Verify Final (CLOSED)'),
        to: '/admin/document-review',
        icon: FileCheck2,
      })),
      ...readyToClose.map((project) => ({
        project,
        actionLabel: t('ปิด Cycle โครงการ', 'Close Project Cycle'),
        to: `/admin/projects/${project.id}`,
        icon: CheckCircle2,
      })),
    ];
    return items
      .sort(
        (a, b) =>
          new Date(a.project.updatedAt).getTime() -
          new Date(b.project.updatedAt).getTime(),
      )
      .slice(0, 6);
  }, [pendingAbstracts, pendingFinalReview, readyToClose, t]);

  const totalPendingAdminCount =
    pendingAbstracts.length +
    pendingFinalReview.length +
    readyToClose.length;

  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 6),
    [projects],
  );

  const planCount = analytics.byStep.find((s) => s.step === 1)?.count ?? 0;
  const doCount = analytics.byStep.find((s) => s.step === 2)?.count ?? 0;
  const studyCount = analytics.byStep.find((s) => s.step === 3)?.count ?? 0;
  const closedStepCount = analytics.byStep.find((s) => s.step === 4)?.count ?? 0;

  const inProgressCount = projects.filter((p) => p.status !== 'Closed').length;

  const kpiCards = [
    {
      id: 'total',
      label: t('โครงการทั้งหมด', 'Total Projects'),
      value: analytics.total,
      icon: FolderKanban,
      iconBoxClass: 'bg-navy-50 text-navy-800',
      valueClass: 'text-navy-950',
    },
    {
      id: 'active',
      label: t('กำลังดำเนินการ', 'In Progress'),
      value: inProgressCount,
      icon: Clock,
      iconBoxClass: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
    },
    {
      id: 'pendingDoc',
      label: t('รอตรวจสอบเอกสาร', 'Pending Documents'),
      value: pendingAbstracts.length + pendingFinalReview.length,
      icon: ClipboardCheck,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
    },
    {
      id: 'pendingAssign',
      label: t('รอมอบหมายทีม', 'Awaiting Team'),
      value: pendingAbstracts.length,
      icon: Users,
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      valueClass: 'text-indigo-700',
    },
    {
      id: 'readyClose',
      label: t('รอปิด Cycle', 'Ready to Close'),
      value: readyToClose.length,
      icon: AlertCircle,
      iconBoxClass: 'bg-crimson-50 text-crimson-700',
      valueClass: 'text-crimson-600',
    },
    {
      id: 'closed',
      label: t('ปิด Cycle แล้ว', 'Closed Cycles'),
      value: analytics.closedCount,
      icon: BookMarked,
      iconBoxClass: 'bg-emerald-50 text-emerald-700',
      valueClass: 'text-emerald-700',
    },
  ];

  const stepCounters = [
    { step: 1, code: 'PLAN', label: t('โครงการในขั้น PLAN', 'In PLAN'), count: planCount },
    { step: 2, code: 'DO', label: t('โครงการในขั้น DO', 'In DO'), count: doCount },
    { step: 3, code: 'STUDY', label: t('โครงการในขั้น STUDY', 'In STUDY'), count: studyCount },
    { step: 4, code: 'CLOSED', label: t('โครงการในขั้น CLOSED', 'In CLOSED'), count: closedStepCount },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Minimalist Healthcare Page Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-crimson-600">
              {t('ผู้ดูแลระบบ (Admin)', 'Admin Workspace')} · {currentUser?.name}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
              <Users className="h-3 w-3 text-slate-500" aria-hidden="true" />
              {t(
                `ผู้ใช้ ${activeUsers} · Working Team ${activeJudges}`,
                `Users ${activeUsers} · Working Team ${activeJudges}`,
              )}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('แดชบอร์ดผู้ดูแลระบบ', 'Admin Dashboard')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'กำกับดูแลการตรวจสอบเอกสาร การมอบหมาย Working Team และติดตามสถานะโครงการทุก Cycle',
              'Oversee document verification, Working Team assignments, and project status across all cycles.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/document-review')}
            className={BTN.primary}
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t('ตรวจสอบเอกสาร', 'Document Review')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/export')}
            className={BTN.secondary}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Export Excel / CSV</span>
          </button>
        </div>
      </div>

      {/* 6 Minimal KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex min-h-[116px] flex-col justify-between rounded-2xl border border-slate-200/90 bg-white px-4 py-4 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">{card.label}</p>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.iconBoxClass}`}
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stepCounters.map((item) => (
          <div
            key={item.code}
            className="flex items-center justify-between rounded-2xl border border-navy-200/75 bg-white px-4 py-3.5 shadow-2xs"
          >
            <div>
              <span className="font-mono text-[11px] font-bold text-crimson-600">
                STEP {item.step}: {item.code}
              </span>
              <p className="mt-0.5 text-xs font-semibold text-slate-600">{item.label}</p>
            </div>
            <span className="font-mono text-2xl font-bold text-navy-950 tabular-nums">
              {item.count}
            </span>
          </div>
        ))}
      </div>

      {/* Live Project Tracker */}
      {projects.length > 0 && (
        <ProjectTimelineTracker projects={projects} viewerRole="admin" />
      )}

      {/* Admin Action Queue Strip */}
      {actionQueue.length > 0 && (
        <div className="rounded-2xl border border-crimson-200/80 bg-gradient-to-r from-crimson-50/80 via-white to-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-crimson-700">
              {t(
                `คิวงานที่รอ Admin ดำเนินการ (${totalPendingAdminCount} โครงการ)`,
                `Pending Admin Queue (${totalPendingAdminCount})`,
              )}
            </p>
          </div>

          <div className="mt-3 space-y-2.5">
            {actionQueue.map(({ project, actionLabel, to, icon: Icon }) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-navy-200/70 bg-white px-4 py-3 shadow-2xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                      {project.projectCode}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-navy-950">{project.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {project.ownerName} · {project.department}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${project.id}`)}
                    className={BTN.secondarySm}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('รายละเอียด', 'Details')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(to)}
                    className={BTN.primarySm}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{actionLabel}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Analytics Charts */}
      <AnalyticsCharts analytics={analytics} />

      {/* Department Medal Tiers (Auto-Updated on Closure) */}
      <div className={`${CARD_CLASS} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('เหรียญระดับขั้นของหน่วยงาน (อัปเดตอัตโนมัติ)', 'Department Medal Tiers (Auto-Updated)')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/repository')}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-navy-800 hover:text-crimson-600"
          >
            <span>{t('เปิดคลังผลงานคุณภาพ', 'Open Repository')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {analytics.departmentMedals.slice(0, 8).map((dept) => (
            <div
              key={dept.department}
              className="flex flex-col justify-between gap-2 rounded-xl border border-navy-200/70 bg-navy-50/35 p-3.5"
            >
              <div>
                <p className="truncate text-xs font-bold text-navy-950">{dept.department}</p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  {t(
                    `ปิดแล้ว ${dept.closedCount} / ทั้งหมด ${dept.totalCount}`,
                    `${dept.closedCount} closed / ${dept.totalCount} total`,
                  )}
                </p>
              </div>
              <div>
                <MedalBadge tier={dept.tier} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recently Updated Projects Table */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 bg-navy-50/35 px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('โครงการที่มีการอัปเดตล่าสุด', 'Recently Updated Projects')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/projects')}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-navy-800 transition-colors hover:text-crimson-600"
          >
            <span>{t(`ดูทั้งหมด (${projects.length})`, `View All (${projects.length})`)}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-200/80 bg-navy-50/75 text-xs font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('รหัสโครงการ', 'Code')}</th>
                <th className="px-4 py-3.5">
                  {t('ชื่อผลงานและหน่วยงาน', 'Project Title & Department')}
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('ขั้นตอน PDCA', 'PDCA Step')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('อัปเดตล่าสุด', 'Last Updated')}</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  {t('การดำเนินการ', 'Actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {recentProjects.map((project) => (
                <tr key={project.id} className="transition-colors hover:bg-navy-50/50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                      {project.projectCode}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-4">
                    <p className="line-clamp-1 font-bold text-navy-950">{project.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-navy-200/60">
                        {project.category}
                      </span>
                      <span className="truncate">{project.department}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <StepTextLabel step={project.currentStep} />
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <StatusBadge status={project.status} />
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatThaiDateTime(project.updatedAt, lang)}
                  </td>
                  <td className="px-4 py-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/projects/${project.id}`)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('รายละเอียด', 'Details')}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
