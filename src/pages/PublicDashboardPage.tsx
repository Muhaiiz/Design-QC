import {
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FolderKanban,
  Home,
  Layers,
  LogIn,
  PlayCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardOverviewCards,
  ProjectManagementTable,
  type DashboardKpiCard,
} from '../components/dashboard/DashboardSections';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { BTN, CARD_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { PdcaStep, QualityProject } from '../types/quality';
import {
  canAdminReviewAbstract,
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  canUserEditAbstract,
  canUserSubmitFinal,
  canUserSubmitFull,
  computeDashboardAnalytics,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

type FiscalYearFilter = 'all' | '2569' | '2568' | '2567';

function matchesFiscalYear(project: QualityProject, fiscalYear: FiscalYearFilter): boolean {
  if (fiscalYear === 'all') return true;
  if (project.projectCode.includes(`-${fiscalYear}-`)) return true;
  const createdYearBe = String(new Date(project.createdAt).getFullYear() + 543);
  return createdYearBe === fiscalYear;
}

export function PublicDashboardPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects } = useQuality();

  const [fiscalYearFilter, setFiscalYearFilter] = useState<FiscalYearFilter>('2569');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');

  const roleScopedProjects = useMemo(() => {
    if (!currentUser) {
      return projects.filter((p) => p.status === 'Closed');
    }
    if (currentUser.role === 'admin') {
      return projects;
    }
    if (currentUser.role === 'judge') {
      return projects.filter((p) => isProjectAssignedToJudge(p, currentUser.id));
    }
    return projects.filter((p) => p.ownerUserId === currentUser.id);
  }, [currentUser, projects]);

  const periodFilteredProjects = useMemo(
    () => roleScopedProjects.filter((p) => matchesFiscalYear(p, fiscalYearFilter)),
    [roleScopedProjects, fiscalYearFilter],
  );

  const metricSourceProjects = useMemo(
    () =>
      currentUser
        ? periodFilteredProjects
        : projects.filter((p) => matchesFiscalYear(p, fiscalYearFilter)),
    [currentUser, periodFilteredProjects, projects, fiscalYearFilter],
  );

  const analytics = useMemo(
    () => computeDashboardAnalytics(metricSourceProjects),
    [metricSourceProjects],
  );

  const activeInProgressCount = useMemo(
    () =>
      metricSourceProjects.filter(
        (p) => p.status !== 'Closed' && p.status !== 'Draft',
      ).length,
    [metricSourceProjects],
  );

  const completionPct = useMemo(() => {
    if (analytics.total === 0) return 0;
    return Number(((analytics.closedCount / analytics.total) * 100).toFixed(1));
  }, [analytics.total, analytics.closedCount]);

  // Yearly comparison across fiscal years (2567, 2568, 2569) from real project data
  const yearlyComparison = useMemo(() => {
    const source = currentUser ? roleScopedProjects : projects;
    const years: Array<'2567' | '2568' | '2569'> = ['2567', '2568', '2569'];
    const rows = years.map((year) => {
      const items = source.filter((p) => matchesFiscalYear(p, year));
      const closed = items.filter((p) => p.status === 'Closed').length;
      return {
        year,
        total: items.length,
        closed,
      };
    });
    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    return { rows, maxTotal };
  }, [currentUser, roleScopedProjects, projects]);

  const trendSeries = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; count: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(lang === 'en' ? 'en-US' : 'th-TH', {
        month: 'short',
      });
      months.push({ key, label, count: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const p of metricSourceProjects) {
      const d = new Date(p.updatedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) bucket.count += 1;
    }
    return months;
  }, [metricSourceProjects, lang]);

  const chartGeometry = useMemo(() => {
    const width = 460;
    const height = 150;
    const padX = 24;
    const padY = 18;
    const maxVal = Math.max(4, ...trendSeries.map((m) => m.count));

    const pts = trendSeries.map((m, idx) => {
      const x =
        trendSeries.length === 1
          ? width / 2
          : padX + (idx / (trendSeries.length - 1)) * (width - padX * 2);
      const y = height - padY - (m.count / maxVal) * (height - padY * 2);
      return { x, y, ...m };
    });

    if (pts.length === 0) {
      return { width, height, linePath: '', areaPath: '', pts: [] };
    }

    let linePath = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const last = pts[pts.length - 1];
    const first = pts[0];
    const areaPath = `${linePath} L ${last.x} ${height - padY} L ${first.x} ${height - padY} Z`;

    return { width, height, linePath, areaPath, pts };
  }, [trendSeries]);

  const scrollToTable = () => {
    document
      .getElementById('dashboard-project-table')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const getDetailPath = (project: QualityProject) => {
    if (!currentUser) return `/projects/${project.id}`;
    if (currentUser.role === 'admin') return `/admin/projects/${project.id}`;
    if (currentUser.role === 'judge') {
      return project.currentStep >= 3
        ? `/judge/full-reviews/${project.id}`
        : `/judge/abstracts/${project.id}`;
    }
    return `/user/projects/${project.id}`;
  };

  const getPrimaryAction = (project: QualityProject) => {
    if (!currentUser) return null;
    if (currentUser.role === 'user') {
      if (canUserEditAbstract(project)) {
        return {
          label:
            project.status === 'Draft'
              ? t('ส่งแผนงาน', 'Submit Plan')
              : t('แก้ไขตามข้อเสนอแนะ', 'Revise'),
          onClick: () => navigate(`/user/projects/${project.id}/edit`),
        };
      }
      if (canUserSubmitFull(project)) {
        return {
          label: t('ส่งฉบับเต็ม (DO)', 'Submit Full'),
          onClick: () => navigate(`/user/projects/${project.id}/full-submission`),
        };
      }
      if (canUserSubmitFinal(project)) {
        return {
          label: t('ยืนยันไฟล์สุดท้าย', 'Confirm Final'),
          onClick: () => navigate(`/user/projects/${project.id}/final-submission`),
        };
      }
    }
    if (currentUser.role === 'judge') {
      if (canJudgeReviewAbstract(project)) {
        return {
          label: t('พิจารณาแผนงาน', 'Review Plan'),
          onClick: () => navigate(`/judge/abstracts/${project.id}`),
        };
      }
      if (canJudgeReviewFull(project) || canJudgeReviewFinalChange(project)) {
        return {
          label: t('ตรวจผลงาน', 'Review Work'),
          onClick: () => navigate(`/judge/full-reviews/${project.id}`),
        };
      }
    }
    return null;
  };

  const kpiCards: DashboardKpiCard[] = useMemo(() => {
    if (currentUser?.role === 'judge') {
      const pendingPlan = metricSourceProjects.filter(canJudgeReviewAbstract).length;
      const pendingStudy = metricSourceProjects.filter(
        (p) => canJudgeReviewFull(p) || canJudgeReviewFinalChange(p),
      ).length;
      return [
        {
          id: 'assigned',
          label: t('โครงการที่ได้รับมอบหมาย', 'Assigned Projects'),
          value: analytics.total,
          sublabel: t('ทั้งหมดในสิทธิ์', 'In scope'),
          icon: FolderKanban,
          iconBoxClass: 'bg-navy-50 text-navy-800',
          valueClass: 'text-navy-950',
          onClick: () => {
            setStepFilter('all');
            setStatusFilter('all');
            scrollToTable();
          },
        },
        {
          id: 'pending-plan',
          label: t('รอตรวจสอบแผนงาน', 'Pending Plans'),
          value: pendingPlan,
          sublabel: 'Step 1 · PLAN',
          icon: ClipboardCheck,
          iconBoxClass: 'bg-amber-50 text-amber-600',
          valueClass: 'text-amber-700',
          onClick: () => navigate('/judge/abstracts'),
        },
        {
          id: 'pending-study',
          label: t('กำลังพิจารณาฉบับเต็ม', 'Pending Full Review'),
          value: pendingStudy,
          sublabel: 'Step 3 · STUDY',
          icon: Award,
          iconBoxClass: 'bg-blue-50 text-blue-600',
          valueClass: 'text-blue-700',
          onClick: () => navigate('/judge/full-reviews'),
        },
        {
          id: 'closed',
          label: t('โครงการที่ปิดแล้ว', 'Closed Projects'),
          value: analytics.closedCount,
          sublabel: `${completionPct}%`,
          icon: CheckCircle2,
          iconBoxClass: 'bg-emerald-50 text-emerald-600',
          valueClass: 'text-emerald-700',
          onClick: () => navigate('/judge/history'),
        },
      ];
    }

    if (currentUser?.role === 'admin') {
      const pendingAssign = metricSourceProjects.filter(canAdminReviewAbstract).length;
      return [
        {
          id: 'total',
          label: t('โครงการทั้งหมดในระบบ', 'Total Projects'),
          value: analytics.total,
          sublabel: t('ดูทั้งหมด', 'View all'),
          icon: FolderKanban,
          iconBoxClass: 'bg-navy-50 text-navy-800',
          valueClass: 'text-navy-950',
          onClick: () => navigate('/admin/projects'),
        },
        {
          id: 'pending-assign',
          label: t('รอมอบหมาย Working Team', 'Pending Assignment'),
          value: pendingAssign,
          sublabel: t('จัดการคิว', 'Assign now'),
          icon: ClipboardCheck,
          iconBoxClass: 'bg-amber-50 text-amber-600',
          valueClass: 'text-amber-700',
          onClick: () => navigate('/admin/abstract-review'),
        },
        {
          id: 'in-progress',
          label: t('กำลังดำเนินการ / พิจารณา', 'In Progress'),
          value: activeInProgressCount,
          sublabel: t('กรองตาราง', 'Filter'),
          icon: PlayCircle,
          iconBoxClass: 'bg-blue-50 text-blue-600',
          valueClass: 'text-blue-700',
          onClick: () => {
            setStepFilter(2);
            scrollToTable();
          },
        },
        {
          id: 'closed',
          label: t('ปิดโครงการแล้ว', 'Closed Projects'),
          value: analytics.closedCount,
          sublabel: `${completionPct}%`,
          icon: CheckCircle2,
          iconBoxClass: 'bg-emerald-50 text-emerald-600',
          valueClass: 'text-emerald-700',
          onClick: () => {
            setStepFilter(4);
            setStatusFilter('Closed');
            scrollToTable();
          },
        },
      ];
    }

    return [
      {
        id: 'total',
        label: currentUser
          ? t('โครงการของตนเองทั้งหมด', 'My Total Projects')
          : t('โครงการทั้งหมดในระบบ', 'Total Quality Projects'),
        value: analytics.total,
        sublabel: currentUser ? t('ดูทั้งหมด', 'View all') : t('เช็คสถานะ', 'Check status'),
        icon: FolderKanban,
        iconBoxClass: 'bg-navy-50 text-navy-800',
        valueClass: 'text-navy-950',
        onClick: () => navigate(currentUser ? '/user/projects' : '/status'),
      },
      {
        id: 'in-progress',
        label: t('กำลังดำเนินการ', 'In Progress'),
        value: activeInProgressCount,
        sublabel: 'PLAN · DO · STUDY',
        icon: PlayCircle,
        iconBoxClass: 'bg-blue-50 text-blue-600',
        valueClass: 'text-blue-700',
        onClick: () => {
          if (currentUser) {
            setStepFilter(2);
            scrollToTable();
          } else {
            navigate('/status');
          }
        },
      },
      {
        id: 'pending',
        label: t('รอการพิจารณา', 'Pending Review'),
        value: analytics.pendingReviewCount,
        sublabel:
          analytics.revisionRequiredCount > 0
            ? t(`แก้ไข ${analytics.revisionRequiredCount}`, `${analytics.revisionRequiredCount} revision`)
            : t('อยู่ระหว่างตรวจ', 'Under review'),
        icon: Clock,
        iconBoxClass: 'bg-amber-50 text-amber-600',
        valueClass: 'text-amber-700',
        onClick: () => (currentUser ? scrollToTable() : navigate('/status')),
      },
      {
        id: 'closed',
        label: t('ปิดโครงการแล้ว', 'Closed Projects'),
        value: analytics.closedCount,
        sublabel: `${completionPct}%`,
        icon: CheckCircle2,
        iconBoxClass: 'bg-emerald-50 text-emerald-600',
        valueClass: 'text-emerald-700',
        onClick: () => {
          setStepFilter(4);
          setStatusFilter('Closed');
          scrollToTable();
        },
      },
    ];
  }, [
    currentUser,
    metricSourceProjects,
    analytics,
    activeInProgressCount,
    completionPct,
    navigate,
    t,
  ]);

  const primaryCta = useMemo(() => {
    if (!currentUser) {
      return {
        label: t('เข้าสู่ระบบส่งผลงาน', 'Sign In to Submit'),
        onClick: () => navigate('/login'),
        icon: LogIn,
      };
    }
    if (currentUser.role === 'admin') {
      return {
        label: t('จัดการผลงานทั้งหมด', 'Manage All Projects'),
        onClick: () => navigate('/admin/projects'),
        icon: FolderKanban,
      };
    }
    if (currentUser.role === 'judge') {
      return {
        label: t('เปิดคิวพิจารณาผลงาน', 'Open Review Queue'),
        onClick: () => navigate('/judge/abstracts'),
        icon: ClipboardCheck,
      };
    }
    return {
      label: t('ส่งแผนงานโครงการใหม่', 'Submit New Plan'),
      onClick: () => navigate('/user/submit'),
      icon: FilePlus2,
    };
  }, [currentUser, navigate, t]);

  const gaugeRadius = 74;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference * (1 - completionPct / 100);

  const pdcaQuickTiles: Array<{
    step: PdcaStep;
    code: string;
    label: string;
    count: number;
    dotClass: string;
  }> = [
    {
      step: 1,
      code: 'PLAN',
      label: t('รอพิจารณาแผนงาน', 'Plan Review'),
      count: analytics.byStep.find((s) => s.step === 1)?.count ?? 0,
      dotClass: 'bg-amber-500',
    },
    {
      step: 2,
      code: 'DO',
      label: t('กำลังดำเนินโครงการ', 'In Execution'),
      count: analytics.byStep.find((s) => s.step === 2)?.count ?? 0,
      dotClass: 'bg-blue-600',
    },
    {
      step: 3,
      code: 'STUDY',
      label: t('อยู่ระหว่างประเมิน', 'Evaluation'),
      count: analytics.byStep.find((s) => s.step === 3)?.count ?? 0,
      dotClass: 'bg-indigo-600',
    },
    {
      step: 4,
      code: 'CLOSED',
      label: t('ปิดโครงการแล้ว', 'Closed'),
      count: analytics.byStep.find((s) => s.step === 4)?.count ?? 0,
      dotClass: 'bg-emerald-600',
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      <PublicNavbar active="dashboard" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Website-Aligned Minimal Healthcare Dashboard Header */}
          <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-[0_6px_16px_-6px_rgba(9,24,48,0.45)]">
                <Home className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-crimson-600">
                  {t('ศูนย์พัฒนาคุณภาพโรงพยาบาล · PDCA Quality Center', 'Hospital Quality Center · PDCA Overview')}
                </p>
                <h1 className="mt-0.5 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
                  {t('แดชบอร์ดภาพรวมผลงานคุณภาพ', 'Quality Center Dashboard')}
                </h1>
              </div>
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
            </div>
          </div>

          {/* Main Dashboard Content */}
          <div className="space-y-6">
            {/* Section 1: Summary KPI Cards */}
            <DashboardOverviewCards
              cards={kpiCards}
              columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            />

            {/* Section 2: Middle 2-Column Layout */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: PDCA Status & Smooth Trend Chart */}
              <section className={`flex flex-col justify-between ${CARD_CLASS} p-5 lg:col-span-7`}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-navy-950">
                        {t('ภาพรวมสถานะโครงการตามวงจร PDCA', 'PDCA Project Activity & Status')}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {t(
                          'แนวโน้มโครงการที่มีการอัปเดตและสัดส่วนในแต่ละขั้นตอน',
                          'Project updates over time and breakdown across PDCA stages',
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={scrollToTable}
                      className={BTN.secondarySm}
                    >
                      {t('ดูรายการทั้งหมด', 'View Table')}
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                        <TrendingUp className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          {t('โครงการรวมในช่วงที่เลือก', 'Projects in Scope')}
                        </p>
                        <p className="font-mono text-2xl font-bold text-navy-950 tabular-nums">
                          {analytics.total}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold tabular-nums">
                      <span className="text-emerald-700">
                        ↑ {t('ปิดแล้ว', 'Closed')} {analytics.closedCount}
                      </span>
                      <span className="text-amber-700">
                        • {t('รอพิจารณา', 'Pending')} {analytics.pendingReviewCount}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 w-full overflow-hidden">
                    <svg
                      viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                      className="h-40 w-full"
                      role="img"
                      aria-label={t('กราฟแนวโน้มโครงการรายเดือน', 'Monthly project trend chart')}
                    >
                      <defs>
                        <linearGradient id="qcTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1A3664" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#1A3664" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {[0.25, 0.5, 0.75].map((ratio) => (
                        <line
                          key={ratio}
                          x1="20"
                          x2={chartGeometry.width - 20}
                          y1={chartGeometry.height * ratio}
                          y2={chartGeometry.height * ratio}
                          stroke="#E6EEF8"
                          strokeDasharray="4 4"
                        />
                      ))}
                      {chartGeometry.areaPath && (
                        <path d={chartGeometry.areaPath} fill="url(#qcTrendFill)" />
                      )}
                      {chartGeometry.linePath && (
                        <path
                          d={chartGeometry.linePath}
                          fill="none"
                          stroke="#0F2547"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                      )}
                      {chartGeometry.pts.map((pt) => (
                        <circle
                          key={pt.key}
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill="#FFFFFF"
                          stroke="#DC2626"
                          strokeWidth="2.5"
                        />
                      ))}
                    </svg>

                    <div className="mt-1 flex items-center justify-between px-4 text-[11px] font-semibold text-slate-500">
                      {trendSeries.map((m, idx) => (
                        <span
                          key={m.key}
                          className={`rounded-full px-2.5 py-0.5 ${
                            idx === trendSeries.length - 1
                              ? 'bg-navy-900 text-white shadow-xs'
                              : ''
                          }`}
                        >
                          {m.label} ({m.count})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-navy-100 pt-4 sm:grid-cols-4">
                  {pdcaQuickTiles.map((tile) => {
                    const active = stepFilter === tile.step;
                    return (
                      <button
                        key={tile.step}
                        type="button"
                        onClick={() => {
                          setStepFilter(active ? 'all' : tile.step);
                          scrollToTable();
                        }}
                        className={`cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-navy-800 bg-navy-50/90'
                            : 'border-navy-200/70 bg-navy-50/35 hover:border-navy-400 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-navy-900">
                            <span className={`h-2 w-2 rounded-full ${tile.dotClass}`} />
                            {tile.code}
                          </span>
                          <span className="font-mono text-sm font-bold text-navy-950 tabular-nums">
                            {tile.count}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-slate-500">{tile.label}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Right Column: Navy-Crimson Banner + Semi-Circle Gauge */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-[#132E59] p-6 text-white shadow-[0_14px_28px_-14px_rgba(9,24,48,0.55)]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-crimson-600/20 blur-2xl"
                  />
                  <div className="relative">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-navy-100">
                      <Sparkles className="h-3 w-3 text-crimson-400" aria-hidden="true" />
                      <span>PDCA Quality Center</span>
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold leading-snug">
                      {currentUser
                        ? t('พร้อมดำเนินการขั้นตอนถัดไป', 'Ready for Your Next Step?')
                        : t('ส่งผลงานพัฒนาคุณภาพออนไลน์', 'Submit Quality Projects Online')}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-navy-100/85">
                      {currentUser
                        ? t(
                            'เข้าสู่พื้นที่ทำงานเพื่อจัดการเอกสาร ตรวจสอบสถานะ และรับข้อเสนอแนะแบบ Coaching',
                            'Open your workspace to manage files, track status, and review coaching feedback.',
                          )
                        : t(
                            'เช็คสถานะผลงานแบบเรียลไทม์ หรือเข้าสู่ระบบเพื่อส่งแผนงาน PDCA ของหน่วยงาน',
                            'Track project status in real time or sign in to submit your department PDCA plan.',
                          )}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={primaryCta.onClick}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-navy-950 shadow-sm transition-all hover:bg-navy-50"
                      >
                        <span>{primaryCta.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/status')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20"
                      >
                        <span>{t('เช็คสถานะผลงาน', 'Check Status')}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <section className={`flex flex-1 flex-col justify-between ${CARD_CLASS} p-5`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('อัตราปิดโครงการสำเร็จ', 'Project Completion Rate')}
                    </h2>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                      CLOSED
                    </span>
                  </div>

                  <div className="my-2 flex flex-col items-center justify-center">
                    <div className="relative flex items-center justify-center">
                      <svg width="190" height="108" viewBox="0 0 190 108" aria-hidden="true">
                        <defs>
                          <linearGradient id="qcGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#0F2547" />
                            <stop offset="100%" stopColor="#DC2626" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M 21 94 A 74 74 0 0 1 169 94"
                          fill="none"
                          stroke="#E6EEF8"
                          strokeWidth="18"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 21 94 A 74 74 0 0 1 169 94"
                          fill="none"
                          stroke="url(#qcGaugeGrad)"
                          strokeWidth="18"
                          strokeLinecap="round"
                          strokeDasharray={gaugeCircumference}
                          strokeDashoffset={gaugeOffset}
                        />
                      </svg>
                      <div className="absolute bottom-1 text-center">
                        <p className="font-mono text-2xl font-bold text-navy-950 tabular-nums">
                          {completionPct}%
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-700">
                          {analytics.closedCount} / {analytics.total} {t('โครงการ', 'projects')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-navy-100 pt-3 text-xs">
                    <div className="flex items-center justify-between rounded-xl bg-navy-50/70 px-3 py-2">
                      <span className="text-slate-600">{t('กำลังดำเนินการ', 'Active')}</span>
                      <span className="font-mono font-bold text-navy-950 tabular-nums">
                        {activeInProgressCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 px-3 py-2">
                      <span className="text-emerald-800">{t('ปิดแล้ว', 'Closed')}</span>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        {analytics.closedCount}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Department & Category Breakdowns */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* By Department */}
              <section className={`${CARD_CLASS} p-5`}>
                <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-navy-800" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('แยกผลงานตามแผนก / หน่วยงาน', 'Projects by Department')}
                    </h2>
                  </div>
                  <span className="rounded-full bg-navy-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-navy-800 tabular-nums">
                    {analytics.byDepartment.length}
                  </span>
                </div>

                {analytics.byDepartment.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    {t('ยังไม่มีข้อมูลแผนกในขอบเขตนี้', 'No department data in current scope.')}
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {analytics.byDepartment.slice(0, 7).map((item) => {
                      const pct =
                        analytics.total > 0 ? Math.round((item.count / analytics.total) * 100) : 0;
                      return (
                        <button
                          key={item.department}
                          type="button"
                          onClick={() => {
                            setSearchQuery(item.department);
                            scrollToTable();
                          }}
                          className="group block w-full cursor-pointer text-left"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-navy-900 group-hover:text-crimson-600">
                              {item.department}
                            </span>
                            <span className="shrink-0 font-mono text-xs font-bold text-navy-950 tabular-nums">
                              {item.count}{' '}
                              <span className="font-normal text-slate-400">({pct}%)</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-navy-50">
                            <div
                              style={{ width: `${Math.max(pct, 4)}%` }}
                              className="h-full rounded-full bg-gradient-to-r from-navy-900 to-navy-600 transition-all duration-300"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* By Project Category */}
              <section className={`${CARD_CLASS} p-5`}>
                <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('แยกผลงานตามประเภทงาน', 'Projects by Category')}
                    </h2>
                  </div>
                  <span className="rounded-full bg-crimson-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-crimson-700 tabular-nums">
                    {analytics.byCategory.filter((c) => c.count > 0).length}
                  </span>
                </div>

                {analytics.byCategory.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    {t('ยังไม่มีข้อมูลประเภทผลงาน', 'No category data available.')}
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {analytics.byCategory.map((item, idx) => {
                      const pct =
                        analytics.total > 0 ? Math.round((item.count / analytics.total) * 100) : 0;
                      const barColors = [
                        'bg-navy-900',
                        'bg-crimson-600',
                        'bg-emerald-600',
                        'bg-amber-500',
                        'bg-navy-600',
                      ];
                      const barColor = barColors[idx % barColors.length];
                      return (
                        <button
                          key={item.category}
                          type="button"
                          onClick={() => {
                            setSearchQuery(item.category);
                            scrollToTable();
                          }}
                          className="flex cursor-pointer flex-col justify-between rounded-xl border border-navy-200/75 bg-navy-50/35 p-3.5 text-left transition-all hover:border-navy-400 hover:bg-white"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-navy-950">
                              {item.category}
                            </span>
                            <span className="font-mono text-base font-bold text-navy-950 tabular-nums">
                              {item.count}
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
                              <div
                                style={{ width: `${item.count > 0 ? Math.max(pct, 6) : 0}%` }}
                                className={`h-full rounded-full ${barColor}`}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Yearly Comparison Bar Chart */}
            <section className={`${CARD_CLASS} p-5`} aria-label="Yearly Comparison Chart">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-navy-800" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-bold text-navy-950">
                      {t(
                        'เปรียบเทียบจำนวนโครงการที่ส่งในแต่ละปีงบประมาณ',
                        'Yearly Project Submissions Comparison',
                      )}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'เปรียบเทียบยอดส่งทั้งหมดและโครงการที่ปิดแล้วรายปี (คลิกแท่งกราฟเพื่อเลือกดูปีนั้น)',
                        'Compare total submitted vs. closed projects by fiscal year (click a bar to filter)',
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-navy-900">
                    <span className="h-2.5 w-2.5 rounded-xs bg-navy-900" />
                    {t('ส่งทั้งหมด', 'Total Submitted')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                    {t('ปิดโครงการแล้ว', 'Closed')}
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 sm:gap-8">
                {yearlyComparison.rows.map((row) => {
                  const totalHeightPct =
                    row.total > 0 ? Math.max(12, Math.round((row.total / yearlyComparison.maxTotal) * 100)) : 4;
                  const closedHeightPct =
                    row.closed > 0 ? Math.max(10, Math.round((row.closed / yearlyComparison.maxTotal) * 100)) : 4;
                  const isSelected = fiscalYearFilter === row.year;
                  return (
                    <button
                      key={row.year}
                      type="button"
                      onClick={() =>
                        setFiscalYearFilter(isSelected ? 'all' : row.year)
                      }
                      className={`group flex cursor-pointer flex-col items-center rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? 'border-navy-800 bg-navy-50/75 ring-2 ring-navy-900/10'
                          : 'border-navy-200/70 bg-navy-50/25 hover:border-navy-400 hover:bg-white'
                      }`}
                    >
                      <div className="flex h-36 w-full items-end justify-center gap-3 sm:gap-4">
                        <div className="flex h-full flex-col items-center justify-end gap-1">
                          <span className="font-mono text-xs font-bold text-navy-950 tabular-nums">
                            {row.total}
                          </span>
                          <div
                            style={{ height: `${totalHeightPct}%` }}
                            className={`w-7 sm:w-9 rounded-t-lg transition-all duration-300 ${
                              row.total > 0 ? 'bg-navy-900 group-hover:bg-navy-800' : 'bg-navy-100'
                            }`}
                          />
                        </div>

                        <div className="flex h-full flex-col items-center justify-end gap-1">
                          <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                            {row.closed}
                          </span>
                          <div
                            style={{ height: `${closedHeightPct}%` }}
                            className={`w-7 sm:w-9 rounded-t-lg transition-all duration-300 ${
                              row.closed > 0 ? 'bg-emerald-600 group-hover:bg-emerald-500' : 'bg-emerald-100'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="mt-3 w-full border-t border-navy-100 pt-2.5 text-center">
                        <p className="text-xs font-bold text-navy-950">
                          {t(`ปีงบประมาณ ${row.year}`, `FY ${row.year}`)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {t(`ส่ง ${row.total} โครงการ`, `${row.total} submitted`)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Project Management Table */}
            <ProjectManagementTable
              projects={periodFilteredProjects}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              stepFilter={stepFilter}
              onStepFilterChange={setStepFilter}
              getDetailPath={getDetailPath}
              getPrimaryAction={getPrimaryAction}
              closedOnly
              title={t('ผลงานคุณภาพที่ปิดโครงการแล้ว (Closed)', 'Closed Quality Projects')}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
