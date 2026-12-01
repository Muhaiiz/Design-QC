import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canJudgeReviewAbstract,
  formatThaiDateTime,
  isProjectAssignedToJudge,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function JudgeAbstractListPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();

  const queue = sortQueueOldestFirst(
    projects.filter(
      (p) =>
        canJudgeReviewAbstract(p) &&
        (!currentUser || isProjectAssignedToJudge(p, currentUser.id)),
    ),
  );

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          Step 1: Plan · Judge Abstract Review
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `รายการบทคัดย่อรอพิจารณา (${queue.length} โครงการ)`,
            `Abstracts Pending Review (${queue.length} ${queue.length === 1 ? 'project' : 'projects'})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'บทคัดย่อทั้งหมดในรายการนี้ผ่านการตรวจสอบความครบถ้วนจาก Admin เรียบร้อยแล้ว',
            'All abstracts in this list have passed completeness screening by Admin.',
          )}
        </p>
      </div>

      {queue.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center`}>
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            {t('ไม่มีบทคัดย่อค้างพิจารณาในขณะนี้', 'No abstracts pending review at the moment.')}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'สามารถตรวจสอบประวัติความเห็นที่ผ่านมาได้ในหน้าประวัติการพิจารณา',
              'You can review past feedback in the Review History page.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((project) => (
            <div
              key={project.id}
              className={`flex flex-col justify-between gap-4 ${CARD_CLASS} p-6 transition-all duration-150 hover:border-crimson-400 sm:flex-row sm:items-center`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-crimson-600 tabular-nums">
                    {project.projectCode} · {project.category} · {project.department}
                  </span>
                  <StatusBadge status={project.status} />
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-navy-950">{project.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {project.aiSummary || project.abstractText}
                </p>
                <p className="mt-2 text-xs text-slate-500 tabular-nums">
                  {t('ผู้รับผิดชอบ', 'Owner')}: {project.ownerName}
                  {project.assignedJudgeName
                    ? ` · ${t('มอบหมายให้', 'Assigned to')}: ${project.assignedJudgeName}`
                    : ''}{' '}
                  · {t('ส่งต่อเมื่อ', 'Forwarded')} {formatThaiDateTime(project.updatedAt, lang)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/judge/abstracts/${project.id}`)}
                className={BTN.primary}
              >
                <span>{t('เปิดอ่านและพิจารณา', 'Read & Review')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
