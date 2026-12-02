import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { PageSlideReference, UploadedFileMeta } from '../types/quality';
import {
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  canJudgeStartReviewFull,
  formatFileSize,
  formatThaiDateTime,
  getApprovedWorkGroup,
  getStepFileVersions,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

export function JudgeFullReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const {
    projects,
    currentUser,
    judgeStartDetailedReview,
    judgeReviewDetailed,
    judgeReviewFinalChange,
  } = useQuality();

  const project = projects.find((p) => p.id === id);
  const [comment, setComment] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [pageRefs, setPageRefs] = useState<PageSlideReference[]>([
    { id: `ref-${Date.now()}`, targetType: 'page', number: '', note: '' },
  ]);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);
  const [studyPhase, setStudyPhase] = useState<'review' | 'evaluate'>('review');

  // STUDY Step 2: 5-Dimension Evaluation & Program Level (UI state, ready for backend persistence)
  const [scores, setScores] = useState<Record<string, { score: number; note: string }>>({
    Value: { score: 0, note: '' },
    Acceptable: { score: 0, note: '' },
    Suitable: { score: 0, note: '' },
    Feasible: { score: 0, note: '' },
    Enduring: { score: 0, note: '' },
  });
  const [programLevel, setProgramLevel] = useState<
    '' | 'SIMPLE_INNOVATIVE' | 'CQI_INTERMEDIATE' | 'CQI_STRONGER' | 'R2R_RESEARCH'
  >('');
  const [evalSubmitted, setEvalSubmitted] = useState(false);
  const [confirmEvalOpen, setConfirmEvalOpen] = useState(false);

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
  const allowedStudy = canJudgeReviewFull(project) && assignedToMe;
  const allowedFinalChange = canJudgeReviewFinalChange(project) && assignedToMe;
  const canStartReview = canJudgeStartReviewFull(project) && assignedToMe;

  const workVersions = getStepFileVersions(project, 2);
  const latestWorkGroup = workVersions[0] ?? null;
  const approvedWorkGroup = getApprovedWorkGroup(project);
  const finalVersions = getStepFileVersions(project, 4);
  const latestFinalGroup = finalVersions[0] ?? null;

  const handleAddRef = () => {
    setPageRefs((prev) => [
      ...prev,
      { id: `ref-${Date.now()}-${prev.length}`, targetType: 'page', number: '', note: '' },
    ]);
  };

  const handleUpdateRef = (
    index: number,
    field: keyof Omit<PageSlideReference, 'id'>,
    value: string,
  ) => {
    setPageRefs((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  };

  const handleRemoveRef = (index: number) => {
    setPageRefs((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      return next.length > 0
        ? next
        : [{ id: `ref-${Date.now()}`, targetType: 'page', number: '', note: '' }];
    });
  };

  const handleProceedToEvaluate = () => {
    setErrorMsg('');
    if (!comment.trim()) {
      setErrorMsg(
        t(
          'กรุณาระบุความเห็นหรือข้อเสนอแนะภาพรวมก่อนเข้าสู่แบบประเมิน 5 ด้าน',
          'Please enter overall review feedback before proceeding to the 5-dimension evaluation.',
        ),
      );
      return;
    }
    setStudyPhase('evaluate');
  };

  const handleStudyDecision = (decision: 'approved' | 'revision_required') => {
    setErrorMsg('');
    const res = judgeReviewDetailed(
      project.id,
      decision,
      comment,
      pageRefs,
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
    navigate('/judge/tasks');
  };

  const handleFinalChangeDecision = (decision: 'approved' | 'revision_required') => {
    setErrorMsg('');
    const res = judgeReviewFinalChange(project.id, decision, comment);
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกผลการพิจารณาได้', 'Unable to save review decision.'));
      return;
    }
    navigate('/judge/tasks');
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Approved Version Summary Banner when already passed STUDY */}
      {project.approvedWorkVersion && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300/90 bg-emerald-50/75 px-5 py-3.5 text-xs text-emerald-950">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>
              {t(
                `Version ที่ได้รับอนุมัติในขั้น STUDY: ${project.approvedWorkVersion}`,
                `STUDY Approved Version: ${project.approvedWorkVersion}`,
              )}
            </span>
          </div>
          {project.finalFileStatus && (
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
              CLOSED File Status: {project.finalFileStatus}
            </span>
          )}
        </div>
      )}

      {/* Case B: Step 4 Substantive Final File Change Gate */}
      {allowedFinalChange ? (
        <div className="space-y-4 rounded-2xl border border-crimson-200 bg-crimson-50/40 p-6">
          <div>
            <p className="font-mono text-xs font-bold text-crimson-600">
              Step 4: Closed · Substantive Change Review
            </p>
            <h1 className="mt-1 text-lg font-bold text-navy-950">
              {t(
                'พิจารณาการขอเปลี่ยนแปลงสาระสำคัญในไฟล์ฉบับสุดท้าย',
                'Review Substantive Changes in Replaced Final File',
              )}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {t(
                'User อัปโหลดไฟล์ฉบับใหม่ในขั้น CLOSED โดยระบุว่ามีการเปลี่ยนสาระสำคัญของโครงการ กรุณาเปรียบเทียบกับไฟล์ที่อนุมัติไว้เดิมก่อนส่งต่อให้ Admin',
                'Submitter replaced the final file with substantive project changes. Please review before Admin verification.',
              )}
            </p>
          </div>

          {project.finalChangeNote && (
            <div className="rounded-xl border border-crimson-200 bg-white p-4 text-sm text-slate-800">
              <p className="text-xs font-bold text-crimson-700">
                {t('รายละเอียดสาระสำคัญที่ User ขอเปลี่ยนแปลง:', 'Submitter Change Note:')}
              </p>
              <p className="mt-1 leading-relaxed">{project.finalChangeNote}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {approvedWorkGroup && (
              <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-2">
                <p className="text-xs font-bold text-emerald-800">
                  {t(
                    `ไฟล์เดิมที่อนุมัติจาก STUDY (${approvedWorkGroup.versionLabel})`,
                    `Previously Approved STUDY File (${approvedWorkGroup.versionLabel})`,
                  )}
                </p>
                {approvedWorkGroup.files.map((file) => (
                  <div key={file.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-navy-950">{file.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('เปิดดู', 'Preview')}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {latestFinalGroup && (
              <div className="rounded-xl border border-navy-200 bg-white p-4 space-y-2">
                <p className="text-xs font-bold text-navy-900">
                  {t(
                    `ไฟล์ฉบับใหม่ที่ขอใช้เป็นฉบับสุดท้าย (${latestFinalGroup.versionLabel})`,
                    `New Replaced Final File (${latestFinalGroup.versionLabel})`,
                  )}
                </p>
                {latestFinalGroup.files.map((file) => (
                  <div key={file.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-navy-950">{file.fileName}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        className={BTN.secondarySm}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('เปิดดู', 'Preview')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProjectDocument(project, file, file.fileType === 'PDF')
                        }
                        className={BTN.darkSm}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="judgeFinalChangeCmt" className="block text-xs font-semibold text-slate-800">
              {t('ความเห็นประกอบการพิจารณาการเปลี่ยนแปลง *', 'Review Comment *')}
            </label>
            <textarea
              id="judgeFinalChangeCmt"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('ระบุผลการตรวจสอบการเปลี่ยนแปลงสาระสำคัญ...', 'Provide your review of the substantive change...')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => handleFinalChangeDecision('revision_required')}
              className={BTN.dangerSoft}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t('ไม่อนุมัติ · ส่งกลับให้ User แก้ไขในขั้น CLOSED', 'Reject Change · Return in CLOSED')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleFinalChangeDecision('approved')}
              className={BTN.emerald}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('อนุมัติให้ใช้เป็นฉบับสุดท้าย · ส่งต่อ Admin', 'Approve Final File · Forward to Admin')}</span>
            </button>
          </div>
        </div>
      ) : allowedStudy ? (
        /* Case A: Step 3 STUDY Evaluation / Coaching Panel (Page/Slide Specific Feedback, Version History, NO scores) */
        <div className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/75 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-xs font-bold text-crimson-600">
                  Step 3: Study · Judge Detailed Review & Coaching
                </p>
                {latestWorkGroup && (
                  <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {t(`กำลังตรวจ: ${latestWorkGroup.versionLabel}`, `Reviewing: ${latestWorkGroup.versionLabel}`)}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-lg font-bold text-navy-950">
                {t(
                  'ตรวจสอบผลงานฉบับเต็มและระบุข้อเสนอแนะตามเลขหน้า PDF / สไลด์ PPT',
                  'Detailed Review & Page/Slide-Specific Feedback (No Scoring)',
                )}
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                {t(
                  'กรณีต้องปรับปรุง ระบบส่งกลับขั้น DO เพื่อสร้าง Version ใหม่ (เก็บไฟล์เก่าทั้งหมด) · กรณีผ่าน ระบบบันทึก Version ที่อนุมัติและเข้าสู่ขั้น CLOSED อัตโนมัติ',
                  'Requesting revision returns to DO for a new version; approving records the approved version and advances automatically to CLOSED.',
                )}
              </p>
            </div>

            {canStartReview && (
              <button
                type="button"
                onClick={() => judgeStartDetailedReview(project.id)}
                className={BTN.secondarySm}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('เปลี่ยนสถานะเป็น "กำลังตรวจสอบ"', 'Mark as "Reviewing"')}</span>
              </button>
            )}
          </div>

          {/* All Work Versions & Per-Round Decisions */}
          {workVersions.length > 0 && (
            <div className="rounded-xl border border-navy-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
                  <Layers className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                  <span>
                    {t(
                      `ประวัติ Version ผลงานและผลการพิจารณาแต่ละรอบ (${workVersions.length} เวอร์ชัน)`,
                      `Work Version History & Per-Round Review Decisions (${workVersions.length})`,
                    )}
                  </span>
                </p>
              </div>

              <div className="space-y-3">
                {workVersions.map((ver, vIdx) => {
                  const isCurrentRound = vIdx === 0;
                  const roundComments = project.comments.filter(
                    (c) => c.step === 3 && c.fileVersion === ver.versionLabel,
                  );

                  return (
                    <div
                      key={ver.versionLabel}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${
                        isCurrentRound
                          ? 'border-navy-300 bg-navy-50/45'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                              isCurrentRound
                                ? 'bg-navy-900 text-white'
                                : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {ver.versionLabel}
                          </span>
                          {isCurrentRound && (
                            <span className="rounded-full bg-crimson-100 px-2 py-0.5 text-[10px] font-bold text-crimson-800">
                              {t('รอบตรวจสอบปัจจุบัน', 'Current Round')}
                            </span>
                          )}
                          {roundComments.map((rc) => (
                            <span
                              key={rc.id}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                rc.decision === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {rc.decision === 'approved'
                                ? t('ผลรอบนี้: ผ่านการพิจารณา', 'Round Result: Approved')
                                : t('ผลรอบนี้: ส่งกลับปรับปรุง', 'Round Result: Revision Requested')}
                            </span>
                          ))}
                        </div>
                        <span className="text-slate-500 tabular-nums">
                          {ver.uploadedBy} · {formatThaiDateTime(ver.uploadedAt, lang)}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {ver.files.map((file) => (
                          <div
                            key={file.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText className="h-3.5 w-3.5 shrink-0 text-crimson-600" aria-hidden="true" />
                              <span className="truncate text-sm font-bold text-navy-950">
                                {file.fileName}
                              </span>
                              <span className="text-xs text-slate-500 tabular-nums">
                                ({file.fileType} · {formatFileSize(file.fileSizeBytes)})
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                className={BTN.secondarySm}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('เปิดดูไฟล์', 'Preview')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void downloadProjectDocument(
                                    project,
                                    file,
                                    file.fileType === 'PDF',
                                  )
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

                      {roundComments.length > 0 && (
                        <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-2.5 text-xs text-slate-700 space-y-1">
                          {roundComments.map((rc) => (
                            <div key={rc.id}>
                              <p className="font-semibold text-navy-950">
                                {rc.authorName}: <span className="font-normal">{rc.comment}</span>
                              </p>
                              {rc.pageReferences && rc.pageReferences.length > 0 && (
                                <ul className="mt-1 ml-4 list-disc space-y-0.5">
                                  {rc.pageReferences.map((ref) => (
                                    <li key={ref.id}>
                                      <strong>
                                        {ref.targetType === 'page'
                                          ? `PDF หน้า ${ref.number}`
                                          : `PPT สไลด์ ${ref.number}`}
                                        :
                                      </strong>{' '}
                                      {ref.note}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3.5 text-xs text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {studyPhase === 'review' ? (
            <>
              {/* Page / Slide Reference Builder */}
          <div className="rounded-xl border border-navy-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
                <BookOpen className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                <span>
                  {t(
                    'ข้อเสนอแนะระบุเลขหน้า PDF / หมายเลขสไลด์ PPT (บังคับกรณีส่งกลับปรับปรุง)',
                    'PDF Page / PPT Slide Specific Feedback (required when requesting revision)',
                  )}
                </span>
              </p>
              <button type="button" onClick={handleAddRef} className={BTN.secondarySm}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('เพิ่มจุดแก้ไข', 'Add Page/Slide')}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {pageRefs.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-3">
                    <select
                      value={item.targetType}
                      onChange={(e) =>
                        handleUpdateRef(idx, 'targetType', e.target.value as 'page' | 'slide')
                      }
                      aria-label={t('ประเภทเอกสาร', 'Target document type')}
                      className={`block h-[40px] w-full text-xs ${SELECT_CLASS}`}
                    >
                      <option value="page">{t('PDF หน้า', 'PDF Page')}</option>
                      <option value="slide">{t('PPT สไลด์', 'PPT Slide')}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={item.number}
                      onChange={(e) => handleUpdateRef(idx, 'number', e.target.value)}
                      placeholder={t('เลขที่ เช่น 4', 'No. e.g. 4')}
                      aria-label={t('เลขหน้าหรือสไลด์', 'Page or slide number')}
                      className={`h-[40px] font-mono text-xs tabular-nums ${INPUT_CLASS}`}
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => handleUpdateRef(idx, 'note', e.target.value)}
                      placeholder={t(
                        'ระบุจุดที่ต้องการให้แก้ไขในหน้า/สไลด์นี้...',
                        'Describe what needs to be revised on this page/slide...',
                      )}
                      aria-label={t('รายละเอียดที่ต้องแก้ไข', 'Revision details')}
                      className={`h-[40px] text-xs ${INPUT_CLASS}`}
                    />
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveRef(idx)}
                      aria-label={t('ลบรายการนี้', 'Remove item')}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="judgeFullComment" className="block text-xs font-semibold text-slate-800">
              {t('สรุปข้อเสนอแนะภาพรวม (Comment / Coaching)', 'Overall Feedback & Coaching Summary')}
            </label>
            <textarea
              id="judgeFullComment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t(
                'เช่น ผลลัพธ์หลังการปรับกระบวนการชัดเจน แนะนำเพิ่มการวิเคราะห์ความยั่งยืน...',
                'e.g., Process redesign clearly reduced wait times. Add sustainability plan...',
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
                    'แนบไฟล์ PDF ที่ตีกลับ / มาร์กจุดแก้ไข (ไม่บังคับ)',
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

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => handleStudyDecision('revision_required')}
              className={BTN.dangerSoft}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t('ส่งกลับแก้ไข', 'Request Revision')}</span>
            </button>

            <button
              type="button"
              onClick={handleProceedToEvaluate}
              className={BTN.primary}
            >
              <span>{t('ผ่าน · ประเมินคะแนนต่อ', 'Pass & Evaluate')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
            </>
          ) : (
            /* STUDY Step 2: 5-Dimension Evaluation & Program Level (only shown after passing) */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>
                    {t(
                      `ผ่านการพิจารณา (${latestWorkGroup?.versionLabel ?? 'Result v1'}) · ขั้นตอนประเมินคะแนน 5 ด้าน`,
                      `Passed (${latestWorkGroup?.versionLabel ?? 'Result v1'}) · 5-Dimension Evaluation`,
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStudyPhase('review')}
                  className={BTN.secondarySm}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ย้อนกลับแก้ไขความเห็น', 'Back to Review')}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy-950">
                    {t(
                      'แบบประเมินผลงาน 5 ด้าน และระดับโครงการ (STUDY - ประเมินคะแนน)',
                      '5-Dimension Evaluation & Program Level (STUDY Scoring)',
                    )}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t(
                      'เกณฑ์ผ่านส่งประกวด: สมาชิก Working Team อย่างน้อย 2 ใน 3 คนเลือกระดับ CQI_INTERMEDIATE ขึ้นไป (ระบบจะยังไม่แสดงผลรวมจนกว่าสมาชิกประเมินครบ)',
                      'Contest eligibility requires at least 2 of 3 Working Team members selecting CQI_INTERMEDIATE or higher.',
                    )}
                  </p>
                </div>
                {evalSubmitted && (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    {t('บันทึกผลประเมินแล้ว · รอสมาชิกท่านอื่น', 'Evaluated · Awaiting other members')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {[
                  { key: 'Value', desc: t('คุณค่าและผลกระทบต่อคุณภาพบริการ', 'Value & service impact') },
                  { key: 'Acceptable', desc: t('การยอมรับจากผู้เกี่ยวข้องและมาตรฐานวิชาชีพ', 'Stakeholder acceptance') },
                  { key: 'Suitable', desc: t('ความเหมาะสมกับบริบทหน่วยงาน', 'Context suitability') },
                  { key: 'Feasible', desc: t('ความเป็นไปได้ในการนำไปปฏิบัติจริง', 'Practical feasibility') },
                  { key: 'Enduring', desc: t('ความยั่งยืนและการขยายผล', 'Sustainability & scalability') },
                ].map((dim) => (
                  <div
                    key={dim.key}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-4">
                      <p className="text-xs font-bold text-navy-950">{dim.key}</p>
                      <p className="text-[11px] text-slate-500">{dim.desc}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        disabled={evalSubmitted}
                        value={scores[dim.key]?.score ?? 0}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [dim.key]: {
                              ...prev[dim.key],
                              score: Math.min(20, Math.max(0, Number(e.target.value) || 0)),
                            },
                          }))
                        }
                        aria-label={`${dim.key} score`}
                        className={`${INPUT_CLASS} h-9 text-center font-mono text-xs`}
                        placeholder="0-20"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        disabled={evalSubmitted}
                        value={scores[dim.key]?.note ?? ''}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [dim.key]: { ...prev[dim.key], note: e.target.value },
                          }))
                        }
                        placeholder={t(`ข้อเสนอแนะด้าน ${dim.key}...`, `Comment for ${dim.key}...`)}
                        className={`${INPUT_CLASS} h-9 text-xs`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="programLevelSelect" className="text-xs font-semibold text-navy-900">
                    {t('ระดับโครงการ (Program Level):', 'Program Level:')}
                  </label>
                  <select
                    id="programLevelSelect"
                    disabled={evalSubmitted}
                    value={programLevel}
                    onChange={(e) => setProgramLevel(e.target.value as typeof programLevel)}
                    className={`${SELECT_CLASS} h-9 text-xs`}
                  >
                    <option value="">{t('เลือกระดับโครงการ...', 'Select Program Level...')}</option>
                    <option value="SIMPLE_INNOVATIVE">SIMPLE_INNOVATIVE</option>
                    <option value="CQI_INTERMEDIATE">CQI_INTERMEDIATE</option>
                    <option value="CQI_STRONGER">CQI_STRONGER</option>
                    <option value="R2R_RESEARCH">R2R_RESEARCH</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={evalSubmitted || !programLevel}
                  onClick={() => setConfirmEvalOpen(true)}
                  className={BTN.primary}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('บันทึกผลประเมิน', 'Submit Evaluation')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 text-sm text-amber-900">
          {!assignedToMe
            ? t(
                'โครงการนี้ถูกมอบหมายให้สมาชิก Working Team ท่านอื่นเป็นผู้พิจารณา',
                'This project is assigned to another Working Team member.',
              )
            : t(
                'โครงการนี้ไม่ได้อยู่ในคิวรอ Working Team ตรวจสอบในขณะนี้',
                'This project is not currently awaiting Working Team review.',
              )}
        </div>
      )}

      <ProjectDetailContent project={project} />

      <PageBackBottom />

      <ConfirmDialog
        open={confirmEvalOpen}
        title={t('ยืนยันการส่งผลประเมิน', 'Confirm Evaluation Submission')}
        description={t(
          `ยืนยันการส่งคะแนนประเมิน 5 ด้าน และระดับโครงการ "${programLevel}" ใช่หรือไม่?`,
          `Submit 5-dimension evaluation with Program Level "${programLevel}"?`,
        )}
        confirmLabel={t('ยืนยันส่งผลประเมิน', 'Submit Evaluation')}
        cancelLabel={t('ยกเลิก', 'Cancel')}
        onConfirm={() => {
          setConfirmEvalOpen(false);
          setEvalSubmitted(true);
          handleStudyDecision('approved');
        }}
        onCancel={() => setConfirmEvalOpen(false)}
      />

      <PdfPreviewModal
        project={project}
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
