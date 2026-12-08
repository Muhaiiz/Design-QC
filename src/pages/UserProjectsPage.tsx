import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  FilePlus2,
  FolderKanban,
  RefreshCw,
  Search,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { PdcaStep, QualityProject } from '../types/quality';
import {
  PROJECT_CATEGORIES,
  canUserEditAbstract,
  canUserSubmitFull,
  computeEvaluationSummary,
  formatThaiDate,
  formatThaiDateTime,
  getSummaryProgramLevel,
  isUserInProjectTeam,
  PROGRAM_LEVEL_META,
} from '../utils/workflowEngine';

export function UserProjectsPage() {
  const navigate = useNavigate();
  const { currentUser, projects, startNextProjectCycle } = useQuality();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');
  const [statusScope, setStatusScope] = useState<'all' | 'active' | 'closed'>('active');

  const myProjects = useMemo(
    () => (currentUser ? projects.filter((p) => isUserInProjectTeam(p, currentUser)) : []),
    [projects, currentUser],
  );

  const activeProjects = useMemo(
    () => myProjects.filter((p) => p.status !== 'Closed'),
    [myProjects],
  );
  const closedProjects = useMemo(
    () => myProjects.filter((p) => p.status === 'Closed'),
    [myProjects],
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myProjects.filter((p) => {
      if (statusScope === 'active' && p.status === 'Closed') return false;
      if (statusScope === 'closed' && p.status !== 'Closed') return false;
      if (stepFilter !== 'all' && p.currentStep !== stepFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [myProjects, statusScope, stepFilter, categoryFilter, searchQuery]);

  const activeFiltered = useMemo(
    () => filteredProjects.filter((p) => p.status !== 'Closed'),
    [filteredProjects],
  );
  const closedFiltered = useMemo(
    () => filteredProjects.filter((p) => p.status === 'Closed'),
    [filteredProjects],
  );

  const getPrimaryAction = (project: QualityProject) => {
    if (currentUser?.id !== project.ownerUserId) return null;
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
        label: t('ส่งผลงานฉบับเต็ม (PDF/PPT → Judge)', 'Submit Full Work (PDF/PPT → Judge)'),
        icon: <Upload className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/full-submission`),
      };
    }
    return null;
  };

  const hasActiveFilter =
    stepFilter !== 'all' ||
    categoryFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const renderProjectCard = (project: QualityProject) => {
    const isOwner = currentUser?.id === project.ownerUserId;
    const action = getPrimaryAction(project);
    const nextAppointment = project.finalAppointment ?? project.planAppointment;
    const evalSummary =
      project.status === 'Closed'
        ? (project.evaluationSummary ?? computeEvaluationSummary(project))
        : undefined;
    const hasNextCycle =
      project.status === 'Closed' &&
      projects.some((p) => p.previousCycleProjectId === project.id);
    const previousCycleProject = project.previousCycleProjectId
      ? projects.find((p) => p.id === project.previousCycleProjectId)
      : undefined;

    return (
      <article
        key={project.id}
        className={`${CARD_CLASS} p-5 transition-colors hover:border-navy-300`}
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                {project.projectCode}
              </span>
              <StatusBadge status={project.status} />
              {!isOwner && (
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {t('สมาชิกทีม (ดูอย่างเดียว)', 'Team Member (View Only)')}
                </span>
              )}
              {evalSummary && (
                <>
                  <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                    {t(`คะแนน ${evalSummary.averageTotalScore}/100`, `Score ${evalSummary.averageTotalScore}/100`)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      evalSummary.contestEligible
                        ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {evalSummary.contestEligible
                      ? t(
                          PROGRAM_LEVEL_META[getSummaryProgramLevel(evalSummary)].shortLabel,
                          PROGRAM_LEVEL_META[getSummaryProgramLevel(evalSummary)].enLabel,
                        )
                      : 'Simple / Innovative'}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate(`/user/projects/${project.id}`)}
              className="mt-2 block cursor-pointer text-left text-base font-bold text-navy-950 hover:text-crimson-600 hover:underline"
            >
              {project.title}
            </button>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>{project.category} · {project.department}</span>
              <span className="tabular-nums">
                · {t('อัปเดตล่าสุด', 'Updated')} {formatThaiDateTime(project.updatedAt, lang)}
              </span>
              {previousCycleProject && (
                <span className="font-medium text-navy-700">
                  · {t(`ต่อยอดจาก ${previousCycleProject.projectCode}`, `Follow-up to ${previousCycleProject.projectCode}`)}
                </span>
              )}
              {nextAppointment && (
                <span className="inline-flex items-center gap-1 font-medium text-navy-800 tabular-nums">
                  · <Calendar className="h-3 w-3 text-crimson-600" aria-hidden="true" />
                  {formatThaiDate(nextAppointment.date, lang)} {nextAppointment.timeSlot}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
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
            {isOwner && project.status === 'Closed' && evalSummary?.contestEligible && (
              <button
                type="button"
                onClick={() => navigate(`/user/projects/${project.id}/contest`)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <Trophy className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>{t('ส่งเข้าประกวด', 'Submit to Contest')}</span>
              </button>
            )}
            {isOwner && project.status === 'Closed' && !hasNextCycle && (
              <button
                type="button"
                onClick={() => {
                  const res = startNextProjectCycle(project.id);
                  if (res.ok && res.data) {
                    navigate(`/user/projects/${res.data.id}/edit`);
                  }
                }}
                className={BTN.primarySm}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ดำเนินการอีกครั้ง', 'Run Next Cycle')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(`/user/projects/${project.id}`)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ดูรายละเอียด', 'View Details')}</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <PageBackTop />
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace (User)')} ·{' '}
            {currentUser?.department}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('โครงการของฉัน', 'My Projects')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ติดตามความคืบหน้า PDCA รายโครงการ ตรวจสอบนัดหมาย ข้อเสนอแนะ และส่งเอกสารต่อได้ทันที',
              'Track PDCA progress, review schedules and feedback, and continue project submissions.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/user/submit')}
          className={BTN.primary}
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>{t('ส่งบทคัดย่อโครงการใหม่', 'Submit New Project Abstract')}</span>
        </button>
      </div>

      {/* Filters & Step Tabs */}
      <div className={`${CARD_CLASS} space-y-3 p-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ค้นหารหัสโครงการ ชื่อโครงการ หรือหน่วยงาน...',
                'Search project code, title, or department...',
              )}
              className={`${INPUT_CLASS} h-[42px] pl-10`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t('กรองตามประเภทผลงาน', 'Filter by category')}
            className={`${SELECT_CLASS} h-[42px]`}
          >
            <option value="all">{t('ทุกประเภทผลงาน', 'All Categories')}</option>
            {PROJECT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={String(stepFilter)}
            onChange={(e) =>
              setStepFilter(
                e.target.value === 'all' ? 'all' : (Number(e.target.value) as PdcaStep),
              )
            }
            aria-label={t('กรองตามขั้นตอน PDCA', 'Filter by PDCA step')}
            className={`${SELECT_CLASS} h-[42px]`}
          >
            <option value="all">{t('ทุกขั้นตอน PDCA', 'All PDCA Steps')}</option>
            <option value="1">Step 1 · PLAN</option>
            <option value="2">Step 2 · DO</option>
            <option value="3">Step 3 · STUDY</option>
            <option value="4">Step 4 · CLOSED</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setStepFilter('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-navy-50 hover:text-navy-950"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ล้างตัวกรอง', 'Clear')}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-navy-100 pt-3">
          {(
            [
              {
                id: 'active',
                label: t('กำลังดำเนินการ', 'In Progress'),
                count: activeProjects.length,
              },
              {
                id: 'closed',
                label: t('ปิดโครงการแล้ว', 'Completed / Closed'),
                count: closedProjects.length,
              },
              { id: 'all', label: t('ทั้งหมด', 'All'), count: myProjects.length },
            ] as const
          ).map((tab) => {
            const active = statusScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusScope(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${active
                  ? 'bg-navy-900 text-white shadow-2xs'
                  : 'bg-navy-50/70 text-navy-800 hover:bg-navy-100'
                  }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Project Cards Separated by Status */}
      {filteredProjects.length === 0 ? (
        <div className={`${CARD_CLASS} px-6 py-12 text-center`}>
          <FolderKanban className="mx-auto h-9 w-9 text-navy-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-navy-950">
            {myProjects.length === 0
              ? t('คุณยังไม่มีโครงการในระบบ', 'You have no projects yet')
              : t('ไม่พบโครงการที่ตรงกับเงื่อนไข', 'No projects match your filter')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {myProjects.length === 0
              ? t(
                'เริ่มต้นส่งบทคัดย่อโครงการพัฒนาคุณภาพแรกของคุณได้เลย',
                'Start by submitting your first quality improvement abstract.',
              )
              : t('ลองเปลี่ยนคำค้นหาหรือตัวกรองขั้นตอน PDCA', 'Try adjusting your search or filter.')}
          </p>
          {myProjects.length === 0 && (
            <button
              type="button"
              onClick={() => navigate('/user/submit')}
              className={`${BTN.primary} mt-4`}
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('ส่งบทคัดย่อโครงการใหม่', 'Submit New Project Abstract')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {(statusScope === 'all' || statusScope === 'active') && activeFiltered.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    `กำลังดำเนินการ (${activeFiltered.length} โครงการ)`,
                    `In Progress (${activeFiltered.length})`,
                  )}
                </h2>
              </div>
              <div className="space-y-3">{activeFiltered.map(renderProjectCard)}</div>
            </section>
          )}

          {(statusScope === 'all' || statusScope === 'closed') && closedFiltered.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    `ปิดโครงการแล้ว (${closedFiltered.length} โครงการ)`,
                    `Completed / Closed (${closedFiltered.length})`,
                  )}
                </h2>
              </div>
              <div className="space-y-3">{closedFiltered.map(renderProjectCard)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
