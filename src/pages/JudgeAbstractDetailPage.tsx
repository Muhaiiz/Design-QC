import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { UploadedFileMeta } from '../types/quality';
import {
  canJudgeReviewAbstract,
  formatFileSize,
  getStep1PlanApprovalProgress,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

export function JudgeAbstractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { projects, accounts, currentUser, judgeReviewAbstract } = useQuality();

  const project = projects.find((p) => p.id === id);
  const [comment, setComment] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);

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
  const allowed = canJudgeReviewAbstract(project) && assignedToMe;
  const planApproval = getStep1PlanApprovalProgress(project);
  const hasAlreadyApproved = Boolean(
    currentUser && planApproval.approvedJudgeIds.includes(currentUser.id),
  );

  const handleDecision = (decision: 'approved' | 'revision_required') => {
    setErrorMsg('');
    const res = judgeReviewAbstract(
      project.id,
      decision,
      comment,
      attachmentFile
        ? {
            fileName: attachmentFile.name,
            fileType: 'PDF',
            fileSizeBytes: attachmentFile.size,
            blob: attachmentFile,
          }
        : undefined,
    );
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกผลการพิจารณาได้', 'Unable to save review decision.'));
      return;
    }
    navigate('/judge/abstracts');
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Judge Review Decision Panel: AI Summary + Actual Plan File Side-by-Side */}
      {allowed ? (
        <div className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/75 p-6">
          <div>
            <p className="font-mono text-xs font-bold text-crimson-600">
              Step 1: Plan · Judge Review & Coaching
            </p>
            <h1 className="mt-1 text-lg font-bold text-navy-950">
              {t(
                'พิจารณาบทสรุปจาก AI ควบคู่กับไฟล์แผนงานฉบับจริง (ไม่มีการให้คะแนน)',
                'Review AI Summary Alongside Actual Plan Document (No Scoring)',
              )}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {t(
                `ต้องได้รับการอนุมัติจากสมาชิก Working Team ครบทุกคน (${planApproval.requiredCount} คน) จึงจะเข้าสู่ขั้นตอน DO โดยอัตโนมัติ`,
                `All ${planApproval.requiredCount} Working Team members must approve before advancing automatically to Step 2 (DO).`,
              )}
            </p>
          </div>

          {planApproval.teamIds.length > 0 && (
            <div className="rounded-xl border border-navy-200/80 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-navy-900">
                  {t(
                    `ความคืบหน้าการอนุมัติ (${planApproval.currentPlanVer})`,
                    `Approval Progress (${planApproval.currentPlanVer})`,
                  )}
                </p>
                <span className="font-mono text-xs font-semibold text-navy-700 tabular-nums">
                  {planApproval.approvedCount} / {planApproval.requiredCount} {t('คน', 'approved')}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {planApproval.teamIds.map((memberId) => {
                  const member = accounts.find((a) => a.id === memberId);
                  const isApproved = planApproval.approvedJudgeIds.includes(memberId);
                  return (
                    <span
                      key={memberId}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        isApproved
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                          : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {isApproved && (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      )}
                      <span>{member?.name ?? memberId}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Side-by-Side AI Summary & Real Plan File */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-indigo-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>{t('บทสรุปโครงการโดย AI', 'AI Short Summary')}</span>
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {project.aiSummary || project.abstractText || t('ไม่มีข้อความบทสรุป', 'No summary text')}
              </p>
            </div>

            <div className="rounded-xl border border-navy-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                <FileText className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                <span>{t('ไฟล์แผนงานฉบับจริง', 'Actual Plan File')}</span>
              </p>
              {project.abstractFile ? (
                <div className="mt-2 space-y-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {project.abstractFile.versionLabel ?? 'Plan v1'}
                      </span>
                      <p className="truncate text-sm font-bold text-navy-950">
                        {project.abstractFile.fileName}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {project.abstractFile.fileType} · {formatFileSize(project.abstractFile.fileSizeBytes)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(project.abstractFile)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('เปิดดูไฟล์แผนงาน', 'Preview Plan File')}</span>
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
                      className={BTN.darkSm}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ดาวน์โหลด', 'Download')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  {t('ไม่มีไฟล์แนบแผนงาน', 'No plan file attached')}
                </p>
              )}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3.5 text-xs text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {hasAlreadyApproved ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                {t(
                  `คุณได้อนุมัติแผนงาน (${planApproval.currentPlanVer}) เรียบร้อยแล้ว · กำลังรอสมาชิก Working Team ท่านอื่นพิจารณาให้ครบทุกคน`,
                  `You have already approved ${planApproval.currentPlanVer}. Waiting for remaining Working Team members.`,
                )}
              </span>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="judgeAbsComment" className="block text-xs font-semibold text-slate-800">
                  {t('ความเห็น / ข้อเสนอแนะเชิงพัฒนา (Comment / Coaching)', 'Developmental Feedback (Comment / Coaching)')}{' '}
                  <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="judgeAbsComment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t(
                    'เช่น วัตถุประสงค์และตัวชี้วัดมีความชัดเจน แนะนำให้ระบุเกณฑ์การวัดผล Baseline ก่อนเริ่มดำเนินการ...',
                    'e.g., Objectives and KPIs are clear. Recommend defining baseline metrics before implementation...',
                  )}
                  className={`mt-1.5 leading-relaxed ${INPUT_CLASS}`}
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Upload className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                    <span>
                      {t(
                        'แนบไฟล์ PDF ประกอบการตีกลับ / ข้อเสนอแนะ (ไม่บังคับ)',
                        'Attach Annotated Feedback PDF (Optional)',
                      )}
                    </span>
                  </div>

                  {attachmentFile ? (
                    <div className="flex items-center gap-2">
                      <span className="max-w-[240px] truncate rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-navy-900">
                        {attachmentFile.name} ({formatFileSize(attachmentFile.size)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setAttachmentFile(null)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('ลบ', 'Remove')}</span>
                      </button>
                    </div>
                  ) : (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-100">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('เลือกไฟล์ PDF', 'Choose PDF')}</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          if (file && !file.name.toLowerCase().endsWith('.pdf')) {
                            setErrorMsg(t('รองรับเฉพาะไฟล์ PDF เท่านั้น', 'Only PDF files are supported.'));
                            return;
                          }
                          setErrorMsg('');
                          setAttachmentFile(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handleDecision('revision_required')}
                  className={BTN.dangerSoft}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ไม่ผ่าน · ส่งกลับ User แก้ไข', 'Not Approved · Return to User')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('approved')}
                  className={BTN.emerald}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {t('อนุมัติแผนงาน', 'Approve Plan')}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 text-sm text-amber-900">
          {t(
            'โครงการนี้ไม่ได้อยู่ในคิวรอ Judge พิจารณาแผนงาน (อาจยังไม่ผ่าน Admin หรือได้รับการพิจารณาเรียบร้อยแล้ว)',
            'This project is not currently in the Judge plan review queue.',
          )}
        </div>
      )}

      <ProjectDetailContent project={project} />

      <PageBackBottom />

      <PdfPreviewModal
        project={project}
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
