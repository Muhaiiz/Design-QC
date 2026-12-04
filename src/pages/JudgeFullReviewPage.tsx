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
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type {
  DimensionScoreMap,
  EvaluationFormConfig,
  PageSlideReference,
  ProgramLevel,
  UploadedFileMeta,
} from '../types/quality';
import {
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  canJudgeStartReviewFull,
  formatFileSize,
  formatThaiDateTime,
  getApprovedWorkGroup,
  getEvaluationConfigMaxTotal,
  getItemMaxScore,
  getSectionEffectiveMaxScore,
  getStepFileVersions,
  getStep3StudyApprovalProgress,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

function buildInitialScoresFromConfig(config: EvaluationFormConfig): DimensionScoreMap {
  const map: DimensionScoreMap = {};
  for (const sec of config.sections) {
    if (sec.subItems.length > 0) {
      const sectionRatingFallback =
        sec.scoreType === 'rating' ? sec.ratingOptions : undefined;
      for (const sub of sec.subItems) {
        const subOpts =
          sub.ratingOptions && sub.ratingOptions.length > 0
            ? sub.ratingOptions
            : sectionRatingFallback;
        map[sub.id] = {
          score: 0,
          note: '',
          title: sub.title,
          maxScore:
            sec.scoreType === 'rating'
              ? getItemMaxScore({
                  scoreType: 'rating',
                  maxScore: sub.maxScore,
                  ratingOptions: subOpts,
                })
              : Math.max(0, Number(sub.maxScore) || 0),
        };
      }
    } else {
      map[sec.id] = {
        score: 0,
        note: '',
        title: sec.title,
        maxScore: getSectionEffectiveMaxScore(sec),
      };
    }
  }
  return map;
}

export function JudgeFullReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const {
    projects,
    accounts,
    evaluationConfig,
    currentUser,
    judgeStartDetailedReview,
    judgeReviewDetailed,
    judgeReviewFinalChange,
  } = useQuality();

  const project = projects.find((p) => p.id === id);
  const [comment, setComment] = useState('');
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [pageRefs, setPageRefs] = useState<PageSlideReference[]>([
    { id: `ref-${Date.now()}`, targetType: 'page', number: '', note: '' },
  ]);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);
  const [studyPhase, setStudyPhase] = useState<'review' | 'evaluate'>('review');

  // STUDY Step 2: Dynamic Criteria Evaluation & Mandatory Program Level
  const [scores, setScores] = useState<DimensionScoreMap>(() =>
    buildInitialScoresFromConfig(evaluationConfig),
  );
  const [scoreInputs, setScoreInputs] = useState<Record<string, string>>({});
  const [programLevel, setProgramLevel] = useState<'' | ProgramLevel>('');
  const [evalSubmitted, setEvalSubmitted] = useState(false);
  const [confirmEvalOpen, setConfirmEvalOpen] = useState(false);

  useEffect(() => {
    if (!evalSubmitted) {
      setScores(buildInitialScoresFromConfig(evaluationConfig));
      setScoreInputs({});
    }
  }, [evaluationConfig, evalSubmitted]);

  const handleNumericScoreChange = (
    itemId: string,
    title: string,
    maxScore: number,
    raw: string,
  ) => {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly === '') {
      setScoreInputs((prev) => ({ ...prev, [itemId]: '' }));
      setScores((prev) => ({
        ...prev,
        [itemId]: { ...prev[itemId], score: 0, title, maxScore },
      }));
      return;
    }
    const clamped = Math.min(maxScore, Math.max(0, Number(digitsOnly)));
    setScoreInputs((prev) => ({ ...prev, [itemId]: String(clamped) }));
    setScores((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], score: clamped, title, maxScore },
    }));
  };

  const clearNumericScoreDraft = (itemId: string) => {
    setScoreInputs((prev) => {
      if (!(itemId in prev)) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const evaluationMaxTotal = getEvaluationConfigMaxTotal(evaluationConfig);
  const evaluationTotalScore = Object.values(scores).reduce(
    (sum, entry) => sum + (entry?.score ?? 0),
    0,
  );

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
  const studyApproval = getStep3StudyApprovalProgress(project);
  const hasAlreadyApprovedStudy = Boolean(
    currentUser && studyApproval.reviewedJudgeIds.includes(currentUser.id),
  );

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
    if (decision === 'approved' && !programLevel) {
      setErrorMsg(
        t('กรุณาเลือกระดับโครงการ (Program Level) ก่อนส่งผลประเมิน', 'Please select a Program Level before submitting.'),
      );
      return;
    }
    const res = judgeReviewDetailed(
      project.id,
      decision,
      comment,
      pageRefs,
      attachmentFiles.length > 0
        ? attachmentFiles.map((file) => ({
            fileName: file.name,
            fileType: 'PDF' as const,
            fileSizeBytes: file.size,
            blob: file,
          }))
        : undefined,
      decision === 'approved' && programLevel
        ? { scores, programLevel }
        : undefined,
    );
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกผลการพิจารณาได้', 'Unable to save review decision.'));
      return;
    }
    setEvalSubmitted(true);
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
                  Step 3: Study · Working Team
                </p>
                {latestWorkGroup && (
                  <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {latestWorkGroup.versionLabel}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-lg font-bold text-navy-950">
                {t('ตรวจสอบผลงานฉบับเต็ม (STUDY)', 'Review Full Submission (STUDY)')}
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                {t(
                  'พิจารณาไฟล์ผลงานและให้ข้อเสนอแนะ (หากผ่านจะเข้าสู่การประเมินคะแนน 5 ด้าน)',
                  'Review the submission and provide feedback; passing advances to 5-dimension scoring.',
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
          {studyApproval.teamIds.length > 0 && (
            <div className="rounded-xl border border-navy-200/80 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-navy-900">
                  {t(
                    `ความคืบหน้าการตรวจและประเมิน (${studyApproval.currentVer})`,
                    `Review & Scoring Progress (${studyApproval.currentVer})`,
                  )}
                </p>
                <span className="font-mono text-xs font-semibold text-navy-700 tabular-nums">
                  {studyApproval.reviewedCount} / {studyApproval.requiredCount}{' '}
                  {t('คน', 'completed')}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {studyApproval.teamIds.map((memberId) => {
                  const member = accounts.find((a) => a.id === memberId);
                  const isDone = studyApproval.reviewedJudgeIds.includes(memberId);
                  return (
                    <span
                      key={memberId}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        isDone
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                          : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {isDone && (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      )}
                      <span>{member?.name ?? memberId}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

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

                      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                        {ver.files.map((file) => (
                          <li
                            key={file.id}
                            className="flex flex-col justify-between gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                                <FileText className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-navy-950 sm:text-sm">
                                  {file.fileName}
                                </p>
                                <p className="text-[11px] text-slate-500 tabular-nums">
                                  {file.fileType} · {formatFileSize(file.fileSizeBytes)}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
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
                                className={BTN.secondarySm}
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('ดาวน์โหลด', 'Download')}</span>
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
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

          {hasAlreadyApprovedStudy ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                {t(
                  `คุณได้ตรวจและประเมินผลงาน (${studyApproval.currentVer}) เรียบร้อยแล้ว · กำลังรอสมาชิก Working Team ท่านอื่นพิจารณาให้ครบทุกคน (${studyApproval.reviewedCount}/${studyApproval.requiredCount} คน)`,
                  `You have already reviewed and scored ${studyApproval.currentVer}. Waiting for remaining Working Team members (${studyApproval.reviewedCount}/${studyApproval.requiredCount}).`,
                )}
              </span>
            </div>
          ) : studyPhase === 'review' ? (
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

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800">
                {t(
                  'แนบไฟล์ PDF ประกอบข้อเสนอแนะ (ไม่บังคับ)',
                  'Annotated Feedback PDFs (Optional)',
                )}
              </p>
              {attachmentFiles.length > 0 && (
                <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                  {t(`${attachmentFiles.length} ไฟล์`, `${attachmentFiles.length} file(s)`)}
                </span>
              )}
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const picked = Array.from(e.dataTransfer.files ?? []);
                const invalid = picked.find((f) => !f.name.toLowerCase().endsWith('.pdf'));
                if (invalid) {
                  setErrorMsg(t('รองรับเฉพาะไฟล์ PDF เท่านั้น', 'Only PDF files are supported.'));
                  return;
                }
                setErrorMsg('');
                setAttachmentFiles((prev) => {
                  const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
                  return [
                    ...prev,
                    ...picked.filter((f) => !existingKeys.has(`${f.name}-${f.size}`)),
                  ];
                });
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy-200/90 bg-slate-50/60 px-4 py-5 text-center transition-colors hover:border-navy-400 hover:bg-navy-50/35"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-navy-700 shadow-2xs ring-1 ring-slate-200/80">
                <Upload className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-navy-950">
                  {attachmentFiles.length > 0
                    ? t('คลิกเพื่อเพิ่มไฟล์ PDF หรือลากมาวางที่นี่', 'Click to add more PDFs or drag & drop')
                    : t('คลิกเพื่อเลือกไฟล์ PDF หรือลากมาวางที่นี่', 'Click to choose PDF files or drag & drop')}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {t('รองรับเฉพาะไฟล์ .pdf · เลือกได้หลายไฟล์พร้อมกัน', 'PDF only · Multiple files supported')}
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  const invalid = picked.find((f) => !f.name.toLowerCase().endsWith('.pdf'));
                  if (invalid) {
                    setErrorMsg(t('รองรับเฉพาะไฟล์ PDF เท่านั้น', 'Only PDF files are supported.'));
                    e.target.value = '';
                    return;
                  }
                  setErrorMsg('');
                  setAttachmentFiles((prev) => {
                    const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
                    return [
                      ...prev,
                      ...picked.filter((f) => !existingKeys.has(`${f.name}-${f.size}`)),
                    ];
                  });
                  e.target.value = '';
                }}
              />
            </label>

            {attachmentFiles.length > 0 && (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                {attachmentFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${file.size}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crimson-50 text-crimson-600">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-navy-950">{file.name}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          PDF · {formatFileSize(file.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachmentFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ลบ', 'Remove')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
                      `ผ่านการพิจารณา (${latestWorkGroup?.versionLabel ?? 'Result v1.1'}) · ขั้นตอนประเมินคะแนน 5 ด้าน`,
                      `Passed (${latestWorkGroup?.versionLabel ?? 'Result v1.1'}) · 5-Dimension Evaluation`,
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
                      'แบบประเมินผลงาน และระดับโครงการ (STUDY - ประเมินคะแนน)',
                      'Evaluation Criteria & Program Level (STUDY Scoring)',
                    )}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t(
                      'เมื่อ Working Team ทุกคนประเมินครบ โครงการจะถูกส่งตรงให้ Admin ตรวจสอบและปิดโครงการทันที (เกณฑ์ส่งประกวด: ไม่เป็น Simple/Innovative อย่างน้อย 2 ใน 3)',
                      'Once all Working Team members submit, the project goes directly to Admin for closure (2/3 non-Simple rule).',
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-navy-50 px-3 py-1 font-mono text-xs font-bold text-navy-900 ring-1 ring-navy-200">
                    {t(
                      `รวมคะแนน: ${evaluationTotalScore} / ${evaluationMaxTotal}`,
                      `Total: ${evaluationTotalScore} / ${evaluationMaxTotal}`,
                    )}
                  </span>
                  {evalSubmitted && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      {t('บันทึกผลประเมินแล้ว · รอสมาชิกท่านอื่น', 'Evaluated · Awaiting other members')}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {evaluationConfig.sections.map((section, secIdx) => {
                  const secMax = getSectionEffectiveMaxScore(section);
                  const hasSubItems = section.subItems.length > 0;
                  const sectionScore = hasSubItems
                    ? section.subItems.reduce((sum, si) => sum + (scores[si.id]?.score ?? 0), 0)
                    : (scores[section.id]?.score ?? 0);
                  const secEntry = scores[section.id] ?? {
                    score: 0,
                    note: '',
                    title: section.title,
                    maxScore: secMax,
                  };

                  return (
                    <div
                      key={section.id}
                      className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-navy-950">
                            {evaluationConfig.sections.length > 1
                              ? `${secIdx + 1}. ${section.title}`
                              : section.title}
                          </p>
                          {section.description && (
                            <p className="mt-0.5 text-[11px] text-slate-500">{section.description}</p>
                          )}
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-navy-900">
                          {sectionScore} / {secMax}
                        </span>
                      </div>

                      {!hasSubItems && section.scoreType === 'numeric' && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                          <div className="flex items-center gap-2 sm:col-span-3">
                            <input
                              type="text"
                              inputMode="numeric"
                              disabled={evalSubmitted}
                              value={scoreInputs[section.id] ?? String(secEntry.score)}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                handleNumericScoreChange(
                                  section.id,
                                  section.title,
                                  secMax,
                                  e.target.value,
                                )
                              }
                              onBlur={() => clearNumericScoreDraft(section.id)}
                              aria-label={`${section.title} score`}
                              className={`${INPUT_CLASS} h-9 text-center font-mono text-sm font-semibold`}
                              placeholder={`0-${secMax}`}
                            />
                            <span className="shrink-0 font-mono text-xs text-slate-500">/ {secMax}</span>
                          </div>
                          <div className="sm:col-span-9">
                            <input
                              type="text"
                              disabled={evalSubmitted}
                              value={secEntry.note ?? ''}
                              onChange={(e) =>
                                setScores((prev) => ({
                                  ...prev,
                                  [section.id]: {
                                    ...prev[section.id],
                                    note: e.target.value,
                                    title: section.title,
                                    maxScore: secMax,
                                  },
                                }))
                              }
                              placeholder={t(
                                `ข้อเสนอแนะด้าน ${section.title}...`,
                                `Comment for ${section.title}...`,
                              )}
                              className={`${INPUT_CLASS} h-9 text-xs`}
                            />
                          </div>
                        </div>
                      )}

                      {!hasSubItems && section.scoreType === 'rating' && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-2">
                            {(section.ratingOptions ?? []).map((opt) => {
                              const selected =
                                secEntry.ratingLabel === opt.label && secEntry.score === opt.score;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={evalSubmitted}
                                  onClick={() =>
                                    setScores((prev) => ({
                                      ...prev,
                                      [section.id]: {
                                        ...prev[section.id],
                                        score: opt.score,
                                        ratingLabel: opt.label,
                                        title: section.title,
                                        maxScore: secMax,
                                      },
                                    }))
                                  }
                                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                                    selected
                                      ? 'border-navy-900 bg-navy-900 text-white shadow-2xs'
                                      : 'border-slate-200 bg-slate-50 text-navy-900 hover:border-navy-300 hover:bg-navy-50/50'
                                  }`}
                                >
                                  {opt.label}{' '}
                                  <span className="font-mono opacity-80">({opt.score})</span>
                                </button>
                              );
                            })}
                          </div>
                          <input
                            type="text"
                            disabled={evalSubmitted}
                            value={secEntry.note ?? ''}
                            onChange={(e) =>
                              setScores((prev) => ({
                                ...prev,
                                [section.id]: {
                                  ...prev[section.id],
                                  note: e.target.value,
                                  title: section.title,
                                  maxScore: secMax,
                                },
                              }))
                            }
                            placeholder={t(
                              `ข้อเสนอแนะด้าน ${section.title}...`,
                              `Comment for ${section.title}...`,
                            )}
                            className={`${INPUT_CLASS} h-9 text-xs`}
                          />
                        </div>
                      )}

                      {hasSubItems && (
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                          {section.subItems.map((sub, subIdx) => {
                            const subScoreType = section.scoreType;
                            const subRatingOpts =
                              sub.ratingOptions && sub.ratingOptions.length > 0
                                ? sub.ratingOptions
                                : section.ratingOptions ?? [];
                            const subMax =
                              subScoreType === 'rating'
                                ? getItemMaxScore({
                                    scoreType: 'rating',
                                    maxScore: section.maxScore,
                                    ratingOptions: subRatingOpts,
                                  })
                                : Math.max(0, Number(sub.maxScore) || 0);
                            const currentSub = scores[sub.id] ?? {
                              score: 0,
                              note: '',
                              title: sub.title,
                              maxScore: subMax,
                            };

                            return subScoreType === 'numeric' ? (
                              <div
                                key={sub.id}
                                className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-12 sm:items-center"
                              >
                                <div className="min-w-0 sm:col-span-5">
                                  <p className="text-xs font-bold text-navy-950">
                                    {subIdx + 1}. {sub.title}
                                  </p>
                                  {sub.description && (
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      {sub.description}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 sm:col-span-2 sm:justify-center">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    disabled={evalSubmitted}
                                    value={scoreInputs[sub.id] ?? String(currentSub.score)}
                                    onFocus={(e) => e.currentTarget.select()}
                                    onChange={(e) =>
                                      handleNumericScoreChange(
                                        sub.id,
                                        sub.title,
                                        subMax,
                                        e.target.value,
                                      )
                                    }
                                    onBlur={() => clearNumericScoreDraft(sub.id)}
                                    aria-label={`${sub.title} score`}
                                    placeholder={`0-${subMax}`}
                                    className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center font-mono text-sm font-semibold text-navy-950 focus:border-navy-500 focus:outline-none"
                                  />
                                  <span className="shrink-0 font-mono text-xs text-slate-400">
                                    / {subMax}
                                  </span>
                                </div>
                                <div className="sm:col-span-5">
                                  <input
                                    type="text"
                                    disabled={evalSubmitted}
                                    value={currentSub.note ?? ''}
                                    onChange={(e) =>
                                      setScores((prev) => ({
                                        ...prev,
                                        [sub.id]: {
                                          ...prev[sub.id],
                                          note: e.target.value,
                                          title: sub.title,
                                          maxScore: subMax,
                                        },
                                      }))
                                    }
                                    placeholder={t(
                                      `ข้อเสนอแนะด้าน ${sub.title}...`,
                                      `Comment for ${sub.title}...`,
                                    )}
                                    className={`${INPUT_CLASS} h-9 text-xs`}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div key={sub.id} className="space-y-2.5 p-3.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-navy-950">
                                      {subIdx + 1}. {sub.title}
                                    </p>
                                    {sub.description && (
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        {sub.description}
                                      </p>
                                    )}
                                  </div>
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-navy-900">
                                    {currentSub.score} / {subMax}
                                  </span>
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="flex flex-wrap gap-1.5">
                                    {subRatingOpts.map((opt) => {
                                      const selected =
                                        currentSub.ratingLabel === opt.label &&
                                        currentSub.score === opt.score;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          disabled={evalSubmitted}
                                          onClick={() =>
                                            setScores((prev) => ({
                                              ...prev,
                                              [sub.id]: {
                                                ...prev[sub.id],
                                                score: opt.score,
                                                ratingLabel: opt.label,
                                                title: sub.title,
                                                maxScore: subMax,
                                              },
                                            }))
                                          }
                                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                                            selected
                                              ? 'border-navy-900 bg-navy-900 text-white'
                                              : 'border-slate-200 bg-slate-50 text-navy-900 hover:bg-navy-50'
                                          }`}
                                        >
                                          {opt.label}{' '}
                                          <span className="font-mono opacity-75">({opt.score})</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <input
                                    type="text"
                                    disabled={evalSubmitted}
                                    value={currentSub.note ?? ''}
                                    onChange={(e) =>
                                      setScores((prev) => ({
                                        ...prev,
                                        [sub.id]: {
                                          ...prev[sub.id],
                                          note: e.target.value,
                                          title: sub.title,
                                          maxScore: subMax,
                                        },
                                      }))
                                    }
                                    placeholder={t(
                                      `ข้อเสนอแนะด้าน ${sub.title}...`,
                                      `Comment for ${sub.title}...`,
                                    )}
                                    className={`${INPUT_CLASS} h-9 text-xs sm:max-w-xs`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-navy-200 bg-navy-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <label htmlFor="programLevelSelect" className="text-xs font-bold text-navy-950">
                    {evaluationConfig.programLevelTitle}:
                  </label>
                  {evaluationConfig.programLevelDescription && (
                    <p className="text-[11px] text-slate-600">
                      {evaluationConfig.programLevelDescription}
                    </p>
                  )}
                  <select
                    id="programLevelSelect"
                    disabled={evalSubmitted}
                    value={programLevel}
                    onChange={(e) => setProgramLevel(e.target.value as typeof programLevel)}
                    className={`${SELECT_CLASS} mt-1 h-9 text-xs sm:max-w-md`}
                  >
                    <option value="">{t('เลือกระดับโครงการ...', 'Select Program Level...')}</option>
                    {evaluationConfig.programLevelOptions.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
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
