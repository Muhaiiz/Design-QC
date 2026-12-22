import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  Link as LinkIcon,
  ListChecks,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatContestDate,
  TEMPLATE_FIELD_TYPE_LABELS,
  type ContestVenue,
} from '../../utils/contestVenues';
import { BTN } from '../ui/uiTokens';
import { DeadlineChip, ScopeBadge, VenueStatusBadge } from './ContestStatusBadges';

interface UserVenueDetailModalProps {
  venue: ContestVenue;
  onClose: () => void;
  onSelectForSubmission: (venue: ContestVenue) => void;
}

export function UserVenueDetailModal({
  venue,
  onClose,
  onSelectForSubmission,
}: UserVenueDetailModalProps) {
  const { lang, t } = useLanguage();
  const isExternal = venue.scope === 'external';
  const canApply = venue.status === 'open';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-venue-detail-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-navy-100 px-6 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ScopeBadge scope={venue.scope} />
              <VenueStatusBadge status={venue.status} />
              {canApply && <DeadlineChip closeDate={venue.closeDate} />}
            </div>
            <h2 id="user-venue-detail-title" className="text-lg font-bold text-navy-950">
              {venue.title}
            </h2>
            <p className="text-xs text-slate-500">{venue.organizer}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
            aria-label={t('ปิดหน้าต่าง', 'Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
          {/* External Contest Guidance Banner */}
          {isExternal && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50/70 p-4 text-crimson-950">
              <div className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                <div className="space-y-1.5">
                  <p className="font-bold">
                    {t('ขั้นตอนการส่งผลงานเวทีประกวดภายนอก', 'External Contest Workflow')}
                  </p>
                  <p className="leading-relaxed text-crimson-900">
                    {t(
                      'เวทีนี้จัดโดยหน่วยงานภายนอกโรงพยาบาล กรุณาดำเนินการสมัครและส่งเอกสารผ่านเว็บไซต์หรือช่องทางของผู้จัดเอง จากนั้นกลับมาบันทึกข้อมูลและแนบหลักฐานการส่งผลงานในระบบ BPK เพื่อติดตามผล',
                      'This contest is hosted externally. Submit via the organizer portal, then record your submission and proof in the BPK system.',
                    )}
                  </p>
                  {venue.websiteUrl && (
                    <a
                      href={venue.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-crimson-700 underline underline-offset-2 hover:text-crimson-800"
                    >
                      <span>{t('ไปที่เว็บไซต์รับสมัครของผู้จัด', 'Open Organizer Portal')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="font-bold text-navy-900">
              {t('รายละเอียดเวทีประกวด', 'Contest Overview')}
            </h3>
            <p className="leading-relaxed text-slate-600">{venue.description}</p>
          </div>

          {/* Conditions */}
          {venue.conditions && (
            <div className="space-y-1.5">
              <h3 className="font-bold text-navy-900">
                {t('เงื่อนไขและเกณฑ์การสมัคร', 'Eligibility & Conditions')}
              </h3>
              <div className="rounded-xl border border-navy-100 bg-slate-50/70 p-3.5 leading-relaxed whitespace-pre-line text-slate-700">
                {venue.conditions}
              </div>
            </div>
          )}

          {/* Key Schedule Dates */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
              <h3 className="font-bold text-navy-900">
                {t('กำหนดการและวันสำคัญ', 'Important Schedule')}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-navy-100 bg-white p-3.5">
              <div>
                <p className="text-[11px] text-slate-500">{t('วันเปิดรับสมัคร', 'Opens')}</p>
                <p className="mt-0.5 font-bold text-navy-950">
                  {formatContestDate(venue.openDate, lang)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">{t('วันปิดรับสมัคร', 'Deadline')}</p>
                <p className="mt-0.5 font-bold text-crimson-700">
                  {formatContestDate(venue.closeDate, lang)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">{t('วันประกาศผล', 'Results')}</p>
                <p className="mt-0.5 font-bold text-navy-950">
                  {formatContestDate(venue.announceDate, lang)}
                </p>
              </div>
            </div>
          </div>

          {/* Reference Links */}
          {venue.referenceLinks.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                <h3 className="font-bold text-navy-900">
                  {t('เอกสารประกอบและลิงก์ที่เกี่ยวข้อง', 'Reference Guides & Templates')}
                </h3>
              </div>
              <div className="space-y-1.5">
                {venue.referenceLinks.map((ref) => (
                  <a
                    key={ref.id}
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-navy-100 bg-navy-50/40 px-3.5 py-2.5 font-medium text-navy-900 transition-colors hover:border-navy-300 hover:bg-navy-50"
                  >
                    <span className="truncate">{ref.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-navy-600" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Template Preview */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                <h3 className="font-bold text-navy-900">
                  {t(
                    `หัวข้อในแบบฟอร์ม (${venue.templateFields.length} ช่อง)`,
                    `Form Template (${venue.templateFields.length} fields)`,
                  )}
                </h3>
              </div>
              <ul className="space-y-2">
                {venue.templateFields.map((field) => (
                  <li key={field.id} className="space-y-0.5 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy-950">
                        {field.label}
                        {field.required && <span className="ml-0.5 text-crimson-600">*</span>}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {TEMPLATE_FIELD_TYPE_LABELS[field.type].en}
                      </span>
                    </div>
                    {field.helpText && (
                      <p className="text-[11px] text-slate-500">{field.helpText}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                <h3 className="font-bold text-navy-900">
                  {t(
                    `เอกสารที่ต้องเตรียม (${venue.templateDocs.length} ฉบับ)`,
                    `Required Documents (${venue.templateDocs.length})`,
                  )}
                </h3>
              </div>
              <ul className="space-y-2">
                {venue.templateDocs.map((doc) => (
                  <li key={doc.id} className="space-y-0.5 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                    <p className="font-semibold text-navy-950">
                      {doc.name}
                      {doc.required && <span className="ml-0.5 text-crimson-600">*</span>}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {t('รูปแบบ:', 'Format:')} {doc.format}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 bg-slate-50/70 px-6 py-4">
          <button type="button" onClick={onClose} className={BTN.secondary}>
            {t('ปิดหน้าต่าง', 'Close')}
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={() => onSelectForSubmission(venue)}
            className={BTN.primary}
          >
            <span>
              {canApply
                ? t('เลือกเวทีและกรอกแบบฟอร์มส่งผลงาน', 'Start Submission Form')
                : venue.status === 'upcoming'
                  ? t('ยังไม่เปิดรับสมัคร', 'Opens Soon')
                  : t('ปิดรับสมัครแล้ว', 'Registration Closed')}
            </span>
            {canApply && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
