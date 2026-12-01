import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileEdit,
  FileText,
  FileUp,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { UploadedFileMeta } from '../types/quality';
import {
  canUserSubmitFinal,
  detectAllowedPresentationFileType,
  formatFileSize,
  formatThaiDateTime,
  formatVersionLabel,
  getApprovedWorkGroup,
  getNextStepVersionNumber,
  getStepFileVersions,
  validateWorkFile,
} from '../utils/workflowEngine';

export function UserFinalSubmissionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    projects,
    currentUser,
    confirmApprovedFinalFile,
    uploadReplacedFinalFile,
  } = useQuality();
  const { lang, t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  const [mode, setMode] = useState<'confirm' | 'replace'>(() =>
    project?.status === 'Final Revision Required' ? 'replace' : 'confirm',
  );
  const [selectedFiles, setSelectedFiles] = useState<
    {
      fileName: string;
      fileType: 'PDF' | 'PPT';
      fileSizeBytes: number;
      blob?: Blob;
    }[]
  >([]);
  const [isSubstantiveChange, setIsSubstantiveChange] = useState(false);
  const [changeNote, setChangeNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ระบุ', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  const isOwner = currentUser?.id === project.ownerUserId;
  const allowed = isOwner && canUserSubmitFinal(project);
  const approvedGroup = getApprovedWorkGroup(project);
  const previousFinalVersions = getStepFileVersions(project, 4);
  const nextFinalVersionNumber = getNextStepVersionNumber(project, 4);
  const nextFinalVersionLabel = formatVersionLabel(4, nextFinalVersionNumber);

  const judgeStep3Comments = project.comments.filter(
    (c) => c.authorRole === 'judge' && c.step === 3,
  );
  const step4RevisionComments = project.comments.filter(
    (c) => c.step === 4 && c.decision === 'revision_required',
  );

  const handleConfirmOriginal = () => {
    setErrorMsg('');
    const res = confirmApprovedFinalFile(project.id);
    if (!res.ok) {
      setErrorMsg(
        res.error || t('ไม่สามารถยืนยันไฟล์ฉบับเดิมได้', 'Unable to confirm original approved file.'),
      );
      return;
    }
    navigate(`/user/projects/${project.id}`);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;

    const next = [...selectedFiles];
    for (const file of picked) {
      if (next.length >= 3) {
        setErrorMsg(t('แนบไฟล์ได้สูงสุด 3 ไฟล์ต่อรอบ', 'You can attach up to 3 files per version.'));
        break;
      }
      const detected = detectAllowedPresentationFileType(file.name);
      if (!detected) {
        setErrorMsg(
          t(
            'รองรับเฉพาะไฟล์ .pdf, .ppt หรือ .pptx เท่านั้น',
            'Only .pdf, .ppt, or .pptx files are supported.',
          ),
        );
        continue;
      }
      const check = await validateWorkFile(file, file.name, file.size);
      if (!check.ok) {
        setErrorMsg(check.reason || t('ไฟล์ไม่สมบูรณ์หรือเปิดอ่านไม่ได้', 'File validation failed.'));
        continue;
      }
      next.push({
        fileName: file.name,
        fileType: detected,
        fileSizeBytes: file.size || 2890000,
        blob: file,
      });
    }
    setSelectedFiles(next);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setErrorMsg('');
  };

  const handleSubmitReplacement = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const res = uploadReplacedFinalFile(project.id, {
      files: selectedFiles,
      isSubstantiveChange,
      changeNote,
    });

    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกไฟล์ฉบับสุดท้ายได้', 'Unable to upload final file.'));
      return;
    }

    navigate(`/user/projects/${project.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBackTop />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy-200/70 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs font-semibold text-crimson-600">
              Step 4 (Closed) · {project.projectCode}
            </p>
            {approvedGroup && (
              <span className="rounded-md bg-emerald-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                {t(
                  `อนุมัติจาก STUDY: ${approvedGroup.versionLabel}`,
                  `Approved in STUDY: ${approvedGroup.versionLabel}`,
                )}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {project.status === 'Final Revision Required'
              ? t('แก้ไขเอกสารฉบับสุดท้ายภายในขั้น CLOSED', 'Revise Final Document Within CLOSED')
              : t(
                  'ตรวจสอบและยืนยันไฟล์ผลงานฉบับสุดท้าย (CLOSED)',
                  'Verify & Confirm Final Deliverable File (CLOSED)',
                )}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ระบบดึงไฟล์ล่าสุดที่ Judge อนุมัติจากขั้น STUDY มาให้ตรวจสอบอัตโนมัติ (ไม่ต้องปรับปรุงบทคัดย่อและไม่ต้องอัปโหลดซ้ำหากใช้ไฟล์เดิม)',
              'The latest Judge-approved file from STUDY is loaded automatically. Confirm the original file or upload an updated file.',
            )}
          </p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      {/* Step 4 Admin / Judge Revision Notice (Closed-only loop!) */}
      {step4RevisionComments.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-950">
            <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <span>
              {t(
                'รายการที่ขอให้แก้ไขภายในขั้นตอน CLOSED (ไม่ย้อนกลับ DO / STUDY)',
                'Revision Request Within Step 4 CLOSED (Does Not Return to DO / STUDY)',
              )}
            </span>
          </div>
          {[...step4RevisionComments].reverse().map((cmt) => (
            <div key={cmt.id} className="rounded-xl border border-rose-200/70 bg-white p-3.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-navy-950">
                  {cmt.authorName} ({cmt.authorRole === 'admin' ? 'Admin' : 'Judge'})
                </span>
                <span className="tabular-nums">{formatThaiDateTime(cmt.createdAt, lang)}</span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-800">{cmt.comment}</p>
            </div>
          ))}
        </div>
      )}

      {/* Judge Step 3 Approval & Coaching Comments */}
      {judgeStep3Comments.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-navy-200 bg-navy-50/75 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-navy-950">
            <MessageSquareText className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <span>
              {t(
                'ผลการพิจารณาและข้อเสนอแนะจาก Judge (Step 3: Study)',
                'Judge Approval & Coaching Notes (Step 3: Study)',
              )}
            </span>
          </div>
          {[...judgeStep3Comments].reverse().map((cmt) => (
            <div key={cmt.id} className="space-y-1.5 rounded-xl border border-navy-200/70 bg-white p-3.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-navy-950">{cmt.authorName}</span>
                  {cmt.fileVersion && (
                    <span className="rounded bg-emerald-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {cmt.fileVersion}
                    </span>
                  )}
                </div>
                <span className="tabular-nums">{formatThaiDateTime(cmt.createdAt, lang)}</span>
              </div>
              <p className="leading-relaxed text-slate-800">{cmt.comment}</p>
              {cmt.pageReferences && cmt.pageReferences.length > 0 && (
                <ul className="mt-1 space-y-1 text-xs text-slate-700">
                  {cmt.pageReferences.map((ref) => (
                    <li key={ref.id} className="flex items-start gap-1.5">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson-600" aria-hidden="true" />
                      <span>
                        <strong>
                          {ref.targetType === 'page'
                            ? `PDF หน้า ${ref.number}`
                            : `PPT สไลด์ ${ref.number}`}
                          :
                        </strong>{' '}
                        {ref.note}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Automatically Pulled Approved File from STUDY */}
      <div className={`${CARD_CLASS} p-6 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {t(
                  `ไฟล์ผลงานล่าสุดที่ Judge อนุมัติจากขั้น STUDY (${approvedGroup?.versionLabel ?? 'Work v1'})`,
                  `Latest Judge-Approved File from STUDY (${approvedGroup?.versionLabel ?? 'Work v1'})`,
                )}
              </h2>
              <p className="text-xs text-slate-600">
                {t(
                  'สามารถเปิดดู ดาวน์โหลด และตรวจสอบไฟล์ก่อนเลือกยืนยันไฟล์เดิมหรือแก้ไขไฟล์',
                  'Preview and download to verify before confirming as final or uploading a revised file.',
                )}
              </p>
            </div>
          </div>
        </div>

        {approvedGroup && approvedGroup.files.length > 0 ? (
          <div className="space-y-2.5">
            {approvedGroup.files.map((file) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/90 bg-emerald-50/45 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-emerald-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {approvedGroup.versionLabel} · Approved
                      </span>
                      <p className="truncate text-sm font-bold text-navy-950">{file.fileName}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                      {file.fileType} · {formatFileSize(file.fileSizeBytes)} ·{' '}
                      {t('ส่งเมื่อ', 'Uploaded')} {formatThaiDateTime(file.uploadedAt, lang)}
                    </p>
                  </div>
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
        ) : (
          <p className="text-sm text-slate-500">
            {t('ไม่พบไฟล์จากขั้น STUDY', 'No approved STUDY file found.')}
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!allowed ? (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-900">
            {!isOwner
              ? t(
                  'เฉพาะผู้รับผิดชอบโครงการเท่านั้นที่สามารถยืนยันหรือแก้ไขไฟล์ฉบับสุดท้ายได้',
                  'Only the project owner can confirm or replace the final file.',
                )
              : t(
                  'โครงการนี้ยืนยันไฟล์ฉบับสุดท้ายแล้ว (รอ Admin หรือ Judge ดำเนินการต่อ)',
                  'Final file already submitted for review.',
                )}
          </div>
        ) : (
          <div className="space-y-5 border-t border-navy-100 pt-5">
            <p className="text-sm font-bold text-navy-950">
              {t(
                'เลือกการดำเนินการสำหรับไฟล์ผลงานฉบับสุดท้าย:',
                'Choose how to proceed with your final deliverable file:',
              )}
            </p>

            {/* Two Primary Action Buttons: "ยืนยันไฟล์เดิม" & "แก้ไขไฟล์" */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setMode('confirm');
                  setErrorMsg('');
                }}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                  mode === 'confirm'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-4 ring-emerald-600/10'
                    : 'border-navy-200 bg-white hover:border-navy-400'
                }`}
              >
                <CheckCircle2
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    mode === 'confirm' ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-navy-950">
                    {t('ยืนยันไฟล์เดิม', 'Confirm Original Approved File')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t(
                      `ใช้ไฟล์ ${approvedGroup?.versionLabel ?? 'ล่าสุด'} ที่ Judge อนุมัติเป็นฉบับสุดท้ายทันที ไม่ต้องอัปโหลดซ้ำ`,
                      `Use ${approvedGroup?.versionLabel ?? 'approved file'} directly without re-uploading.`,
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('replace');
                  setErrorMsg('');
                }}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                  mode === 'replace'
                    ? 'border-navy-900 bg-navy-50/75 ring-4 ring-navy-900/10'
                    : 'border-navy-200 bg-white hover:border-navy-400'
                }`}
              >
                <FileEdit
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    mode === 'replace' ? 'text-crimson-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-navy-950">
                    {t('แก้ไขไฟล์', 'Replace / Upload New File')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t(
                      `อัปโหลดไฟล์ PDF/PPT ใหม่เป็น ${nextFinalVersionLabel} (เก็บไฟล์ที่ Judge เคยอนุมัติไว้ครบถ้วน)`,
                      `Upload a new PDF/PPT as ${nextFinalVersionLabel} without overwriting approved files.`,
                    )}
                  </p>
                </div>
              </button>
            </div>

            {mode === 'confirm' ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs leading-relaxed text-emerald-950">
                  <p className="font-bold">
                    {t('พร้อมยืนยันใช้ไฟล์เดิมเป็นผลงานฉบับสุดท้าย', 'Ready to confirm approved file')}
                  </p>
                  <p className="mt-0.5 text-emerald-900/80">
                    {t(
                      'เมื่อกดยืนยัน ระบบจะบันทึกวัน-เวลาที่ยืนยันและแจ้งเตือน Admin เพื่อตรวจสอบความครบถ้วนของเอกสารทันที',
                      'Records confirmation timestamp and notifies Admin for document verification.',
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmOriginal}
                  className={`${BTN.emerald} shrink-0 px-5 py-2.5`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ยืนยันไฟล์เดิม', 'Confirm Original File')}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitReplacement}
                className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/35 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy-950">
                    {t(
                      `อัปโหลดไฟล์ฉบับสุดท้ายใหม่ (${nextFinalVersionLabel} · PDF / PPT)`,
                      `Upload New Final File (${nextFinalVersionLabel} · PDF / PPT)`,
                    )}
                  </p>
                  {previousFinalVersions.length > 0 && (
                    <span className="text-xs text-slate-500">
                      {t(
                        `เก็บประวัติแล้ว ${previousFinalVersions.length} เวอร์ชัน`,
                        `${previousFinalVersions.length} prior final version(s) preserved`,
                      )}
                    </span>
                  )}
                </div>

                <label
                  htmlFor="finalFileInput"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-navy-300 bg-white px-6 py-6 text-center transition-all duration-150 hover:border-crimson-600 hover:bg-crimson-50/35"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
                    <FileUp className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-navy-950">
                    {t(
                      `คลิกเพื่อเลือกไฟล์ใหม่ (${selectedFiles.length} / 3 ไฟล์)`,
                      `Click to choose new file(s) (${selectedFiles.length} / 3)`,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t(
                      'รองรับ .pdf, .ppt, .pptx ระบบตรวจสอบความสมบูรณ์ไฟล์และบันทึกเป็น Version ใหม่โดยไม่ทับไฟล์ที่ Judge อนุมัติ',
                      'Supports .pdf, .ppt, .pptx. Saved as a new version without overwriting approved files.',
                    )}
                  </p>
                  <input
                    id="finalFileInput"
                    type="file"
                    multiple
                    accept=".pdf,.ppt,.pptx"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {selectedFiles.length > 0 && (
                  <div className="space-y-2">
                    {selectedFiles.map((file, idx) => (
                      <div
                        key={`${file.fileName}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {file.fileName}
                            </p>
                            <p className="text-xs text-slate-600 tabular-nums">
                              {nextFinalVersionLabel} · {file.fileType} ·{' '}
                              {formatFileSize(file.fileSizeBytes)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(idx)}
                          className={BTN.dangerSm}
                        >
                          {t('ลบไฟล์', 'Remove')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Substantive Change Gate Toggle */}
                <div className="rounded-xl border border-navy-200/80 bg-white p-4 space-y-3">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSubstantiveChange}
                      onChange={(e) => setIsSubstantiveChange(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-crimson-600"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-navy-950">
                        {t(
                          'มีการเปลี่ยนแปลงสาระสำคัญของโครงการ (ต้องให้ Judge พิจารณาก่อนนำไปใช้เป็นฉบับสุดท้าย)',
                          'Contains substantive project changes (route to Judge for approval first)',
                        )}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        {t(
                          'หากเป็นการปรับรูปแบบหรือแก้ไขเอกสารทั่วไป ไม่ต้องติ๊กช่องนี้ ระบบจะส่งให้ Admin ตรวจในขั้น CLOSED ทันที',
                          'Leave unchecked for formatting or minor document fixes (goes directly to Admin within CLOSED).',
                        )}
                      </p>
                    </div>
                  </label>

                  <div>
                    <label htmlFor="finalChangeNote" className="block text-xs font-semibold text-slate-700">
                      {isSubstantiveChange
                        ? t('ระบุสาระสำคัญที่เปลี่ยนแปลงเพื่อให้ Judge พิจารณา *', 'Describe substantive changes for Judge *')
                        : t('หมายเหตุการอัปโหลดไฟล์ใหม่ (ถ้ามี)', 'Optional note on updated file')}
                    </label>
                    <input
                      id="finalChangeNote"
                      type="text"
                      value={changeNote}
                      onChange={(e) => setChangeNote(e.target.value)}
                      placeholder={t(
                        'เช่น ปรับสไลด์สรุปตัวเลขรอบสุดท้าย หรืออธิบายส่วนที่เปลี่ยนแปลง...',
                        'e.g., Updated final slide layout or describe changes...',
                      )}
                      className={`mt-1 py-2 text-xs ${INPUT_CLASS}`}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button type="submit" className={BTN.primaryLg}>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isSubstantiveChange
                        ? t('อัปโหลดไฟล์ใหม่และส่งให้ Judge พิจารณา', 'Upload & Send to Judge for Review')
                        : t('อัปโหลดไฟล์ใหม่เป็นฉบับสุดท้ายให้ Admin ตรวจ', 'Upload New Final File for Admin Check')}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      <PageBackBottom />

      <PdfPreviewModal
        project={project}
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
