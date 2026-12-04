import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FolderKanban,
  LogIn,
  PlayCircle,
} from 'lucide-react';
import { useMemo, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardOverviewCards,
  DepartmentAndCategoryRow,
  matchesFiscalYear,
  PdcaTrendAndGaugeRow,
  ProjectManagementTable,
  YearlyComparisonChart,
  type DashboardKpiCard,
  type FiscalYearFilter,
} from '../components/dashboard/DashboardSections';
import { BrandLogo } from '../components/ui/BrandLogo';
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

export function PublicDashboardPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { currentUser, projects } = useQuality();

  const [fiscalYearFilter, setFiscalYearFilter] = useState<FiscalYearFilter>('2569');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');
  const [spotlight, setSpotlight] = useState({ x: 50, y: 40, active: false });

  const handleHeroMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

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

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      <PublicNavbar active="dashboard" />

      <main className="flex-1">
        {/* Deep Navy Analytics Hero Header */}
        <section
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
          className="relative overflow-hidden bg-gradient-to-br from-[#08162C] via-[#112B54] to-[#1C437D] pt-8 pb-16 text-white sm:pt-10 sm:pb-20"
        >
          {/* Mouse-follow Interactive Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,255,255,0.13), transparent 70%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl"
          />

          <div className="relative mx-auto flex max-w-7xl flex-col gap-5 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
            <div className="flex items-center gap-4">
              <div className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-[0_12px_28px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md">
                <BarChart3 className="h-6 w-6 text-sky-300" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs tracking-wide sm:text-sm">
                  <span className="font-bold text-white">
                    {t('ศูนย์พัฒนาคุณภาพโรงพยาบาล', 'Hospital Quality Center')}
                  </span>
                  <span className="mx-2 font-bold text-crimson-400">/</span>
                  <span className="font-semibold text-sky-300">PDCA Quality Center</span>
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {t('แดชบอร์ดภาพรวมผลงานคุณภาพ', 'Quality Center Dashboard')}
                </h1>
              </div>
            </div>

            {/* Interactive Fiscal Year Pill Switcher */}
            <div
              role="group"
              aria-label={t('เลือกปีงบประมาณ', 'Select fiscal year')}
              className="inline-flex w-fit flex-wrap items-center gap-1 rounded-2xl border border-white/15 bg-white/10 p-1 backdrop-blur-md"
            >
              {(
                [
                  { value: '2569', label: t('ปีงบ 2569', 'FY 2569') },
                  { value: '2568', label: t('ปีงบ 2568', 'FY 2568') },
                  { value: '2567', label: t('ปีงบ 2567', 'FY 2567') },
                  { value: 'all', label: t('ทุกปี', 'All Years') },
                ] as const
              ).map((item) => {
                const isActive = fiscalYearFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFiscalYearFilter(item.value)}
                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-white text-navy-950 shadow-xs'
                        : 'text-navy-100 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="relative z-10 mx-auto -mt-9 w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <div className="space-y-6">
            <DashboardOverviewCards
              cards={kpiCards}
              columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            />

            <PdcaTrendAndGaugeRow
              projects={metricSourceProjects}
              analytics={analytics}
              stepFilter={stepFilter}
              onSelectStep={setStepFilter}
              onViewTable={scrollToTable}
              bannerTitle={
                currentUser
                  ? t('พร้อมดำเนินการขั้นตอนถัดไป', 'Ready for Your Next Step?')
                  : t('ส่งผลงานพัฒนาคุณภาพออนไลน์', 'Submit Quality Projects Online')
              }
              bannerDescription={
                currentUser
                  ? t(
                      'เข้าสู่พื้นที่ทำงานเพื่อจัดการเอกสาร ตรวจสอบสถานะ และรับข้อเสนอแนะแบบ Coaching',
                      'Open your workspace to manage files, track status, and review coaching feedback.',
                    )
                  : t(
                      'เช็คสถานะผลงานแบบเรียลไทม์ หรือเข้าสู่ระบบเพื่อส่งแผนงาน PDCA ของหน่วยงาน',
                      'Track project status in real time or sign in to submit your department PDCA plan.',
                    )
              }
              primaryActionLabel={primaryCta.label}
              onPrimaryAction={primaryCta.onClick}
              secondaryActionLabel={t('เช็คสถานะผลงาน', 'Check Status')}
              onSecondaryAction={() => navigate('/status')}
            />

            <DepartmentAndCategoryRow
              analytics={analytics}
              onFilterTerm={(term) => {
                setSearchQuery(term);
                scrollToTable();
              }}
            />

            <YearlyComparisonChart
              projects={currentUser ? roleScopedProjects : projects}
              fiscalYearFilter={fiscalYearFilter}
              onSelectFiscalYear={setFiscalYearFilter}
            />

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

      {/* Deep Navy Institutional Footer */}
      <footer className="border-t border-navy-900 bg-navy-950 py-8 text-navy-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandLogo variant="footer" />
          <p className="text-xs text-navy-300">
            {t(
              'โรงพยาบาลกรุงเทพภูเก็ต · ระบบบริหารจัดการโครงการพัฒนาคุณภาพ (PDCA)',
              'Bangkok Hospital Phuket · Quality Center PDCA Management System',
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
