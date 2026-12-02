import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  formatFileSize,
  formatThaiDateTime,
  getStep1PlanApprovalProgress,
  isProjectAssignedToJudge,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

type TaskTab = 'all' | 'plan' | 'study';

export function JudgeAssignedTasksPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [activeTab, setActiveTab] = useState<TaskTab>('all');

  const planQueue = sortQueueOldestFirst(
    projects.filter(
      (p) =>
        canJudgeReviewAbstract(p) &&
        (!currentUser || isProjectAssignedToJudge(p, currentUser.id)),
    ),
  );

  const studyQueue = sortQueueOldestFirst(
    projects.filter(
      (p) =>
        (canJudgeReviewFull(p) || canJudgeReviewFinalChange(p)) &&
        (!currentUser || isProjectAssignedToJudge(p, currentUser.id)),
    ),
  );

  const totalCount = planQueue.length + studyQueue.length;
  const visiblePlan = activeTab === 'all' || activeTab === 'plan' ? planQueue : [];
  const visibleStudy = activeTab === 'all' || activeTab === 'study' ? studyQueue : [];
  const visibleCount = visiblePlan.length + visibleStudy.length;

  const tabs: Array<{ id: TaskTab; label: string; count: number }> = [
    { id: 'all', label: t('ทั้งหมด', 'All'), count: totalCount },
    { id: 'plan', label: 'PLAN', count: planQueue.length },
    { id: 'study', label: 'STUDY', count: studyQueue.length },
  ];

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          {t('Working Team · งานที่ได้รับมอบหมาย', 'Working Team · Assigned Tasks')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `งานที่ได้รับมอบหมาย (${totalCount} โครงการ)`,
            `Assigned Tasks (${totalCount} ${totalCount === 1 ? 'project' : 'projects'})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ตรวจสอบ PLAN และ STUDY รวมถึงให้ข้อเสนอแนะเชิงคุณภาพแก่ผู้ส่งผลงาน',
            'Review assigned PLAN and STUDY submissions and provide coaching feedback.',
          )}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                isSelected
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-xs tabular-nums ${
                  isSelected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {visibleCount === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center`}>
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            {t('ไม่มีงานค้างตรวจในหมวดนี้', 'No pending tasks in this category.')}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'สามารถตรวจสอบประวัติความเห็นที่ผ่านมาได้ในหน้าประวัติการตรวจ',
              'You can review past feedback in the Inspection History page.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePlan.map((project) => {
            const approval = getStep1PlanApprovalProgress(project);
            const hasApproved = Boolean(
              currentUser && approval.approvedJudgeIds.includes(currentUser.id),
            );

            return (
              <div
                key={project.id}
                className={`flex flex-col justify-between gap-4 ${CARD_CLASS} p-5 transition-all duration-150 hover:border-navy-300 sm:flex-row sm:items-center`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                      {project.projectCode}
                    </span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/80">
                      PLAN
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {project.category} · {project.department}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        hasApproved
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {hasApproved && (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      )}
                      {hasApproved
                        ? t(
                            `คุณอนุมัติแล้ว (${approval.approvedCount}/${approval.requiredCount})`,
                            `Approved (${approval.approvedCount}/${approval.requiredCount})`,
                          )
                        : t(
                            `อนุมัติแล้ว ${approval.approvedCount}/${approval.requiredCount} คน`,
                            `${approval.approvedCount}/${approval.requiredCount} approved`,
                          )}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-navy-950">{project.title}</h2>
                  {(project.aiSummary || project.abstractText) && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {project.aiSummary || project.abstractText}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500 tabular-nums">
                    {t('ผู้รับผิดชอบ', 'Owner')}: {project.ownerName} ·{' '}
                    {t('ส่งต่อเมื่อ', 'Forwarded')} {formatThaiDateTime(project.updatedAt, lang)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/judge/abstracts/${project.id}`)}
                  className={hasApproved ? BTN.secondarySm : BTN.primarySm}
                >
                  <span>
                    {hasApproved
                      ? t('ดูความคืบหน้า', 'View Progress')
                      : t('พิจารณาแผนงาน', 'Review PLAN')}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}

          {visibleStudy.map((project) => {
            const isFinalChange = canJudgeReviewFinalChange(project);
            const activeFile = isFinalChange
              ? project.finalSubmissionFile
              : project.fullSubmissionFile;

            return (
              <div
                key={project.id}
                className={`flex flex-col justify-between gap-4 ${CARD_CLASS} p-5 transition-all duration-150 hover:border-navy-300 sm:flex-row sm:items-center`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                      {project.projectCode}
                    </span>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                      STUDY
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {project.category} · {project.department}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-navy-950">{project.title}</h2>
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
                  className={BTN.primarySm}
                >
                  <span>
                    {isFinalChange
                      ? t('พิจารณาการเปลี่ยนแปลง', 'Review Final Change')
                      : t('ตรวจ STUDY และให้ข้อเสนอแนะ', 'Review STUDY & Coach')}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
