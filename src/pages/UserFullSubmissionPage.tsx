import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileUp,
  Layers,
  MessageSquareText,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canUserSubmitFull,
  detectAllowedPresentationFileType,
  formatFileSize,
  formatThaiDateTime,
  formatVersionLabel,
  getNextStepVersionNumber,
  getStepFileVersions,
  validateWorkFile,
} from '../utils/workflowEngine';

export function UserFullSubmissionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, currentUser, submitFullDocument } = useQuality();
  const { lang, t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  const [selectedFiles, setSelectedFiles] = useState<
    {
      fileName: string;
      fileType: 'PDF' | 'PPT';
      fileSizeBytes: number;
      blob?: Blob;
    }[]
  >([]);
  const [errorMsg, setErrorMsg] = useState('');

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
  const allowed = isOwner && canUserSubmitFull(project);
  const nextVersionNumber = getNextStepVersionNumber(project, 2);
  const nextVersionLabel = formatVersionLabel(2, nextVersionNumber);
  const previousVersions = getStepFileVersions(project, 2);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;

    const next = [...selectedFiles];
    for (const file of picked) {
      if (next.length >= 3) {
        setErrorMsg(t('แนบไฟล์ได้สูงสุด 3 ไฟล์ต่อรอบการส่ง', 'You can attach up to 3 files per version.'));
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
        setErrorMsg(check.reason || t('ไฟล์ไม่สมบูรณ์หรือเปิดอ่านไม่ได้', 'File failed validation check.'));
        continue;
      }
      next.push({
        fileName: file.name,
        fileType: detected,
        fileSizeBytes: file.size || 2450000,
        blob: file,
      });
    }
    setSelectedFiles(next);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (selectedFiles.length === 0) {
      setErrorMsg(
        t(
          'กรุณาเลือกไฟล์ผลงานฉบับเต็ม (.pdf หรือ .ppt/.pptx) อย่างน้อย 1 ไฟล์ก่อนกดส่ง',
          'Please select at least 1 full submission file (.pdf or .ppt/.pptx) before submitting.',
        ),
      );
      return;
    }
    const res = submitFullDocument(project.id, selectedFiles);
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถส่งผลงานฉบับเต็มได้', 'Unable to submit full report.'));
      return;
    }
    navigate(`/user/projects/${project.id}`);
  };

  const revisionComments = project.comments.filter(
    (c) => c.decision === 'revision_required' && (c.step === 2 || c.step === 3),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBackTop />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy-200/70 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs font-semibold text-crimson-600">
              Step 2 (Do) → Step 3 (Study) · {project.projectCode}
            </p>
            <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
              {t(`รอบอัปโหลด: ${nextVersionLabel}`, `Upload Version: ${nextVersionLabel}`)}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('ส่งผลงานฉบับเต็มตรงให้ Judge (PDF / PPT)', 'Submit Full Work Directly to Judge (PDF / PPT)')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {project.title}
            {project.assignedJudgeName
              ? ` · ${t('กรรมการผู้พิจารณา', 'Assigned Judge')}: ${project.assignedJudgeName}`
              : ''}
          </p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      {/* Judge Revision Feedback with Page/Slide References */}
      {revisionComments.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-900">
            <MessageSquareText className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <span>
              {t(
                'ข้อเสนอแนะจากคณะกรรมการ (Judge) ที่ต้องปรับปรุงก่อนส่งเวอร์ชันใหม่',
                'Judge Feedback to Address Before Uploading Next Version',
              )}
            </span>
          </div>
          {[...revisionComments].reverse().map((cmt) => (
            <div key={cmt.id} className="space-y-2 rounded-xl border border-rose-200/70 bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">
                    {cmt.authorName} ({cmt.authorRole === 'judge' ? 'Judge' : 'Admin'} · Step {cmt.step})
                  </span>
                  {cmt.fileVersion && (
                    <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {cmt.fileVersion}
                    </span>
                  )}
                </div>
                <span className="tabular-nums">{formatThaiDateTime(cmt.createdAt, lang)}</span>
              </div>
              <p className="text-slate-800">{cmt.comment}</p>
              {cmt.pageReferences && cmt.pageReferences.length > 0 && (
                <div className="rounded-lg border border-rose-200/70 bg-rose-50/40 p-3 space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <BookOpen className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                    <span>{t('จุดที่ต้องแก้ไขตามเลขหน้า / สไลด์:', 'Page / Slide Revisions:')}</span>
                  </p>
                  <ul className="space-y-1 text-xs text-slate-800">
                    {cmt.pageReferences.map((ref) => (
                      <li key={ref.id} className="flex items-start gap-2">
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200">
                          {ref.targetType === 'page'
                            ? t(`PDF หน้า ${ref.number}`, `PDF Page ${ref.number}`)
                            : t(`PPT สไลด์ ${ref.number}`, `PPT Slide ${ref.number}`)}
                        </span>
                        <span className="pt-0.5">{ref.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!allowed ? (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-6 text-sm text-amber-900">
          {!isOwner
            ? t(
                'เฉพาะผู้รับผิดชอบโครงการเท่านั้นที่สามารถส่งผลงานฉบับเต็มได้',
                'Only the project owner can submit the full report.',
              )
            : t(
                'โครงการนี้ยังไม่เข้าสู่ขั้นตอน DO หรือส่งผลงานให้ Judge ตรวจสอบเรียบร้อยแล้ว',
                'This project is not currently open for Step 2 (Do) full submission.',
              )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`space-y-6 ${CARD_CLASS} p-6 sm:p-8`}>
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-sm text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {previousVersions.length > 0 && (
            <div className="rounded-xl border border-navy-200/70 bg-navy-50/45 p-4 space-y-2 text-xs text-slate-600">
              <p className="flex items-center gap-1.5 font-semibold text-navy-950">
                <Layers className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                <span>
                  {t(
                    `ประวัติเวอร์ชันก่อนหน้า (${previousVersions.length} เวอร์ชัน — ระบบจะไม่เขียนทับไฟล์เดิม):`,
                    `Previous Versions (${previousVersions.length} — previous files are preserved):`,
                  )}
                </span>
              </p>
              <ul className="space-y-1">
                {previousVersions.map((ver) => (
                  <li key={ver.versionLabel} className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-navy-800 ring-1 ring-navy-200">
                      {ver.versionLabel}
                    </span>
                    <span className="font-medium text-slate-800">
                      {ver.files.map((f) => f.fileName).join(', ')}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      ({formatThaiDateTime(ver.uploadedAt, lang)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label htmlFor="fullFileInput" className="block text-sm font-medium text-slate-800">
              {t(
                `เลือกไฟล์ผลงานฉบับเต็มสำหรับ ${nextVersionLabel} (.pdf, .ppt, .pptx) สูงสุด 3 ไฟล์`,
                `Select Full Work Files for ${nextVersionLabel} (.pdf, .ppt, .pptx) — up to 3 files`,
              )}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <label
              htmlFor="fullFileInput"
              className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-navy-300 bg-navy-50/55 px-6 py-8 text-center transition-all duration-150 hover:border-crimson-600 hover:bg-crimson-50/35"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-white">
                <FileUp className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-navy-950">
                {t(
                  `คลิกเพื่อเลือกไฟล์จากเครื่องของคุณ (${selectedFiles.length} / 3 ไฟล์)`,
                  `Click to choose files from your device (${selectedFiles.length} / 3 files)`,
                )}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {t(
                  'เมื่อกดส่ง ระบบจะส่งไฟล์ตรงให้คณะกรรมการ (Judge) ตรวจสอบในขั้น STUDY ทันทีโดยไม่ต้องผ่าน Admin ซ้ำ',
                  'Submitted files go directly to Judges in Step 3 (Study) without redundant Admin screening.',
                )}
              </p>
              <input
                id="fullFileInput"
                type="file"
                multiple
                accept=".pdf,.ppt,.pptx"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              {selectedFiles.map((file, idx) => (
                <div
                  key={`${file.fileName}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {file.fileName}
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {nextVersionLabel} · {file.fileType} · {formatFileSize(file.fileSizeBytes)}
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

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-navy-200/70 pt-5">
            <button type="submit" className={BTN.primaryLg}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>
                {t(
                  `ส่งผลงาน ${nextVersionLabel} ตรงให้ Judge ตรวจสอบ`,
                  `Submit ${nextVersionLabel} Directly to Judge`,
                )}
              </span>
            </button>
          </div>
        </form>
      )}

      <PageBackBottom />
    </div>
  );
}
