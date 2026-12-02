import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FolderKanban,
  Home,
  LogIn,
  PlayCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { SELECT_CLASS } from '../components/ui/uiTokens';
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Header */}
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
    </div>
  );
}
