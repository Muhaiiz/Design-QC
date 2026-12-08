import {
  CheckCircle2,
  FileEdit,
  RefreshCw,
  Trophy,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFull,
  canUserEditAbstract,
  canUserSubmitFull,
  computeEvaluationSummary,
  getStatusMeta,
  getStep1PlanApprovalProgress,
  getStep3StudyApprovalProgress,
  isUserInProjectTeam,
} from '../utils/workflowEngine';

export function UserProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    projects,
    accounts,
    currentUser,
    startNextProjectCycle,
  } = useQuality();
  const { t } = useLanguage();

  const [actionNotice, setActionNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ระบุ', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  const isOwner = currentUser?.id === project.ownerUserId;
  const meta = getStatusMeta(project.status);
  const reviewProgress = canJudgeReviewAbstract(project)
    ? getStep1PlanApprovalProgress(project)
    : canJudgeReviewFull(project)
      ? getStep3StudyApprovalProgress(project)
      : null;
  const pendingReviewerNames = reviewProgress
    ? reviewProgress.teamIds
        .filter((memberId) => !reviewProgress.reviewedJudgeIds.includes(memberId))
        .map((memberId) => accounts.find((a) => a.id === memberId)?.name)
        .filter((n): n is string => Boolean(n))
    : [];

  const evalSummary =
    project.status === 'Closed'
      ? (project.evaluationSummary ?? computeEvaluationSummary(project))
      : undefined;
  const canSubmitContest =
    isOwner &&
    project.status === 'Closed' &&
    Boolean(evalSummary?.contestEligible);
  const hasNextCycle =
    project.status === 'Closed' &&
    projects.some((p) => p.previousCycleProjectId === project.id);

  const handleStartNextCycle = () => {
    setActionNotice(null);
    const res = startNextProjectCycle(project.id);
    if (!res.ok || !res.data) {
      setActionNotice({
        type: 'err',
        text: res.error || t('ไม่สามารถสร้าง Cycle ถัดไปได้', 'Unable to start next cycle.'),
      });
      return;
    }
    navigate(`/user/projects/${res.data.id}/edit`);
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {actionNotice && (
        <div
          role={actionNotice.type === 'err' ? 'alert' : 'status'}
          className={`rounded-2xl border p-4 text-sm font-medium ${
            actionNotice.type === 'err'
              ? 'border-rose-200/80 bg-rose-50/70 text-rose-900'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
          }`}
        >
          {actionNotice.text}
        </div>
      )}

      {/* Contextual Workflow Action Banner */}
      <div className="rounded-2xl border border-navy-200 bg-navy-50/75 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-crimson-600">
              {t('สถานะและการดำเนินการขั้นถัดไป', 'Current Status & Next Action')}
            </p>
            <p className="mt-1 text-sm text-navy-950">{t(meta.description, meta.enDescription)}</p>
            {reviewProgress && pendingReviewerNames.length > 0 && (
              <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-1.5 text-xs font-medium text-amber-950">
                <span className="font-bold">
                  {t('กำลังรอการพิจารณาจาก:', 'Awaiting review from:')}
                </span>
                <span>{pendingReviewerNames.join(', ')}</span>
                <span className="text-amber-700 tabular-nums">
                  ({t(
                    `ดำเนินการแล้ว ${reviewProgress.reviewedCount}/${reviewProgress.requiredCount} คน`,
                    `${reviewProgress.reviewedCount}/${reviewProgress.requiredCount} done`,
                  )})
                </span>
              </p>
            )}
          </div>

          {!isOwner && isUserInProjectTeam(project, currentUser) && (
            <span className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
              {t('สมาชิกทีม (ดูอย่างเดียว)', 'Team Member (View Only)')}
            </span>
          )}

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {canUserEditAbstract(project) && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/edit`)}
                  className={BTN.actionBlue}
                >
                  <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('แก้ไขและส่งแผนงานใหม่', 'Edit & Resubmit Plan')}</span>
                </button>
              )}

              {canUserSubmitFull(project) && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/full-submission`)}
                  className={BTN.actionBlue}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {project.status === 'Detailed Revision Required'
                      ? t('อัปโหลดผลงาน Version ใหม่ (ส่งตรง Judge)', 'Upload New Version (to Judge)')
                      : t('ส่งผลงานฉบับเต็ม (DO)', 'Submit Full Work (DO)')}
                  </span>
                </button>
              )}

              {canSubmitContest && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/contest`)}
                  className={BTN.emerald}
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ส่งเข้าประกวด', 'Submit to Contest')}</span>
                </button>
              )}

              {project.status === 'Closed' && !hasNextCycle && (
                <button
                  type="button"
                  onClick={handleStartNextCycle}
                  className={BTN.primary}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ดำเนินการอีกครั้ง', 'Run Next Cycle')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ProjectDetailContent project={project} />

      <PageBackBottom />
    </div>
  );
}
