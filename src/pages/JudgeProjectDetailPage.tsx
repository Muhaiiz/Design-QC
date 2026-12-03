import { ArrowRight } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

export function JudgeProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { projects, currentUser } = useQuality();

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

  const assignedToMe = !currentUser || isProjectAssignedToJudge(project, currentUser.id);
  if (!assignedToMe) {
    return (
      <div className="space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-amber-800`}>
          {t(
            'คุณไม่ได้รับมอบหมายให้ดูแลโครงการนี้',
            'You are not assigned to this project.',
          )}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  const isPendingPlan = canJudgeReviewAbstract(project);
  const isPendingStudy = canJudgeReviewFull(project) || canJudgeReviewFinalChange(project);

  return (
    <div className="space-y-6">
      <PageBackTop />

      {(isPendingPlan || isPendingStudy) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy-200 bg-navy-50/75 px-5 py-4">
          <p className="text-sm font-semibold text-navy-950">
            {isPendingPlan
              ? t('โครงการนี้กำลังรอ Working Team พิจารณาแผนงาน (Step 1)', 'This project is awaiting Working Team plan review (Step 1).')
              : t('โครงการนี้กำลังรอ Working Team ตรวจผลงาน (Step 3)', 'This project is awaiting Working Team review (Step 3).')}
          </p>
          <button
            type="button"
            onClick={() =>
              navigate(
                isPendingPlan
                  ? `/judge/abstracts/${project.id}`
                  : `/judge/full-reviews/${project.id}`,
              )
            }
            className={BTN.primarySm}
          >
            <span>
              {isPendingPlan
                ? t('ไปหน้าพิจารณาแผนงาน', 'Go to Plan Review')
                : t('ไปหน้าตรวจผลงาน (STUDY)', 'Go to STUDY Review')}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <ProjectDetailContent project={project} />

      <PageBackBottom />
    </div>
  );
}
