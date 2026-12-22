import {
  Award,
  CheckCircle2,
  FileText,
  Globe,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { QualityProject, UserAccount } from '../../types/quality';
import {
  formatFileSize,
  type ContestAttachment,
  type ContestResultStatus,
  type ContestSubmission,
} from '../../utils/contestVenues';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';

interface UserExternalVenueModalProps {
  existingSubmission?: ContestSubmission | null;
  userProjects: QualityProject[];
  defaultProjectId?: string;
  currentUser: UserAccount;
  onClose: () => void;
  onSave: (submission: ContestSubmission) => void;
}

export function UserExternalVenueModal({
  existingSubmission,
  userProjects,
  defaultProjectId,
  currentUser,
  onClose,
  onSave,
}: UserExternalVenueModalProps) {
  const { t } = useLanguage();

  const [venueTitle, setVenueTitle] = useState(existingSubmission?.venueTitle ?? '');
  const [organizer, setOrganizer] = useState(existingSubmission?.venueOrganizer ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(existingSubmission?.venueWebsiteUrl ?? '');
  const [conditions, setConditions] = useState(
    existingSubmission?.fieldValues?.conditions ?? '',
  );
  const [closeDate, setCloseDate] = useState(existingSubmission?.venueCloseDate ?? '');
  const [announceDate, setAnnounceDate] = useState(
    existingSubmission?.venueAnnounceDate ?? '',
  );
  const [projectId, setProjectId] = useState(
    existingSubmission?.projectId || defaultProjectId || userProjects[0]?.id || '',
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
  const [resultStatus, setResultStatus] = useState<ContestResultStatus>(
    existingSubmission?.resultStatus ?? 'pending',
  );
  const [awardTitle, setAwardTitle] = useState(existingSubmission?.awardTitle ?? '');
  const [resultNote, setResultNote] = useState(existingSubmission?.resultNote ?? '');
  const [error, setError] = useState<string | null>(null);

  const selectedProject = userProjects.find((p) => p.id === projectId) ?? null;

  const handleAttachContestDoc = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachments((prev) => [
      ...prev,
      {
        id: `ext-att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        docName: t('เอกสารที่ใช้ส่งประกวด (Poster / PDF)', 'Contest Submission File'),
        fileName: file.name,
        fileSizeLabel: formatFileSize(file.size),
        uploadedAt: new Date().toISOString(),
      },
    ]);
    e.target.value = '';
  };

  const handleProofUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExternalProofFileName(file.name);
    e.target.value = '';
  };

  const buildRecord = (mode: 'draft' | 'submit'): ContestSubmission => {
    const now = new Date().toISOString();
    return {
      id: existingSubmission?.id ?? `csub-ext-${Date.now()}`,
      venueId: existingSubmission?.venueId ?? `ext-user-${Date.now()}`,
      venueTitle: venueTitle.trim(),
      venueScope: 'external',
      venueOrganizer: organizer.trim() || t('หน่วยงานภายนอก', 'External Organization'),
      venueCloseDate: closeDate || undefined,
      venueAnnounceDate: announceDate || undefined,
      venueWebsiteUrl: websiteUrl.trim() || undefined,
      isUserExternalVenue: true,
      projectId: selectedProject?.id ?? existingSubmission?.projectId ?? 'custom-project',
      projectCode: selectedProject?.projectCode ?? existingSubmission?.projectCode ?? 'BPK-EXT',
      projectTitle:
        selectedProject?.title ??
        existingSubmission?.projectTitle ??
        t('โครงการนวัตกรรมของฉัน', 'My Innovation Project'),
      department: selectedProject?.department ?? currentUser.department,
      submitterId: currentUser.id,
      submitterName: currentUser.name,
      submitterEmail: currentUser.email,
      submitterPhone: currentUser.phone,
      fieldValues: conditions.trim() ? { conditions: conditions.trim() } : {},
      attachments,
      externalReferenceCode: externalReferenceCode.trim() || undefined,
      externalProofFileName: externalProofFileName.trim() || undefined,
      submissionStatus: mode === 'draft' ? 'draft' : 'submitted',
      resultStatus,
      awardTitle: resultStatus === 'awarded' ? awardTitle.trim() || undefined : undefined,
      resultNote: resultNote.trim() || undefined,
      submittedAt:
        mode === 'submit'
          ? existingSubmission?.submittedAt ?? now
          : existingSubmission?.submittedAt,
      updatedAt: now,
    };
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!venueTitle.trim() || !organizer.trim()) {
      setError(
        t('กรุณาระบุชื่อเวทีประกวดภายนอกและหน่วยงานผู้จัด', 'Please enter external venue name and organizer.'),
      );
      return;
    }
    onSave(buildRecord('submit'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="external-venue-modal-title"
    >
      <div className="flex max-h-[93vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-crimson-200 bg-white shadow-2xl">
        {/* Header with Distinct External Accent */}
        <div className="border-b border-crimson-100 bg-crimson-50/50 px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 rounded-md bg-crimson-100 px-2 py-0.5 text-[11px] font-bold text-crimson-700">
                <Globe className="h-3 w-3" aria-hidden="true" />
                <span>{t('เวทีประกวดภายนอก (External Contest)', 'External Contest Self-Record')}</span>
              </span>
              <h2 id="external-venue-modal-title" className="text-lg font-bold text-navy-950">
                {existingSubmission
                  ? t('จัดการข้อมูลและผลการประกวดภายนอก', 'Manage External Contest Entry')
                  : t('เพิ่มเวทีประกวดภายนอกด้วยตนเอง', 'Add External Contest Yourself')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-navy-900 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-crimson-900">
            {t(
              'สำหรับการส่งประกวดภายนอกโรงพยาบาล ผู้ส่งผลงานดำเนินการสมัครผ่านเว็บไซต์หรือช่องทางของผู้จัดเอง แล้วกลับมาบันทึกข้อมูล แนบเอกสาร/หลักฐานการส่ง และอัปเดตผลการประกวดในระบบ BPK ได้ทันทีโดยไม่ต้องรอ Admin เพิ่มเวที',
              'Submit directly through the external organizer portal, then record your submission details, proof, and results in the BPK system without waiting for Admin.',
            )}
          </p>
        </div>

        {/* Body */}
        <form
          id="user-external-contest-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-6"
        >
          {error && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-800">
              {error}
            </div>
          )}

          {/* 1. External Venue Info */}
          <section className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
              {t('1. ข้อมูลเวทีประกวดภายนอก', '1. External Venue Details')}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-navy-900">
                  {t('ชื่อเวทีประกวด *', 'Contest Venue Name *')}
                </label>
                <input
                  type="text"
                  value={venueTitle}
                  onChange={(e) => setVenueTitle(e.target.value)}
                  placeholder="เช่น Bangkok Medical & Health Innovation Expo 2026"
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หน่วยงานผู้จัด *', 'Organizing Body *')}
                </label>
                <input
                  type="text"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="เช่น สมาคมโรงพยาบาลเอกชน / กระทรวงสาธารณสุข"
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('เว็บไซต์หรือช่องทางการสมัคร', 'Registration Website / Channel')}
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('วันปิดรับสมัคร', 'Application Deadline')}
                </label>
                <input
                  type="date"
                  value={closeDate}
                  onChange={(e) => setCloseDate(e.target.value)}
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('วันประกาศผล', 'Result Announcement Date')}
                </label>
                <input
                  type="date"
                  value={announceDate}
                  onChange={(e) => setAnnounceDate(e.target.value)}
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-navy-900">
                  {t('รายละเอียดและเงื่อนไขการประกวด', 'Details & Conditions')}
                </label>
                <textarea
                  rows={2}
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  placeholder={t('ระบุรายละเอียดสาขา เกณฑ์ หรือหมายเหตุสำคัญ...', 'Contest track, requirements, or notes...')}
                  className={`${INPUT_CLASS} mt-1 resize-y text-xs`}
                />
              </div>
            </div>
          </section>

          {/* 2. Project & Attachments */}
          <section className="space-y-3.5 border-t border-navy-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
              {t('2. โครงการและเอกสารที่ใช้ส่งประกวด', '2. Project & Contest Documents')}
            </h3>

            {userProjects.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('เลือกโครงการที่ส่งประกวด', 'Select Project')}
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className={`${SELECT_CLASS} mt-1 w-full text-xs`}
                >
                  {userProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectCode} — {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-navy-900">
                  {t('แนบเอกสารที่ใช้ส่งประกวด (Poster, PDF, เอกสารอื่นๆ)', 'Submission Files (Poster, PDF, etc.)')}
                </label>
                <label className={`${BTN.secondarySm} cursor-pointer`}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t('เพิ่มเอกสาร', 'Add File')}</span>
                  <input type="file" className="sr-only" onChange={handleAttachContestDoc} />
                </label>
              </div>
              {attachments.length > 0 && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-navy-600" />
                        <span className="truncate font-medium text-navy-950">{att.fileName}</span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          ({att.fileSizeLabel})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                        }
                        className="rounded p-1 text-slate-400 hover:text-crimson-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Proof of Submission */}
            <div className="grid gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('เลขที่ใบสมัคร / รหัสอ้างอิง', 'Registration Ref ID')}
                </label>
                <input
                  type="text"
                  value={externalReferenceCode}
                  onChange={(e) => setExternalReferenceCode(e.target.value)}
                  placeholder="เช่น MEDEXPO-2026-881"
                  className={`${INPUT_CLASS} mt-1 py-2 text-xs`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หลักฐานการส่งผลงาน (ภาพหน้าจอ / อีเมลยืนยัน)', 'Submission Proof')}
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <label className={`${BTN.secondarySm} cursor-pointer`}>
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t('แนบหลักฐาน', 'Upload Proof')}</span>
                    <input type="file" className="sr-only" onChange={handleProofUpload} />
                  </label>
                  {externalProofFileName && (
                    <span className="inline-flex min-w-0 items-center gap-1 truncate text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{externalProofFileName}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Self-Update Contest Result */}
          <section className="space-y-3.5 border-t border-navy-100 pt-4">
            <div className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                {t('3. บันทึกและอัปเดตผลการประกวดด้วยตนเอง', '3. Self-Report Contest Result')}
              </h3>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('สถานะผลการประกวด', 'Result Status')}
                </label>
                <select
                  value={resultStatus}
                  onChange={(e) => setResultStatus(e.target.value as ContestResultStatus)}
                  className={`${SELECT_CLASS} mt-1 w-full text-xs`}
                >
                  <option value="pending">{t('รอประกาศผล (Pending)', 'Pending')}</option>
                  <option value="shortlisted">{t('ผ่านคัดเลือก (Shortlisted)', 'Shortlisted')}</option>
                  <option value="awarded">{t('ได้รับรางวัล (Awarded)', 'Awarded')}</option>
                  <option value="not_selected">{t('ไม่ผ่านคัดเลือก (Not Selected)', 'Not Selected')}</option>
                </select>
              </div>
              {resultStatus === 'awarded' && (
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('ชื่อรางวัลที่ได้รับ', 'Award Title')}
                  </label>
                  <input
                    type="text"
                    value={awardTitle}
                    onChange={(e) => setAwardTitle(e.target.value)}
                    placeholder={t('เช่น รางวัลชนะเลิศ / รางวัลชมเชย', 'e.g. First Prize')}
                    className={`${INPUT_CLASS} mt-1 text-xs`}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หมายเหตุเพิ่มเติมเกี่ยวกับผลการประกวด', 'Result Notes')}
                </label>
                <input
                  type="text"
                  value={resultNote}
                  onChange={(e) => setResultNote(e.target.value)}
                  placeholder={t('บันทึกเพิ่มเติม เช่น ได้รับเกียรติบัตรหรือเผยแพร่ในวารสาร...', 'Optional notes...')}
                  className={`${INPUT_CLASS} mt-1 text-xs`}
                />
              </div>
            </div>
          </section>
        </form>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 bg-slate-50/70 px-6 py-4">
          <button type="button" onClick={onClose} className={BTN.secondary}>
            {t('ยกเลิก', 'Cancel')}
          </button>
          <div className="flex items-center gap-2">
            {!existingSubmission && (
              <button
                type="button"
                onClick={() => {
                  if (!venueTitle.trim()) {
                    setError(t('กรุณาระบุชื่อเวทีประกวดก่อนบันทึกร่าง', 'Enter venue name to save draft.'));
                    return;
                  }
                  onSave(buildRecord('draft'));
                }}
                className={BTN.secondary}
              >
                <Save className="h-4 w-4" />
                <span>{t('บันทึกร่าง', 'Save Draft')}</span>
              </button>
            )}
            <button type="submit" form="user-external-contest-form" className={BTN.primary}>
              <Send className="h-4 w-4" />
              <span>
                {existingSubmission
                  ? t('บันทึกการอัปเดต', 'Save Updates')
                  : t('บันทึกข้อมูลการส่งประกวดภายนอก', 'Save External Submission')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
