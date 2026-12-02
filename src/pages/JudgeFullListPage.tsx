import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  formatFileSize,
  formatThaiDateTime,
  isProjectAssignedToJudge,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function JudgeFullListPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();

  const queue = sortQueueOldestFirst(
    projects.filter(
      (p) =>
        (canJudgeReviewFull(p) || canJudgeReviewFinalChange(p)) &&
        (!currentUser || isProjectAssignedToJudge(p, currentUser.id)),
    ),
  );

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          Step 3: Study & Substantive Change Review · Judge Queue
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `รายการผลงานฉบับเต็มรอตรวจ (${queue.length} โครงการ)`,
            `Full Submissions Pending Review (${queue.length} ${queue.length === 1 ? 'project' : 'projects'})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'แสดงผลงานที่ได้รับมอบหมายซึ่ง User ส่งตรงจากขั้น DO เข้าสู่ STUDY (รวมถึงการขอเปลี่ยนสาระสำคัญในขั้น CLOSED)',
            'Shows your assigned projects sent directly from DO to STUDY (plus any substantive final file change requests).',
          )}
        </p>
      </div>

      {queue.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center`}>
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            {t('ไม่มีผลงานฉบับเต็มที่ได้รับมอบหมายค้างพิจารณาในขณะนี้', 'No assigned full submissions pending review.')}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'เมื่อ User ส่งผลงานฉบับเต็มใน Step 2 (Do) ระบบจะส่งตรงมาแสดงในคิวของคุณโดยอัตโนมัติ',
              'Projects submitted by Users in Step 2 (Do) appear here automatically.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((project) => {
            const isFinalChange = canJudgeReviewFinalChange(project);
            const activeFile = isFinalChange
              ? project.finalSubmissionFile
              : project.fullSubmissionFile;

            return (
              <div
                key={project.id}
                className={`flex flex-col justify-between gap-4 ${CARD_CLASS} p-6 transition-all duration-150 hover:border-crimson-400 sm:flex-row sm:items-center`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-crimson-600 tabular-nums">
                      {project.projectCode} · {project.category} · {project.department}
                    </span>
                    <StatusBadge status={project.status} />
                  </div>
                  <h2 className="text-lg font-bold text-navy-950">{project.title}</h2>
                  {activeFile && (
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-navy-200 bg-navy-50/70 px-3 py-1.5 text-xs text-navy-900">
                      <FileText className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                      <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {activeFile.versionLabel ?? 'Result v1'}
                      </span>
                      <span className="font-semibold">{activeFile.fileName}</span>
                      <span className="text-slate-500 tabular-nums">
                        ({activeFile.fileType} · {formatFileSize(activeFile.fileSizeBytes)})
                      </span>
                    </div>
                  )}
                  {isFinalChange && project.finalChangeNote && (
                    <p className="text-xs font-medium text-crimson-700">
                      {t('สาระสำคัญที่ขอเปลี่ยนแปลง:', 'Substantive Change Note:')}{' '}
                      {project.finalChangeNote}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 tabular-nums">
                    {t('ผู้รับผิดชอบ', 'Owner')}: {project.ownerName} · {t('อัปเดต', 'Updated')}{' '}
                    {formatThaiDateTime(project.updatedAt, lang)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/judge/full-reviews/${project.id}`)}
                  className={BTN.primary}
                >
                  <span>
                    {isFinalChange
                      ? t('พิจารณาการเปลี่ยนแปลง', 'Review Final Change')
                      : t('ตรวจไฟล์และให้ข้อเสนอแนะ', 'Review File & Coach')}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
