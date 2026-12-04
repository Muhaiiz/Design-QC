import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardOverviewCards,
  DepartmentAndCategoryRow,
  matchesFiscalYear,
  PdcaTrendAndGaugeRow,
  YearlyComparisonChart,
  type DashboardKpiCard,
  type FiscalYearFilter,
} from '../components/dashboard/DashboardSections';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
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

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [fiscalYearFilter, setFiscalYearFilter] = useState<FiscalYearFilter>('2569');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');
  const [tableTerm, setTableTerm] = useState('');

  const scopedProjects = useMemo(
    () => projects.filter((p) => matchesFiscalYear(p, fiscalYearFilter)),
    [projects, fiscalYearFilter],
  );

  const analytics = useMemo(() => computeDashboardAnalytics(scopedProjects), [scopedProjects]);

  const pendingAbstracts = useMemo(
    () => sortQueueOldestFirst(scopedProjects.filter(canAdminReviewAbstract)),
    [scopedProjects],
  );
  const pendingFinalReview = useMemo(
    () => sortQueueOldestFirst(scopedProjects.filter(canAdminReviewFinal)),
    [scopedProjects],
  );
  const readyToClose = useMemo(
    () =>
      sortQueueOldestFirst(
        scopedProjects.filter((p) => canAdminCloseProject(p) && !canAdminReviewFinal(p)),
      ),
    [scopedProjects],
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
    const term = tableTerm.trim().toLowerCase();
    return [...scopedProjects]
      .filter((p) => {
        if (stepFilter !== 'all' && p.currentStep !== stepFilter) return false;
        if (!term) return true;
        return (
          p.projectCode.toLowerCase().includes(term) ||
          p.title.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          p.department.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);
  }, [scopedProjects, stepFilter, tableTerm]);

  const inProgressCount = scopedProjects.filter((p) => p.status !== 'Closed').length;

  const scrollToRecentTable = () => {
    document.getElementById('admin-recent-projects')?.scrollIntoView({ behavior: 'smooth' });
  };

  const kpiCards: DashboardKpiCard[] = [
    {
      id: 'total',
      label: t('โครงการทั้งหมด', 'Total Projects'),
      value: analytics.total,
      sublabel: t('ดูทั้งหมด', 'View all'),
      icon: FolderKanban,
      iconBoxClass: 'bg-navy-50 text-navy-800',
      valueClass: 'text-navy-950',
      onClick: () => navigate('/admin/projects'),
    },
    {
      id: 'active',
      label: t('กำลังดำเนินการ', 'In Progress'),
      value: inProgressCount,
      sublabel: 'PLAN · DO · STUDY',
      icon: Clock,
      iconBoxClass: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
      onClick: () => {
        setStepFilter('all');
        setTableTerm('');
        scrollToRecentTable();
      },
    },
    {
      id: 'pendingDoc',
      label: t('รอตรวจสอบเอกสาร', 'Pending Documents'),
      value: pendingAbstracts.length + pendingFinalReview.length,
      sublabel: t('ตรวจสอบเลย', 'Review'),
      icon: ClipboardCheck,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
      onClick: () => navigate('/admin/document-review'),
    },
    {
      id: 'pendingAssign',
      label: t('รอมอบหมายทีม', 'Awaiting Team'),
      value: pendingAbstracts.length,
      sublabel: t('จัดทีม', 'Assign'),
      icon: Users,
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      valueClass: 'text-indigo-700',
      onClick: () => navigate('/admin/working-team'),
    },
    {
      id: 'closed',
      label: t('ปิด Cycle แล้ว', 'Closed Cycles'),
      value: analytics.closedCount,
      sublabel: t('คลังผลงาน', 'Repository'),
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
    <div className="space-y-6">
      {/* Clean Minimalist Healthcare Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Admin Workspace')} · {currentUser?.name}
          </span>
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

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={fiscalYearFilter}
            onChange={(e) => setFiscalYearFilter(e.target.value as FiscalYearFilter)}
            aria-label={t('เลือกปีงบประมาณ', 'Select fiscal year')}
            className={`${SELECT_CLASS} h-10 py-1.5 text-xs font-semibold`}
          >
            <option value="2569">{t('ปีงบประมาณ 2569', 'FY 2569 (2026)')}</option>
            <option value="2568">{t('ปีงบประมาณ 2568', 'FY 2568 (2025)')}</option>
            <option value="2567">{t('ปีงบประมาณ 2567', 'FY 2567 (2024)')}</option>
            <option value="all">{t('ทุกปีงบประมาณ', 'All Fiscal Years')}</option>
          </select>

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

      {/* 5 Compact KPI Summary Cards */}
      <DashboardOverviewCards
        cards={kpiCards}
        columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      />

      {/* Live Project Tracker */}
      {scopedProjects.length > 0 && (
        <ProjectTimelineTracker projects={scopedProjects} viewerRole="admin" />
      )}

      {/* Admin Action Queue Strip */}
      {actionQueue.length > 0 && (
        <section className={`${CARD_CLASS} overflow-hidden border-crimson-200/80`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-crimson-100 bg-crimson-50/60 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-crimson-600" aria-hidden="true" />
              <h2 className="text-xs font-bold text-crimson-800">
                {t(
                  `คิวงานที่รอ Admin ดำเนินการ (${totalPendingAdminCount} โครงการ)`,
                  `Pending Admin Queue (${totalPendingAdminCount})`,
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/document-review')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-crimson-700 hover:text-crimson-800"
            >
              <span>{t('ดูทั้งหมด', 'View all')}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-navy-100 px-5">
            {visibleQueue.map(({ project, actionLabel, to, icon: Icon }) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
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
                    className="mt-1.5 block cursor-pointer text-left text-sm font-bold text-navy-950 hover:text-crimson-600 hover:underline"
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
                    className={BTN.primarySm}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{actionLabel}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Department & Category Breakdowns */}
      <DepartmentAndCategoryRow
        analytics={analytics}
        onFilterTerm={(term) => {
          setTableTerm(term);
          scrollToRecentTable();
        }}
      />

      {/* Yearly Project Submissions Comparison */}
      <YearlyComparisonChart
        projects={projects}
        fiscalYearFilter={fiscalYearFilter}
        onSelectFiscalYear={setFiscalYearFilter}
      />

      {/* PDCA Project Activity & Status */}
      <PdcaTrendAndGaugeRow
        projects={scopedProjects}
        analytics={analytics}
        stepFilter={stepFilter}
        onSelectStep={setStepFilter}
        onViewTable={scrollToRecentTable}
        showBanner={false}
        showGauge={false}
      />

      {/* Recently Updated Projects Table */}
      <div id="admin-recent-projects" className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 bg-navy-50/35 px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('โครงการที่มีการอัปเดตล่าสุด', 'Recently Updated Projects')}
            </h2>
            {(stepFilter !== 'all' || tableTerm) && (
              <button
                type="button"
                onClick={() => {
                  setStepFilter('all');
                  setTableTerm('');
                }}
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
          <table className="min-w-[960px] w-full text-left text-sm">
            <thead className="border-b border-navy-200/80 bg-navy-50/75 text-xs font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('รหัสโครงการ', 'Code')}</th>
                <th className="min-w-[280px] px-4 py-3.5 whitespace-nowrap">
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
                  <td className="min-w-[280px] max-w-[360px] px-4 py-4">
                    <p className="font-bold leading-snug text-navy-950">{project.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-navy-200/60">
                        {project.category}
                      </span>
                      <span>{project.department}</span>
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
