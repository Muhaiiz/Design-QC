import {
  ArrowRight,
  Award,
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

type PeriodFilter = 'all' | '30d' | '90d';

export function PublicDashboardPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects } = useQuality();

  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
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

  const periodFilteredProjects = useMemo(() => {
    if (periodFilter === 'all') return roleScopedProjects;
    const days = periodFilter === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return roleScopedProjects.filter(
      (p) => new Date(p.updatedAt).getTime() >= cutoff,
    );
  }, [roleScopedProjects, periodFilter]);

  const metricSourceProjects = useMemo(
    () => (currentUser ? periodFilteredProjects : projects),
    [currentUser, periodFilteredProjects, projects],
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
    if (!currentUser) return `/status?code=${encodeURIComponent(project.projectCode)}`;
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
          iconBoxClass: 'bg-indigo-50 text-indigo-600',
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
          iconBoxClass: 'bg-indigo-50 text-indigo-600',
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
        iconBoxClass: 'bg-indigo-50 text-indigo-600',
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

  const PrimaryCtaIcon = primaryCta.icon;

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
          {/* Top Dashboard Header (matching the reference screenshot) */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(79,70,229,0.55)]">
                <Home className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
                  Dashboard
                </h1>
                <p className="text-xs text-slate-500">
                  {currentUser
                    ? `${currentUser.name} · ${currentUser.department}`
                    : t(
                        'ภาพรวมระบบบริหารจัดการผลงานพัฒนาคุณภาพ Quality Center',
                        'Hospital Quality Center PDCA Overview',
                      )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
                aria-label={t('เลือกช่วงเวลา', 'Select time period')}
                className="h-10 cursor-pointer rounded-xl border border-navy-200/80 bg-white px-3.5 text-xs font-semibold text-navy-900 shadow-2xs focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">{t('ทั้งหมด (ปีงบ 2569)', 'All Time (2026)')}</option>
                <option value="30d">{t('30 วันล่าสุด', 'Last 30 Days')}</option>
                <option value="90d">{t('90 วันล่าสุด', 'Last 90 Days')}</option>
              </select>

              <button
                type="button"
                onClick={primaryCta.onClick}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-white shadow-[0_8px_18px_-6px_rgba(16,185,129,0.55)] transition-all hover:bg-emerald-600 active:scale-[0.985]"
              >
                <PrimaryCtaIcon className="h-4 w-4" aria-hidden="true" />
                <span>{primaryCta.label}</span>
              </button>
            </div>
          </div>

          {/* Soft Gray Dashboard Canvas */}
          <div className="space-y-5 rounded-3xl border border-navy-200/70 bg-[#EEF2F7]/75 p-4 sm:p-6">
            {/* Section 1: Summary KPI Cards */}
            <DashboardOverviewCards
              cards={kpiCards}
              columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            />

            {/* Section 2: Middle 2-Column Layout */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: PDCA Status & Smooth Trend Chart */}
              <section className="flex flex-col justify-between rounded-2xl border border-navy-200/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] lg:col-span-7">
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
                      className="cursor-pointer rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-800 transition-colors hover:bg-navy-50"
                    >
                      {t('ดูรายการทั้งหมด', 'View Table')}
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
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
                      <span className="text-emerald-600">
                        ↑ {t('ปิดแล้ว', 'Closed')} {analytics.closedCount}
                      </span>
                      <span className="text-amber-600">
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
                          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {[0.25, 0.5, 0.75].map((ratio) => (
                        <line
                          key={ratio}
                          x1="20"
                          x2={chartGeometry.width - 20}
                          y1={chartGeometry.height * ratio}
                          y2={chartGeometry.height * ratio}
                          stroke="#E2E8F0"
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
                          stroke="#4F46E5"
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
                          stroke="#4F46E5"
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
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : ''
                          }`}
                        >
                          {m.label} ({m.count})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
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
                            ? 'border-indigo-600 bg-indigo-50/70'
                            : 'border-slate-200/80 bg-slate-50/60 hover:border-indigo-300 hover:bg-white'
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

              {/* Right Column: Gradient CTA Banner + Semi-Circle Gauge */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-indigo-700 p-6 text-white shadow-[0_14px_28px_-12px_rgba(67,56,202,0.55)]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/15 blur-2xl"
                  />
                  <div className="relative">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-50">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>PDCA Quality Center</span>
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold leading-snug">
                      {currentUser
                        ? t('พร้อมดำเนินการขั้นตอนถัดไป', 'Ready for Your Next Step?')
                        : t('ส่งผลงานพัฒนาคุณภาพออนไลน์', 'Submit Quality Projects Online')}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-blue-100/90">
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
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-2 text-xs font-bold text-navy-950 shadow-sm transition-all hover:bg-emerald-300"
                      >
                        <span>{primaryCta.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/status')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20"
                      >
                        <span>{t('เช็คสถานะผลงาน', 'Check Status')}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <section className="flex flex-1 flex-col justify-between rounded-2xl border border-navy-200/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('อัตราปิดโครงการสำเร็จ', 'Project Completion Rate')}
                    </h2>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                      CLOSED
                    </span>
                  </div>

                  <div className="my-2 flex flex-col items-center justify-center">
                    <div className="relative flex items-center justify-center">
                      <svg width="190" height="108" viewBox="0 0 190 108" aria-hidden="true">
                        <defs>
                          <linearGradient id="qcGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#6366F1" />
                            <stop offset="100%" stopColor="#2563EB" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M 21 94 A 74 74 0 0 1 169 94"
                          fill="none"
                          stroke="#EEF2F6"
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
                        <p className="text-[11px] font-semibold text-emerald-600">
                          {analytics.closedCount} / {analytics.total} {t('โครงการ', 'projects')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span className="text-slate-500">{t('กำลังดำเนินการ', 'Active')}</span>
                      <span className="font-mono font-bold text-navy-950 tabular-nums">
                        {activeInProgressCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3 py-2">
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
              <section className="rounded-2xl border border-navy-200/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)]">
                <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('แยกผลงานตามแผนก / หน่วยงาน', 'Projects by Department')}
                    </h2>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 tabular-nums">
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
                            <span className="truncate font-semibold text-navy-900 group-hover:text-indigo-700">
                              {item.department}
                            </span>
                            <span className="shrink-0 font-mono text-xs font-bold text-navy-950 tabular-nums">
                              {item.count}{' '}
                              <span className="font-normal text-slate-400">({pct}%)</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              style={{ width: `${Math.max(pct, 4)}%` }}
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-600 transition-all duration-300"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* By Project Category */}
              <section className="rounded-2xl border border-navy-200/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)]">
                <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('แยกผลงานตามประเภทงาน', 'Projects by Category')}
                    </h2>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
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
                        'bg-indigo-600',
                        'bg-blue-600',
                        'bg-emerald-500',
                        'bg-amber-500',
                        'bg-rose-500',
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
                          className="flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-left transition-all hover:border-indigo-300 hover:bg-white"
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
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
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
              title={
                currentUser
                  ? t('ตารางโครงการที่ติดตาม', 'Project Management')
                  : t('ผลงานคุณภาพที่ปิดโครงการแล้ว (สาธารณะ)', 'Published Closed Projects')
              }
            />
          </div>
        </div>
      </main>
    </div>
  );
}
