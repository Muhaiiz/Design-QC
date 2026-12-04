import {
  Award,
  BarChart3,
  BookMarked,
  FileSpreadsheet,
  FolderKanban,
  Trophy,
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
import { MedalBadge } from '../components/ui/StatusBadge';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { PdcaStep } from '../types/quality';
import {
  computeDashboardAnalytics,
  computeEvaluationSummary,
} from '../utils/workflowEngine';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, projects, evaluationConfig } = useQuality();
  const { t } = useLanguage();
  const [fiscalYearFilter, setFiscalYearFilter] = useState<FiscalYearFilter>('2569');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');

  const scopedProjects = useMemo(
    () => projects.filter((p) => matchesFiscalYear(p, fiscalYearFilter)),
    [projects, fiscalYearFilter],
  );

  const analytics = useMemo(() => computeDashboardAnalytics(scopedProjects), [scopedProjects]);

  const { contestEligibleCount, avgEvaluationScore, evaluatedCount } = useMemo(() => {
    let eligible = 0;
    let scoreSum = 0;
    let scoredCount = 0;

    for (const p of scopedProjects) {
      const summary = computeEvaluationSummary(p, evaluationConfig);
      if (!summary) continue;
      if (summary.contestEligible) eligible += 1;
      scoreSum += summary.averageTotalScore;
      scoredCount += 1;
    }

    return {
      contestEligibleCount: eligible,
      avgEvaluationScore: scoredCount > 0 ? Number((scoreSum / scoredCount).toFixed(1)) : 0,
      evaluatedCount: scoredCount,
    };
  }, [scopedProjects, evaluationConfig]);

  const sortedMedals = useMemo(
    () =>
      [...analytics.departmentMedals]
        .filter((d) => d.closedCount > 0)
        .sort((a, b) => b.closedCount - a.closedCount || b.totalCount - a.totalCount),
    [analytics.departmentMedals],
  );

  const kpiCards: DashboardKpiCard[] = [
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
      id: 'closed',
      label: t('ปิดโครงการแล้ว', 'Closed Projects'),
      value: analytics.closedCount,
      icon: BookMarked,
      iconBoxClass: 'bg-emerald-50 text-emerald-700',
      valueClass: 'text-emerald-700',
      onClick: () => navigate('/admin/history'),
    },
    {
      id: 'contestEligible',
      label: t('ผ่านเกณฑ์ส่งประกวด', 'Contest Eligible'),
      value: contestEligibleCount,
      icon: Award,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
      onClick: () => navigate('/admin/projects'),
    },
    {
      id: 'avgScore',
      label: t('คะแนนเฉลี่ยผลงาน', 'Avg. Evaluation Score'),
      value: avgEvaluationScore,
      sublabel:
        evaluatedCount > 0
          ? t(`จาก ${evaluatedCount} โครงการ`, `from ${evaluatedCount} evaluated`)
          : undefined,
      icon: BarChart3,
      iconBoxClass: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
    },
  ];

  return (
    <div className="space-y-4">
      <PageBackTop />
      {/* Compact Executive Analytics Header */}
      <div className="flex flex-col gap-3 border-b border-navy-200/70 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Admin Workspace')} · {currentUser?.name}
          </span>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-navy-950">
            {t('แดชบอร์ดสรุปผลและสถิติ', 'Analytics & Executive Dashboard')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {t(
              'ภาพรวมสถิติโครงการคุณภาพ อัตราความสำเร็จ PDCA ผลงานรายหน่วยงาน และผลคะแนนประเมิน',
              'Overview of quality project statistics, PDCA completion rate, department breakdown, and evaluation scores.',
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

      {/* 1. 4 Executive KPI Cards */}
      <DashboardOverviewCards
        cards={kpiCards}
        columnsClass="grid-cols-2 lg:grid-cols-4"
      />

      {/* 2. PDCA Progress & Completion Rate Gauge */}
      <PdcaTrendAndGaugeRow
        projects={scopedProjects}
        analytics={analytics}
        stepFilter={stepFilter}
        onSelectStep={setStepFilter}
        onViewTable={() => navigate('/admin/projects')}
        showBanner={false}
        showGauge={true}
      />

      {/* 3. Department & Category Breakdowns */}
      <DepartmentAndCategoryRow
        analytics={analytics}
        onFilterTerm={() => navigate('/admin/projects')}
      />

      {/* 4. Yearly Project Submissions Comparison */}
      <YearlyComparisonChart
        projects={projects}
        fiscalYearFilter={fiscalYearFilter}
        onSelectFiscalYear={setFiscalYearFilter}
      />

      {/* 5. Department Medals Leaderboard */}
      {sortedMedals.length > 0 && (
        <section className={`${CARD_CLASS} p-5`} aria-label="Department Medals Leaderboard">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">
                  {t('อันดับเหรียญรางวัลหน่วยงาน', 'Department Medal Leaderboard')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    'จัดอันดับตามจำนวนโครงการที่ปิด Cycle สำเร็จในช่วงเวลาที่เลือก',
                    'Ranked by closed projects within the selected fiscal year.',
                  )}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {sortedMedals.length} {t('หน่วยงาน', 'depts')}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedMedals.map((item, idx) => (
              <div
                key={item.department}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-navy-950">
                    <span className="mr-1.5 font-mono text-slate-400">#{idx + 1}</span>
                    {item.department}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {t(
                      `ปิดโครงการ ${item.closedCount} / ${item.totalCount} โครงการ`,
                      `${item.closedCount} / ${item.totalCount} closed`,
                    )}
                  </p>
                </div>
                <MedalBadge tier={item.tier} closedCount={item.closedCount} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
