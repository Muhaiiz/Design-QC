import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../types/quality';
import {
  canAdminReviewFinal,
  formatFileSize,
  formatThaiDateTime,
  getFinalDeliverableFiles,
  getLatestStepVersionLabel,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function AdminFullReviewPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const { projects, adminReviewFinalSubmission } = useQuality();
  const { lang, t } = useLanguage();

  const queue = sortQueueOldestFirst(projects.filter(canAdminReviewFinal));
  const [commentsById, setCommentsById] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);

  const handleDecision = (
    projectId: string,
    projectCode: string,
    decision: 'approved' | 'revision_required',
  ) => {
    setNotice(null);
    const comment = commentsById[projectId] ?? '';
    const res = adminReviewFinalSubmission(projectId, decision, comment);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ดำเนินการไม่สำเร็จ', 'Action failed') });
      return;
    }
    setNotice({
      type: 'ok',
      text:
        decision === 'approved'
          ? t(
              `ยืนยันเอกสารฉบับสุดท้าย ${projectCode} ครบถ้วนแล้ว — พร้อมปิด Cycle โครงการ`,
              `Final documents for ${projectCode} verified — ready to close cycle.`,
            )
          : t(
              `ส่งกลับ ${projectCode} ให้ User แก้ไขเอกสารในขั้นตอน CLOSED เรียบร้อยแล้ว (ไม่ย้อนกลับ DO / STUDY)`,
              `Returned ${projectCode} to submitter within Step 4 (Closed) for document revision.`,
            ),
    });
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <>
          <PageBackTop />

          <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-bold text-crimson-600">
                Step 4: Closed · Admin Final Completeness Check
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
                {t(
                  `คิวตรวจเอกสารฉบับสุดท้าย (${queue.length} โครงการ)`,
                  `Final Submission Verification Queue (${queue.length})`,
                )}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {t(
                  'ตรวจสอบความถูกต้องและครบถ้วนของบทคัดย่อและไฟล์ฉบับสุดท้ายในขั้น CLOSED หากไม่ครบส่งกลับแก้ไขเฉพาะในขั้น CLOSED โดยไม่ย้อนกลับ DO/STUDY',
                  'Verify final abstracts and files in Step 4 (Closed). Incomplete submissions return strictly within Closed without reverting to Do or Study.',
                )}
              </p>
            </div>
          </div>
        </>
      )}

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
            {t('ไม่มีเอกสารฉบับสุดท้ายค้างตรวจสอบ', 'No final submissions pending check')}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'หมายเหตุ: ในขั้น DO ผลงานฉบับเต็มจะส่งตรงไปยัง Judge โดยอัตโนมัติ หน้านี้ใช้สำหรับตรวจเอกสารฉบับสุดท้ายในขั้น CLOSED',
              'Note: Step 2 (Do) full submissions go directly to Judges. This queue handles Step 4 (Closed) final document verification.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {queue.map((project) => {
            const isExpanded = expandedId === project.id;
            const finalFiles = getFinalDeliverableFiles(project);
            const verLabel =
              project.finalFileStatus === 'Confirmed Original'
                ? (project.approvedWorkVersion ?? 'Result v1')
                : (getLatestStepVersionLabel(project, 4) ?? project.approvedWorkVersion ?? 'Final v1');

            return (
              <article key={project.id} className={`${CARD_CLASS} p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                        {project.projectCode}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {project.category}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-medium text-slate-700">
                        {project.department}
                      </span>
                      <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {verLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/projects/${project.id}`)}
                      className="mt-1.5 block cursor-pointer text-left text-base font-bold text-navy-950 hover:text-crimson-600 hover:underline sm:text-lg"
                    >
                      {project.title}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                      {t('ผู้รับผิดชอบ', 'Owner')}: {project.ownerName}
                      {project.assignedJudgeName
                        ? ` · Working Team: ${project.assignedJudgeName}`
                        : ''}{' '}
                      · {t('ยืนยันเมื่อ', 'Confirmed')}{' '}
                      {formatThaiDateTime(project.finalConfirmedAt ?? project.updatedAt, lang)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/document-review/${project.id}`)}
                      className={BTN.primarySm}
                    >
                      <span>{t('ตรวจสอบเอกสาร', 'Review')}</span>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                <div className="mt-4 space-y-4 border-t border-navy-100 pt-4">

                {project.finalAbstractText && (
                  <div className="rounded-xl border border-navy-200/70 bg-navy-50/50 p-4 text-sm leading-relaxed text-slate-800">
                    <p className="mb-1 text-xs font-bold text-navy-800">
                      {t('บทคัดย่อฉบับสุดท้าย', 'Final Abstract')}
                    </p>
                    {project.finalAbstractText}
                  </div>
                )}

                {finalFiles.length > 0 && (
                  <div className="space-y-2">
                    {finalFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-200 bg-navy-50/70 p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-navy-950">
                              {file.fileName}
                            </p>
                            <p className="text-xs text-slate-600 tabular-nums">
                              {file.versionLabel ?? verLabel} · {file.fileType} ·{' '}
                              {formatFileSize(file.fileSizeBytes)} · {t('อัปโหลดโดย', 'Uploaded by')}{' '}
                              {file.uploadedBy}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewTarget({ project, file })}
                            className={BTN.secondarySm}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void downloadProjectDocument(project, file, file.fileType === 'PDF')
                            }
                            className={BTN.darkSm}
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดาวน์โหลด', 'Download')}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label
                    htmlFor={`final-cmt-${project.id}`}
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t(
                      'หมายเหตุการตรวจเอกสารของ Admin (จำเป็นต้องระบุหากส่งกลับแก้ไขในขั้น CLOSED)',
                      'Admin Verification Notes (required if returning within CLOSED)',
                    )}
                  </label>
                  <textarea
                    id={`final-cmt-${project.id}`}
                    rows={2}
                    value={commentsById[project.id] ?? ''}
                    onChange={(e) =>
                      setCommentsById((prev) => ({ ...prev, [project.id]: e.target.value }))
                    }
                    placeholder={t(
                      'ระบุเอกสารหรือรายละเอียดที่ต้องการให้แก้ไขเพิ่มเติม...',
                      'Note completeness verification or items to revise in Step 4...',
                    )}
                    className={`mt-1.5 ${INPUT_CLASS} py-2`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${project.id}`)}
                    className={BTN.secondary}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ดูรายละเอียดทั้งหมด', 'View Full Details')}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleDecision(project.id, project.projectCode, 'revision_required')
                      }
                      className={BTN.dangerSoft}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ข้อมูลไม่ครบ · ส่งแก้ในขั้น CLOSED', 'Incomplete · Return in CLOSED')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(project.id, project.projectCode, 'approved')}
                      className={BTN.emerald}
                    >
                      <span>{t('เอกสารครบถ้วน · พร้อมปิด Cycle', 'Complete · Ready to Close Cycle')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                </div>
                )}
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
