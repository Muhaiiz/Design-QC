import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../types/quality';
import {
  canAdminReviewAbstract,
  formatFileSize,
  formatThaiDateTime,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function AdminAbstractReviewPage() {
  const navigate = useNavigate();
  const { projects, accounts, adminReviewAbstract } = useQuality();
  const { lang, t } = useLanguage();

  const queue = sortQueueOldestFirst(projects.filter(canAdminReviewAbstract));
  const activeJudges = accounts.filter((a) => a.role === 'judge' && a.active);
  const [commentsById, setCommentsById] = useState<Record<string, string>>({});
  const [judgeById, setJudgeById] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);

  const handleDecision = (
    project: QualityProject,
    decision: 'forwarded' | 'revision_required',
  ) => {
    setNotice(null);
    const comment = commentsById[project.id] ?? '';
    const assignedJudgeId = judgeById[project.id] ?? project.assignedJudgeId ?? '';
    const res = adminReviewAbstract(project.id, decision, comment, assignedJudgeId);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ดำเนินการไม่สำเร็จ', 'Action failed') });
      return;
    }
    setNotice({
      type: 'ok',
      text:
        decision === 'forwarded'
          ? t(
              `มอบหมายแผนงาน ${project.projectCode} ให้ ${res.data?.assignedJudgeName ?? 'Judge'} พิจารณาเรียบร้อยแล้ว`,
              `Plan ${project.projectCode} assigned to ${res.data?.assignedJudgeName ?? 'Judge'}.`,
            )
          : t(
              `ส่งแผนงาน ${project.projectCode} กลับให้ผู้ส่งผลงานแก้ไขเรียบร้อยแล้ว`,
              `Plan ${project.projectCode} returned to submitter for revision.`,
            ),
    });
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-slate-200/80 pb-4">
        <p className="font-mono text-xs font-semibold text-slate-500">
          Step 1: Plan · Admin Screening
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `คิวตรวจสอบแผนงานและเลือกกรรมการ (${queue.length} โครงการ)`,
            `Plan Screening & Judge Assignment (${queue.length})`,
          )}
        </h1>
      </div>

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            notice.type === 'err'
              ? 'border-rose-200/80 bg-rose-50/70 text-rose-900'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
          }`}
        >
          {notice.type === 'err' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {queue.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center`}>
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            {t('ไม่มีแผนงานค้างตรวจสอบในขณะนี้', 'No plans pending review')}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'แผนงานที่ส่งเข้ามาทั้งหมดได้รับการตรวจสอบและมอบหมายกรรมการเรียบร้อยแล้ว',
              'All submitted plans have been reviewed and assigned.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {queue.map((project, index) => {
            const summaryText = (project.aiSummary || project.abstractText || '').trim();
            const hasDistinctAbstract =
              Boolean(project.abstractText?.trim()) &&
              Boolean(project.aiSummary?.trim()) &&
              project.abstractText.trim() !== project.aiSummary!.trim() &&
              !project.abstractText.trim().startsWith(project.aiSummary!.trim().slice(0, 60));

            return (
              <article
                key={project.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 border-l-4 border-l-navy-900 bg-white shadow-2xs"
              >
                {/* Clean Minimal Light Header */}
                <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono font-bold text-navy-900 tabular-nums">
                        {project.projectCode}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {project.category}
                      </span>
                      <span>·</span>
                      <span className="font-medium text-slate-700">{project.department}</span>
                    </div>

                    <span className="text-xs text-slate-400 tabular-nums">
                      {formatThaiDateTime(project.updatedAt, lang)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-navy-950 sm:text-lg">
                        {project.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {t('ผู้รับผิดชอบ', 'Lead')}:{' '}
                        <span className="font-medium text-slate-700">{project.ownerName}</span> ·{' '}
                        {t(`สมาชิก ${project.members.length} คน`, `${project.members.length} members`)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/admin/projects/${project.id}`)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('รายละเอียดโครงการ', 'Project Details')}</span>
                    </button>
                  </div>
                </div>

                {/* Clean 2-Column Body */}
                <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
                  {/* Left Column (7 cols): AI Summary & Plan File */}
                  <div className="space-y-4 p-6 lg:col-span-7">
                    {summaryText && (
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-700">
                        <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                          <Sparkles className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          <span>{t('บทสรุปโครงการ (AI Summary)', 'Project Summary (AI)')}</span>
                        </p>
                        <p>{summaryText}</p>
                      </div>
                    )}

                    {hasDistinctAbstract && (
                      <div className="rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed text-slate-700">
                        <p className="mb-1 text-xs font-semibold text-slate-600">
                          {t('เนื้อหาบทคัดย่อเพิ่มเติม', 'Additional Abstract Details')}
                        </p>
                        <p>{project.abstractText}</p>
                      </div>
                    )}

                    {project.abstractFile ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                                {project.abstractFile.versionLabel ?? 'Plan v1'}
                              </span>
                              <p className="truncate text-sm font-semibold text-navy-950">
                                {project.abstractFile.fileName}
                              </p>
                            </div>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {project.abstractFile.fileType} ·{' '}
                              {formatFileSize(project.abstractFile.fileSizeBytes)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewTarget({ project, file: project.abstractFile! })
                            }
                            className={BTN.secondarySm}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void downloadProjectDocument(
                                project,
                                project.abstractFile!,
                                project.abstractFile!.fileType === 'PDF',
                              )
                            }
                            className={BTN.secondarySm}
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดาวน์โหลด', 'Download')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        {t(
                          '* ผู้ส่งผลงานไม่ได้แนบไฟล์แผนงานใน Step 1',
                          '* No plan file attached in Step 1.',
                        )}
                      </p>
                    )}
                  </div>

                  {/* Right Column (5 cols): Judge Selection & Admin Decision */}
                  <div className="flex flex-col justify-between space-y-4 bg-white p-6 lg:col-span-5">
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor={`judge-${project.id}`}
                          className="flex items-center gap-1.5 text-xs font-semibold text-navy-950"
                        >
                          <UserCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          <span>
                            {t(
                              'เลือกกรรมการผู้พิจารณา (Judge) *',
                              'Assign Judge *',
                            )}
                          </span>
                        </label>
                        <select
                          id={`judge-${project.id}`}
                          value={judgeById[project.id] ?? project.assignedJudgeId ?? ''}
                          onChange={(e) =>
                            setJudgeById((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          className={`mt-1.5 block w-full py-2 ${SELECT_CLASS}`}
                        >
                          <option value="">
                            {t('-- เลือกกรรมการ (Judge) --', '-- Select a Judge --')}
                          </option>
                          {activeJudges.map((judge) => (
                            <option key={judge.id} value={judge.id}>
                              {judge.name}
                              {judge.specialty ? ` · ${judge.specialty}` : ` · ${judge.department}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`cmt-${project.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          {t(
                            'หมายเหตุ / ข้อเสนอแนะ (ระบุเมื่อต้องการส่งกลับแก้ไข)',
                            'Admin Notes (required when returning)',
                          )}
                        </label>
                        <textarea
                          id={`cmt-${project.id}`}
                          rows={2}
                          value={commentsById[project.id] ?? ''}
                          onChange={(e) =>
                            setCommentsById((prev) => ({ ...prev, [project.id]: e.target.value }))
                          }
                          placeholder={t(
                            'ระบุหมายเหตุเพิ่มเติม...',
                            'Optional note or revision instructions...',
                          )}
                          className={`mt-1.5 ${INPUT_CLASS} py-2`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => handleDecision(project, 'revision_required')}
                        className={BTN.secondary}
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                        <span>{t('ส่งกลับแก้ไข', 'Return')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(project, 'forwarded')}
                        className={BTN.primary}
                      >
                        <span>{t('มอบหมายให้ Judge', 'Assign to Judge')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PageBackBottom />

      {previewTarget && (
        <PdfPreviewModal
          project={previewTarget.project}
          file={previewTarget.file}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
