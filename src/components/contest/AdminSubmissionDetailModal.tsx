import {
  Award,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatContestDate,
  type ContestResultStatus,
  type ContestSubmission,
  type ContestSubmissionStatus,
  type ContestVenue,
} from '../../utils/contestVenues';
import { formatThaiDateTime } from '../../utils/workflowEngine';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';
import {
  ResultStatusBadge,
  ScopeBadge,
  SubmissionStatusBadge,
} from './ContestStatusBadges';

interface AdminSubmissionDetailModalProps {
  submission: ContestSubmission;
  venue?: ContestVenue;
  onClose: () => void;
  onUpdate: (updated: ContestSubmission) => void;
}

export function AdminSubmissionDetailModal({
  submission,
  venue,
  onClose,
  onUpdate,
}: AdminSubmissionDetailModalProps) {
  const { lang, t } = useLanguage();
  const [submissionStatus, setSubmissionStatus] = useState<ContestSubmissionStatus>(
    submission.submissionStatus,
  );
  const [resultStatus, setResultStatus] = useState<ContestResultStatus>(
    submission.resultStatus,
  );
  const [awardTitle, setAwardTitle] = useState(submission.awardTitle ?? '');
  const [resultNote, setResultNote] = useState(submission.resultNote ?? '');

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onUpdate({
      ...submission,
      submissionStatus,
      resultStatus,
      awardTitle: resultStatus === 'awarded' ? awardTitle.trim() || undefined : undefined,
      resultNote: resultNote.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const fieldLabelMap = new Map(
    (venue?.templateFields ?? []).map((f) => [f.id, f.label]),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-sub-detail-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-navy-100 px-6 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ScopeBadge scope={submission.venueScope} />
              <SubmissionStatusBadge status={submission.submissionStatus} />
              <ResultStatusBadge
                status={submission.resultStatus}
                awardTitle={submission.awardTitle}
              />
            </div>
            <h2 id="admin-sub-detail-title" className="text-lg font-bold text-navy-950">
              {submission.projectCode} · {submission.projectTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {t('เวทีประกวด:', 'Venue:')} {submission.venueTitle} ({submission.venueOrganizer})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Submitter & Metadata */}
          <div className="grid gap-3 rounded-xl border border-navy-100 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div className="space-y-1 text-xs">
              <p className="font-bold text-navy-900">{t('ข้อมูลผู้ส่งผลงาน', 'Submitter')}</p>
              <p className="flex items-center gap-1.5 text-navy-950">
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold">{submission.submitterName}</span>
                <span className="text-slate-500">({submission.department})</span>
              </p>
              {submission.submitterEmail && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>{submission.submitterEmail}</span>
                </p>
              )}
              {submission.submitterPhone && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>{submission.submitterPhone}</span>
                </p>
              )}
            </div>
            <div className="space-y-1 text-xs">
              <p className="font-bold text-navy-900">{t('กำหนดการและสถานะ', 'Timeline & Reference')}</p>
              <p className="text-slate-600">
                {t('วันที่ส่งผลงาน:', 'Submitted:')}{' '}
                <strong className="text-navy-950">
                  {submission.submittedAt
                    ? formatThaiDateTime(submission.submittedAt, lang)
                    : t('ยังเป็นฉบับร่าง', 'Draft only')}
                </strong>
              </p>
              {submission.venueAnnounceDate && (
                <p className="text-slate-600">
                  {t('วันประกาศผล:', 'Announcement:')}{' '}
                  <strong className="text-navy-950">
                    {formatContestDate(submission.venueAnnounceDate, lang)}
                  </strong>
                </p>
              )}
              {submission.externalReferenceCode && (
                <p className="text-slate-600">
                  {t('เลขที่ใบสมัครภายนอก:', 'External Ref:')}{' '}
                  <span className="font-mono font-semibold text-navy-900">
                    {submission.externalReferenceCode}
                  </span>
                </p>
              )}
              {submission.venueWebsiteUrl && (
                <a
                  href={submission.venueWebsiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                >
                  <span>{t('เว็บไซต์เวทีประกวด', 'Contest Portal')}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Template Answers */}
          {Object.keys(submission.fieldValues).length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                {t('ข้อมูลที่กรอกตาม Template', 'Submitted Template Data')}
              </h3>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {Object.entries(submission.fieldValues).map(([key, val]) => (
                  <div key={key} className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-500">
                      {fieldLabelMap.get(key) ?? key}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-navy-950">
                      {val || '-'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attachments & External Proof */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
              {t('เอกสารแนบและหลักฐานการส่ง', 'Attachments & Submission Proof')}
            </h3>
            {submission.attachments.length === 0 && !submission.externalProofFileName ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                {t('ยังไม่มีเอกสารแนบ', 'No attachments uploaded yet.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {submission.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-navy-600" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-950">{att.docName}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {att.fileName} · {att.fileSizeLabel}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {t('แนบแล้ว', 'Attached')}
                    </span>
                  </div>
                ))}
                {submission.externalProofFileName && (
                  <div className="flex items-center justify-between gap-3 bg-crimson-50/40 px-4 py-2.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-crimson-600" />
                      <div className="min-w-0">
                        <p className="font-semibold text-navy-950">
                          {t('หลักฐานการส่งผลงานเวทีภายนอก', 'External Submission Proof')}
                        </p>
                        <p className="truncate text-[11px] text-slate-600">
                          {submission.externalProofFileName}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Admin Result Recording Form */}
          <form
            id="admin-record-result-form"
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/40 p-4"
          >
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-crimson-600" aria-hidden="true" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-900">
                {t('บันทึกสถานะและผลการประกวด', 'Update Status & Record Contest Result')}
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('สถานะการส่งผลงาน', 'Submission Status')}
                </label>
                <select
                  value={submissionStatus}
                  onChange={(e) =>
                    setSubmissionStatus(e.target.value as ContestSubmissionStatus)
                  }
                  className={`${SELECT_CLASS} mt-1.5 w-full`}
                >
                  <option value="draft">{t('บันทึกร่าง (Draft)', 'Draft')}</option>
                  <option value="submitted">{t('ส่งผลงานแล้ว (Submitted)', 'Submitted')}</option>
                  <option value="under_review">{t('รอประกาศผล (Under Review)', 'Under Review')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('สถานะผลการประกวด', 'Contest Result')}
                </label>
                <select
                  value={resultStatus}
                  onChange={(e) => setResultStatus(e.target.value as ContestResultStatus)}
                  className={`${SELECT_CLASS} mt-1.5 w-full`}
                >
                  <option value="pending">{t('รอประกาศผล (Pending)', 'Pending')}</option>
                  <option value="shortlisted">{t('ผ่านคัดเลือก (Shortlisted)', 'Shortlisted')}</option>
                  <option value="awarded">{t('ได้รับรางวัล (Awarded)', 'Awarded')}</option>
                  <option value="not_selected">{t('ไม่ผ่านคัดเลือก (Not Selected)', 'Not Selected')}</option>
                </select>
              </div>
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
                  placeholder={t(
                    'เช่น รางวัลชนะเลิศอันดับ 1 / รางวัลผลงานคุณภาพดีเด่น',
                    'e.g. First Prize / Outstanding Quality Award',
                  )}
                  className={`${INPUT_CLASS} mt-1.5`}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-navy-900">
                {t('หมายเหตุ / ข้อเสนอแนะผลการประกวด', 'Result Notes / Remarks')}
              </label>
              <textarea
                rows={2}
                value={resultNote}
                onChange={(e) => setResultNote(e.target.value)}
                placeholder={t('บันทึกเพิ่มเติมสำหรับเจ้าของผลงานและประวัติหน่วยงาน...', 'Additional remarks...')}
                className={`${INPUT_CLASS} mt-1.5 resize-y`}
              />
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-navy-100 bg-slate-50/70 px-6 py-3.5">
          <button type="button" onClick={onClose} className={BTN.secondary}>
            {t('ปิด', 'Close')}
          </button>
          <button type="submit" form="admin-record-result-form" className={BTN.primary}>
            <span>{t('บันทึกผลการประกวด', 'Save Result')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
