import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FolderKanban,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { PdcaStep, QualityProject } from '../types/quality';
import {
  canAdminCloseProject,
  canAdminReviewAbstract,
  canAdminReviewFinal,
  computeDashboardAnalytics,
  formatThaiDateTime,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function AdminHomePage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');

  const analytics = useMemo(() => computeDashboardAnalytics(projects), [projects]);

  const pendingAbstracts = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminReviewAbstract)),
    [projects],
  );
  const pendingFinalReview = useMemo(
    () => sortQueueOldestFirst(projects.filter(canAdminReviewFinal)),
    [projects],
  );
  const readyToClose = useMemo(
    () =>
      sortQueueOldestFirst(
        projects.filter((p) => canAdminCloseProject(p) && !canAdminReviewFinal(p)),
      ),
    [projects],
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
        actionLabel: t('ตรวจสอบเอกสารแผนงาน', 'Review Plan Document'),
        to: `/admin/document-review/${project.id}`,
        icon: ClipboardCheck,
      })),
      ...pendingFinalReview.map((project) => ({
        project,
        actionLabel: t('ตรวจสอบและปิดโครงการ', 'Verify & Close Project'),
        to: `/admin/document-review/${project.id}`,
        icon: FileCheck2,
      })),
      ...readyToClose.map((project) => ({
        project,
        actionLabel: t('ปิด Cycle โครงการ', 'Close Project Cycle'),
        to: `/admin/projects/${project.id}`,
        icon: CheckCircle2,
      })),
    ];
    return items.sort(
      (a, b) =>
        new Date(a.project.updatedAt).getTime() -
        new Date(b.project.updatedAt).getTime(),
    );
  }, [pendingAbstracts, pendingFinalReview, readyToClose, t]);

  const visibleQueue = actionQueue.slice(0, 3);
  const totalPendingAdminCount =
    pendingAbstracts.length + pendingFinalReview.length + readyToClose.length;

  const recentProjects = useMemo(() => {
    return [...projects]
      .filter((p) => (stepFilter === 'all' ? true : p.currentStep === stepFilter))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 6);
  }, [projects, stepFilter]);

  const inProgressCount = projects.filter((p) => p.status !== 'Closed').length;

  const scrollToRecentTable = () => {
    document.getElementById('admin-home-recent-projects')?.scrollIntoView({ behavior: 'smooth' });
  };

  const kpiCards = [
    {
      id: 'total',
      label: t('โครงการทั้งหมด', 'Total Projects'),
      value: analytics.total,
      icon: FolderKanban,
      iconBoxClass: 'bg-navy-50 text-navy-800',
      valueClass: 'text-navy-950',
      onClick: () => navigate('/admin/projects'),
    },
    {
      id: 'active',
      label: t('กำลังดำเนินการ', 'In Progress'),
      value: inProgressCount,
      icon: Clock,
      iconBoxClass: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
      onClick: () => {
        setStepFilter('all');
        scrollToRecentTable();
      },
    },
    {
      id: 'pendingDoc',
      label: t('รอตรวจสอบเอกสาร', 'Pending Documents'),
      value: pendingAbstracts.length + pendingFinalReview.length,
      icon: ClipboardCheck,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
      onClick: () => navigate('/admin/document-review'),
    },
    {
      id: 'pendingAssign',
      label: t('รอมอบหมายทีม', 'Awaiting Team'),
      value: pendingAbstracts.length,
      icon: Users,
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      valueClass: 'text-indigo-700',
      onClick: () => navigate('/admin/working-team'),
    },
    {
      id: 'closed',
      label: t('ปิด Cycle แล้ว', 'Closed Cycles'),
      value: analytics.closedCount,
      icon: BookMarked,
      iconBoxClass: 'bg-emerald-50 text-emerald-700',
      valueClass: 'text-emerald-700',
      onClick: () => {
        setStepFilter(4);
        scrollToRecentTable();
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* Clean Compact Page Header (matches User & Judge Dashboard style) */}
      <div className="border-b border-navy-200/70 pb-3">
        <p className="text-xs font-semibold text-crimson-600">
          {t('ผู้ดูแลระบบ (Admin)', 'Admin Workspace')} · {currentUser?.name}
        </p>
        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
          {t('หน้าหลักผู้ดูแลระบบ', 'Admin Home')}
        </h1>
      </div>

      {/* 5 Minimal KPI Summary Cards (matches User & Judge style) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="flex min-h-[116px] cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white px-4 py-4 text-left shadow-2xs transition-colors hover:border-navy-300"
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
            </button>
          );
        })}
      </div>

      {/* Live Project Tracker */}
      {projects.length > 0 && (
        <ProjectTimelineTracker projects={projects} viewerRole="admin" />
      )}

      {/* Admin Action Queue Strip (matches User Action Required card style) */}
      {actionQueue.length > 0 && (
        <div className="rounded-2xl border border-amber-200/60 bg-amber-50/35 p-4 shadow-2xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>
                {t(
                  `คิวงานที่รอ Admin ดำเนินการ (${totalPendingAdminCount} โครงการ)`,
                  `Pending Admin Queue (${totalPendingAdminCount})`,
                )}
              </span>
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin/document-review')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-amber-900 hover:text-crimson-700"
            >
              <span>{t('ดูทั้งหมด', 'View all')}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {visibleQueue.map(({ project, actionLabel, to, icon: Icon }) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-navy-200/70 bg-white px-4 py-3 shadow-2xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                      {project.projectCode}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                    {(project.cycleNumber ?? 1) > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/80 bg-indigo-50/80 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {t(
                            `รอบที่ ${project.cycleNumber ?? 2}`,
                            `Cycle ${project.cycleNumber ?? 2}`,
                          )}
                        </span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${project.id}`)}
                    className="mt-1.5 block cursor-pointer truncate text-left text-sm font-bold text-navy-950 hover:text-crimson-600 hover:underline"
                  >
                    {project.title}
                  </button>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {project.ownerName} · {project.department}
                  </p>
                </div>

                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => navigate(to)}
                    className={BTN.actionBlueSm}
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

      {/* Recently Updated Projects Table */}
      <div id="admin-home-recent-projects" className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 bg-navy-50/35 px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('โครงการที่มีการอัปเดตล่าสุด', 'Recently Updated Projects')}
            </h2>
            {stepFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStepFilter('all')}
                className="cursor-pointer rounded-md border border-navy-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-navy-800 hover:bg-navy-50"
              >
                {t('ล้างตัวกรอง', 'Clear filter')}
              </button>
            )}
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
                <th className="px-4 py-3.5">{t('ชื่อผลงานและหน่วยงาน', 'Project Title & Department')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('ขั้นตอน PDCA', 'PDCA Step')}</th>
                <th className="px-4 py-3.5">{t('สถานะ', 'Status')}</th>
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
                  <td className="max-w-[320px] px-4 py-4">
                    <p className="truncate font-bold leading-snug text-navy-950" title={project.title}>
                      {project.title}
                    </p>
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
                  <td className="px-4 py-4">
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
