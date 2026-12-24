import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Save,
  Send,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { QualityProject, UserAccount } from '../../types/quality';
import {
  formatContestDate,
  formatFileSize,
  type ContestAttachment,
  type ContestSubmission,
  type ContestVenue,
} from '../../utils/contestVenues';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';
import { ScopeBadge } from './ContestStatusBadges';

interface UserContestFormModalProps {
  venue: ContestVenue;
  existingSubmission?: ContestSubmission | null;
  userProjects: QualityProject[];
  eligibleProjectIds?: Set<string>;
  defaultProjectId?: string;
  currentUser: UserAccount;
  onClose: () => void;
  onSaveDraft: (submission: ContestSubmission) => void;
  onConfirmSubmit: (submission: ContestSubmission) => void;
}

export function UserContestFormModal({
  venue,
  existingSubmission,
  userProjects,
  eligibleProjectIds,
  defaultProjectId,
  currentUser,
  onClose,
  onSaveDraft,
  onConfirmSubmit,
}: UserContestFormModalProps) {
  const { lang, t } = useLanguage();
  const isExternal = venue.scope === 'external';

  const sortedProjects = useMemo(() => {
    if (!eligibleProjectIds || eligibleProjectIds.size === 0) return userProjects;
    return [...userProjects].sort((a, b) => {
      const aElig = eligibleProjectIds.has(a.id) ? 0 : 1;
      const bElig = eligibleProjectIds.has(b.id) ? 0 : 1;
      return aElig - bElig;
    });
  }, [userProjects, eligibleProjectIds]);

  const initialProjectId =
    existingSubmission?.projectId ||
    defaultProjectId ||
    sortedProjects[0]?.id ||
    '';

  const [projectId, setProjectId] = useState(initialProjectId);
  const [submitterEmail, setSubmitterEmail] = useState(
    existingSubmission?.submitterEmail ?? currentUser.email ?? '',
  );
  const [submitterPhone, setSubmitterPhone] = useState(
    existingSubmission?.submitterPhone ?? currentUser.phone ?? '',
  );
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    existingSubmission?.fieldValues ?? {},
  );
  const [attachments, setAttachments] = useState<ContestAttachment[]>(
    existingSubmission?.attachments ?? [],
  );
  const [externalReferenceCode, setExternalReferenceCode] = useState(
    existingSubmission?.externalReferenceCode ?? '',
  );
  const [externalProofFileName, setExternalProofFileName] = useState(
    existingSubmission?.externalProofFileName ?? '',
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => userProjects.find((p) => p.id === projectId) ?? null,
    [userProjects, projectId],
  );

  // Completeness calculations
  const requiredFields = useMemo(
    () => venue.templateFields.filter((f) => f.required),
    [venue.templateFields],
  );
  const completedRequiredFields = useMemo(
    () => requiredFields.filter((f) => Boolean((fieldValues[f.id] ?? '').trim())).length,
    [requiredFields, fieldValues],
  );

  const requiredDocs = useMemo(
    () => venue.templateDocs.filter((d) => d.required),
    [venue.templateDocs],
  );
  const completedRequiredDocs = useMemo(
    () =>
      requiredDocs.filter((d) => attachments.some((att) => att.docId === d.id)).length,
    [requiredDocs, attachments],
  );

  const isProjectReady = Boolean(selectedProject || existingSubmission?.projectTitle);
  const isFieldsComplete = completedRequiredFields === requiredFields.length;
  const isDocsComplete = completedRequiredDocs === requiredDocs.length;
  const isReadyToSubmit = isProjectReady && isFieldsComplete && isDocsComplete;

  const handleTemplateDocUpload = (docId: string, docName: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newAtt: ContestAttachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      docId,
      docName,
      fileName: file.name,
      fileSizeLabel: formatFileSize(file.size),
      uploadedAt: new Date().toISOString(),
    };
    setAttachments((prev) => [...prev.filter((a) => a.docId !== docId), newAtt]);
    e.target.value = '';
  };

  const handleExtraDocUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newAtt: ContestAttachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      docName: t('เอกสารเพิ่มเติม', 'Additional Document'),
      fileName: file.name,
      fileSizeLabel: formatFileSize(file.size),
      uploadedAt: new Date().toISOString(),
    };
    setAttachments((prev) => [...prev, newAtt]);
    e.target.value = '';
  };

  const handleExternalProofUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExternalProofFileName(file.name);
    e.target.value = '';
  };

  const buildSubmission = (mode: 'draft' | 'submit'): ContestSubmission => {
    const now = new Date().toISOString();
    return {
      id: existingSubmission?.id ?? `csub-${Date.now()}`,
      venueId: venue.id,
      venueTitle: venue.title,
      venueScope: venue.scope,
      venueOrganizer: venue.organizer,
      venueCloseDate: venue.closeDate,
      venueAnnounceDate: venue.announceDate,
      venueWebsiteUrl: venue.websiteUrl,
      projectId: selectedProject?.id ?? existingSubmission?.projectId ?? 'custom-project',
      projectCode: selectedProject?.projectCode ?? existingSubmission?.projectCode ?? 'BPK-NEW',
      projectTitle:
        selectedProject?.title ??
        existingSubmission?.projectTitle ??
        t('โครงการนวัตกรรมของฉัน', 'My Innovation Project'),
      department: selectedProject?.department ?? currentUser.department,
      submitterId: currentUser.id,
      submitterName: currentUser.name,
      submitterEmail: submitterEmail.trim() || undefined,
      submitterPhone: submitterPhone.trim() || undefined,
      fieldValues,
      attachments,
      externalReferenceCode: externalReferenceCode.trim() || undefined,
      externalProofFileName: externalProofFileName.trim() || undefined,
      submissionStatus:
        mode === 'draft' ? 'draft' : isExternal ? 'submitted' : 'under_review',
      resultStatus: existingSubmission?.resultStatus ?? 'pending',
      awardTitle: existingSubmission?.awardTitle,
      resultNote: existingSubmission?.resultNote,
      submittedAt: mode === 'submit' ? now : existingSubmission?.submittedAt,
      updatedAt: now,
    };
  };

  const handleDraftClick = () => {
    setValidationError(null);
    onSaveDraft(buildSubmission('draft'));
  };

  const handleConfirm = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!isProjectReady) {
      setValidationError(t('กรุณาเลือกโครงการที่ต้องการส่งเข้าประกวด', 'Please select a project.'));
      return;
    }
    if (!isFieldsComplete) {
      setValidationError(
        t(
          'กรุณากรอกข้อมูลในช่องที่จำเป็น (*) ตาม Template ให้ครบถ้วนก่อนยืนยันส่ง',
          'Please complete all required (*) template fields before submitting.',
        ),
      );
      return;
    }
    if (!isDocsComplete) {
      setValidationError(
        t(
          'กรุณาแนบเอกสารที่จำเป็นตามรายการ Template ให้ครบถ้วนก่อนยืนยันส่ง',
          'Please upload all required documents before submitting.',
        ),
      );
      return;
    }
    onConfirmSubmit(buildSubmission('submit'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contest-form-modal-title"
    >
      <div className="flex max-h-[93vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-navy-100 px-6 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ScopeBadge scope={venue.scope} />
              <span className="text-[11px] font-medium text-slate-500">
                {t('ปิดรับ', 'Deadline')} {formatContestDate(venue.closeDate, lang)}
              </span>
            </div>
            <h2 id="contest-form-modal-title" className="text-lg font-bold text-navy-950">
              {t('แบบฟอร์มส่งผลงานเข้าประกวด', 'Contest Submission Form')} — {venue.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="user-contest-submit-form"
          onSubmit={handleConfirm}
          className="flex-1 space-y-6 overflow-y-auto p-6"
        >
          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" />
              <span>{validationError}</span>
            </div>
          )}

          {isExternal && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50/70 p-4 text-xs text-crimson-950">
              <div className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" />
                <div className="space-y-1">
                  <p className="font-bold">
                    {t('การส่งผลงานเวทีภายนอก (External Contest)', 'External Contest Recording')}
                  </p>
                  <p className="text-crimson-900">
                    {t(
                      'กรุณาส่งเอกสารผ่านช่องทางของผู้จัดภายนอก แล้วบันทึกข้อมูลและแนบหลักฐานการส่งผลงานด้านล่างเพื่อจัดเก็บในระบบ BPK',
                      'Submit through the external organizer portal first, then record your details and proof below.',
                    )}
                  </p>
                  {venue.websiteUrl && (
                    <a
                      href={venue.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-crimson-700 underline"
                    >
                      <span>{venue.websiteUrl}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Project & Submitter Info */}
          <section className="space-y-4 rounded-xl border border-navy-100 bg-slate-50/50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
              {t('1. ข้อมูลโครงการและผู้ส่งผลงาน', '1. Project & Submitter Information')}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-navy-900">
                {t('เลือกโครงการที่ส่งเข้าประกวด *', 'Select Project *')}
              </label>
              {sortedProjects.length > 0 ? (
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className={`${SELECT_CLASS} mt-1.5 w-full`}
                  required
                >
                  {sortedProjects.map((p) => {
                    const isEligible = eligibleProjectIds?.has(p.id);
                    return (
                      <option key={p.id} value={p.id}>
                        {isEligible ? '✓ ' : ''}
                        {p.projectCode} — {p.title} (
                        {isEligible ? t('พร้อมส่งประกวด', 'Eligible') : p.status})
                      </option>
                    );
                  })}
                </select>
              ) : (
                <div className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  {existingSubmission
                    ? `${existingSubmission.projectCode} — ${existingSubmission.projectTitle}`
                    : t('ไม่พบรายการโครงการในบัญชีนี้ (สามารถบันทึกร่างด้วยข้อมูลตัวอย่างได้)', 'No projects found in account.')}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-navy-100 bg-white px-3.5 py-2.5">
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <User className="h-3 w-3" />
                  <span>{t('ผู้ส่งผลงาน / หน่วยงาน', 'Submitter')}</span>
                </p>
                <p className="mt-0.5 text-xs font-bold text-navy-950">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500">{currentUser.department}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('อีเมลติดต่อ', 'Email')}
                </label>
                <input
                  type="email"
                  value={submitterEmail}
                  onChange={(e) => setSubmitterEmail(e.target.value)}
                  className={`${INPUT_CLASS} mt-1 py-2 text-xs`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('เบอร์โทรศัพท์ติดต่อ', 'Phone')}
                </label>
                <input
                  type="tel"
                  value={submitterPhone}
                  onChange={(e) => setSubmitterPhone(e.target.value)}
                  className={`${INPUT_CLASS} mt-1 py-2 text-xs`}
                />
              </div>
            </div>
          </section>

          {/* Section 2: Dynamic Template Fields */}
          <section className="space-y-4 rounded-xl border border-navy-100 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                {t('2. ข้อมูลตามแบบฟอร์ม Template ของเวที', '2. Venue Template Form Fields')}
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {t(
                  `กรอกช่องจำเป็นแล้ว ${completedRequiredFields}/${requiredFields.length}`,
                  `Required filled: ${completedRequiredFields}/${requiredFields.length}`,
                )}
              </span>
            </div>

            <div className="space-y-4">
              {venue.templateFields.map((field) => {
                const value = fieldValues[field.id] ?? '';
                return (
                  <div key={field.id}>
                    <label className="block text-xs font-semibold text-navy-900">
                      {field.label}
                      {field.required && <span className="ml-1 text-crimson-600">*</span>}
                    </label>
                    {field.helpText && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{field.helpText}</p>
                    )}

                    {field.type === 'textarea' ? (
                      <textarea
                        rows={3}
                        value={value}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={`${INPUT_CLASS} mt-1.5 resize-y text-xs`}
                      />
                    ) : field.type === 'select' ? (
                      <select
                        value={value}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        className={`${SELECT_CLASS} mt-1.5 w-full text-xs`}
                      >
                        <option value="">{t('-- เลือกคำตอบ --', '-- Select an option --')}</option>
                        {(field.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'date' ? (
                      <input
                        type="date"
                        value={value}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        className={`${INPUT_CLASS} mt-1.5 text-xs sm:max-w-xs`}
                      />
                    ) : (
                      <input
                        type="text"
                        value={value}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={`${INPUT_CLASS} mt-1.5 text-xs`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Template Document Attachments */}
          <section className="space-y-3 rounded-xl border border-navy-100 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                {t('3. แนบเอกสารตาม Template ที่กำหนด', '3. Required Document Uploads')}
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {t(
                  `แนบเอกสารจำเป็นแล้ว ${completedRequiredDocs}/${requiredDocs.length}`,
                  `Required uploaded: ${completedRequiredDocs}/${requiredDocs.length}`,
                )}
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {venue.templateDocs.map((doc) => {
                const uploaded = attachments.find((a) => a.docId === doc.id);
                return (
                  <div
                    key={doc.id}
                    className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-navy-950">
                        {doc.name}
                        {doc.required && <span className="ml-1 text-crimson-600">*</span>}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t('รูปแบบ:', 'Format:')} {doc.format}
                        {doc.helpText ? ` · ${doc.helpText}` : ''}
                      </p>
                      {uploaded && (
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span className="truncate">{uploaded.fileName}</span>
                          <span className="font-normal text-slate-400">
                            ({uploaded.fileSizeLabel})
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <label className={`${BTN.secondarySm} cursor-pointer`}>
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {uploaded ? t('เปลี่ยนไฟล์', 'Replace') : t('อัปโหลดไฟล์', 'Upload')}
                        </span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) => handleTemplateDocUpload(doc.id, doc.name, e)}
                        />
                      </label>
                      {uploaded && (
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== uploaded.id))
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra optional documents */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {attachments
                  .filter((a) => !a.docId)
                  .map((extra) => (
                    <span
                      key={extra.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-2.5 py-1 text-[11px] font-medium text-navy-900"
                    >
                      <FileText className="h-3 w-3" />
                      <span className="max-w-[180px] truncate">{extra.fileName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((a) => a.id !== extra.id))
                        }
                        className="text-slate-400 hover:text-crimson-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-navy-700 hover:text-navy-950">
                <Upload className="h-3.5 w-3.5" />
                <span>{t('+ แนบเอกสารเพิ่มเติม', '+ Attach Extra File')}</span>
                <input type="file" className="sr-only" onChange={handleExtraDocUpload} />
              </label>
            </div>
          </section>

          {/* External Submission Proof (if external venue) */}
          {isExternal && (
            <section className="space-y-3 rounded-xl border border-crimson-200/80 bg-crimson-50/40 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-crimson-800">
                {t('หลักฐานการส่งผลงานผ่านช่องทางภายนอก', 'External Portal Submission Proof')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('เลขที่ใบสมัคร / รหัสอ้างอิงจากผู้จัด', 'External Reference / Registration ID')}
                  </label>
                  <input
                    type="text"
                    value={externalReferenceCode}
                    onChange={(e) => setExternalReferenceCode(e.target.value)}
                    placeholder="เช่น HA26-0942"
                    className={`${INPUT_CLASS} mt-1.5 py-2 text-xs`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('แนบหลักฐานยืนยันการส่ง (ภาพหน้าจอ / อีเมล / PDF)', 'Proof of Submission File')}
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <label className={`${BTN.secondarySm} cursor-pointer`}>
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t('แนบหลักฐาน', 'Upload Proof')}</span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={handleExternalProofUpload}
                      />
                    </label>
                    {externalProofFileName && (
                      <span className="truncate text-xs font-semibold text-emerald-700">
                        {externalProofFileName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Section 4: Completeness Check Summary */}
          <section className="rounded-xl border border-navy-200/80 bg-navy-50/50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-900">
              {t('4. ตรวจสอบความครบถ้วนก่อนยืนยันส่งผลงาน', '4. Pre-Submission Completeness Check')}
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs">
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                  isProjectReady
                    ? 'border-emerald-200 bg-white text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-semibold">{t('เลือกโครงการแล้ว', 'Project Selected')}</span>
              </div>
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                  isFieldsComplete
                    ? 'border-emerald-200 bg-white text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-semibold">
                  {t(
                    `ข้อมูล Template (${completedRequiredFields}/${requiredFields.length})`,
                    `Fields (${completedRequiredFields}/${requiredFields.length})`,
                  )}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                  isDocsComplete
                    ? 'border-emerald-200 bg-white text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-semibold">
                  {t(
                    `เอกสารจำเป็น (${completedRequiredDocs}/${requiredDocs.length})`,
                    `Documents (${completedRequiredDocs}/${requiredDocs.length})`,
                  )}
                </span>
              </div>
            </div>
          </section>
        </form>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 bg-slate-50/70 px-6 py-4">
          <button type="button" onClick={onClose} className={BTN.secondary}>
            {t('ยกเลิก', 'Cancel')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleDraftClick} className={BTN.secondary}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{t('บันทึกร่าง', 'Save Draft')}</span>
            </button>
            <button
              type="submit"
              form="user-contest-submit-form"
              className={isReadyToSubmit ? BTN.emerald : BTN.primary}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{t('ยืนยันการส่งผลงาน', 'Confirm Submission')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
