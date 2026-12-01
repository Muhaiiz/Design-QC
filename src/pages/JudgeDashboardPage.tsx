import {
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  History,
  MessageSquareText,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { QualityProject } from '../types/quality';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  formatThaiDateTime,
  isProjectAssignedToJudge,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

type QueueFilter = 'all' | 'plan' | 'study';

export function JudgeDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');

  const assignedProjects = useMemo(
    () =>
      currentUser
        ? projects.filter((project) =>
          isProjectAssignedToJudge(project, currentUser.id),
        )
        : [],
    [projects, currentUser],
  );

  const pendingAbstracts = useMemo(
    () => sortQueueOldestFirst(assignedProjects.filter(canJudgeReviewAbstract)),
    [assignedProjects],
  );
  const pendingFull = useMemo(
    () =>
      sortQueueOldestFirst(
        assignedProjects.filter(
          (p) => canJudgeReviewFull(p) || canJudgeReviewFinalChange(p),
        ),
      ),
    [assignedProjects],
  );
  const reviewedProjects = useMemo(
    () =>
      assignedProjects.filter((p) =>
        p.comments.some(
          (c) =>
            c.authorRole === 'judge' &&
            (!currentUser || c.authorId === currentUser.id),
        ),
      ),
    [assignedProjects, currentUser],
  );

  const pendingQueue = useMemo(() => {
    const items: {
      project: QualityProject;
      kind: 'plan' | 'study';
      actionLabel: string;
      to: string;
      metaText: string;
      timeText: string;
    }[] = [
        ...pendingAbstracts.map((project) => ({
          project,
          kind: 'plan' as const,
          actionLabel: t('พิจารณาแผนงาน', 'Review Plan'),
          to: `/judge/abstracts/${project.id}`,
          metaText: `${project.department} · ${project.ownerName}`,
          timeText: formatThaiDateTime(project.updatedAt, lang),
        })),
        ...pendingFull.map((project) => {
          const isChangeReview = canJudgeReviewFinalChange(project);
          const fileName = isChangeReview
            ? project.finalSubmissionFile?.fileName
            : project.fullSubmissionFile?.fileName;
          return {
            project,
            kind: 'study' as const,
            actionLabel: isChangeReview
              ? t('พิจารณาการเปลี่ยนแปลง', 'Review Change')
              : t('ตรวจผลงานฉบับเต็ม', 'Review Full Work'),
            to: `/judge/full-reviews/${project.id}`,
            metaText: `${project.department} · ${project.ownerName}${fileName ? ` · ${fileName}` : ''}`,
            timeText: formatThaiDateTime(project.updatedAt, lang),
          };
        }),
      ];

    return items.sort(
      (a, b) =>
        new Date(a.project.updatedAt).getTime() -
        new Date(b.project.updatedAt).getTime(),
    );
  }, [pendingAbstracts, pendingFull, lang, t]);

  const filteredQueue = useMemo(() => {
    if (queueFilter === 'all') return pendingQueue;
    return pendingQueue.filter((item) => item.kind === queueFilter);
  }, [pendingQueue, queueFilter]);

  const pendingEvaluationCount = pendingFull.filter(
    (p) => p.status === 'Judge Reviewing' || p.status === 'Pending Judge Detailed Review',
  ).length;

  const kpiCards = [
    {
      id: 'assigned',
      label: t('งานที่ได้รับมอบหมาย', 'Assigned Tasks'),
      value: assignedProjects.length,
      icon: MessageSquareText,
      iconBoxClass: 'bg-navy-50 text-navy-800',
      valueClass: 'text-navy-950',
    },
    {
      id: 'abstracts',
      label: t('รอตรวจ PLAN', 'Pending PLAN'),
      value: pendingAbstracts.length,
      icon: CheckSquare,
      iconBoxClass: 'bg-crimson-50 text-crimson-700',
      valueClass: 'text-crimson-600',
    },
    {
      id: 'full',
      label: t('รอตรวจ STUDY', 'Pending STUDY'),
      value: pendingFull.length,
      icon: Award,
      iconBoxClass: 'bg-amber-50 text-amber-700',
      valueClass: 'text-amber-700',
    },
    {
      id: 'eval',
      label: t('รอประเมินคะแนน', 'Pending Evaluation'),
      value: pendingEvaluationCount,
      icon: Award,
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      valueClass: 'text-indigo-700',
    },
    {
      id: 'coached',
      label: t('ตรวจเสร็จแล้ว', 'Completed'),
      value: reviewedProjects.length,
      icon: CheckCircle2,
      iconBoxClass: 'bg-emerald-50 text-emerald-700',
      valueClass: 'text-emerald-700',
    },
  ];

  const filterButtons: { key: QueueFilter; label: string; count: number }[] = [
    {
      key: 'all',
      label: t('ทั้งหมด', 'All'),
      count: pendingQueue.length,
    },
    {
      key: 'plan',
      label: t('แผนงาน (PLAN)', 'Plans (PLAN)'),
      count: pendingAbstracts.length,
    },
    {
      key: 'study',
      label: t('ฉบับเต็ม (STUDY)', 'Full Works (STUDY)'),
      count: pendingFull.length,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Clean Compact Page Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-navy-200/70 pb-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-crimson-600">
            {currentUser?.name}
            {currentUser?.specialty
              ? ` · ${currentUser.specialty}`
              : ` · ${currentUser?.department}`}
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
            {t('แดชบอร์ด Working Team', 'Working Team Dashboard')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/judge/tasks')}
            className={BTN.primary}
          >
            <span>{t('งานที่ได้รับมอบหมาย', 'Assigned Tasks')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/judge/history')}
            className={BTN.secondary}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>{t('ประวัติการตรวจ', 'Inspection History')}</span>
          </button>
        </div>
      </div>

      {/* 5 Minimal KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex min-h-[132px] flex-col justify-between rounded-2xl border border-navy-200/80 bg-white px-5 py-5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-600">{card.label}</p>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconBoxClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <p className={`font-mono text-2xl font-bold leading-none tabular-nums ${card.valueClass}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Live Project Tracker */}
      {assignedProjects.length > 0 && (
        <ProjectTimelineTracker
          projects={
            filteredQueue.length > 0
              ? [
                ...filteredQueue.map((item) => item.project),
                ...assignedProjects.filter(
                  (p) => !filteredQueue.some((item) => item.project.id === p.id),
                ),
              ]
              : assignedProjects
          }
          viewerRole="judge"
        />
      )}

      {/* Unified Pending Review Queue with Clean Filter Pills */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-navy-950">
              {t('คิวงานรอพิจารณา', 'Pending Review Queue')}
            </h2>
            <span className="rounded-full bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-700 tabular-nums">
              {filteredQueue.length}
            </span>
          </div>

          {/* Filter Pills */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {filterButtons.map((btn) => {
              const active = queueFilter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setQueueFilter(btn.key)}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all ${active
                      ? 'bg-white text-navy-950 shadow-2xs'
                      : 'text-slate-600 hover:text-navy-950'
                    }`}
                >
                  <span>{btn.label}</span>
                  <span className="ml-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                    ({btn.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <div className="flex items-center gap-3 px-5 py-8">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-950">
                {t('ไม่มีโครงการค้างพิจารณาในหมวดนี้', 'No pending projects in this filter')}
              </p>
              <p className="text-xs text-slate-500">
                {t(
                  'โครงการที่ได้รับมอบหมายจะแสดงในรายการนี้โดยอัตโนมัติ',
                  'Assigned projects will appear here automatically.',
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 p-4">
            {filteredQueue.map(({ project, kind, actionLabel, to, metaText, timeText }) => (
              <div
                key={project.id}
                className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-4 transition-colors hover:border-navy-300 hover:bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-bold text-navy-900 tabular-nums">
                      {project.projectCode}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {project.category}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">{timeText}</span>
                </div>

                <div className="mt-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-navy-950">{project.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{metaText}</p>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => navigate(to)}
                      className={kind === 'study' ? BTN.actionBlueSm : BTN.primarySm}
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
