import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  FileEdit,
  Globe,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  getDaysRemaining,
  type ContestResultStatus,
  type ContestSubmissionStatus,
  type VenueScope,
  type VenueStatus,
} from '../../utils/contestVenues';

export function ScopeBadge({ scope }: { scope: VenueScope }) {
  const { t } = useLanguage();
  const isInternal = scope === 'internal';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${
        isInternal
          ? 'bg-navy-100/90 text-navy-800 ring-1 ring-navy-200/80'
          : 'bg-crimson-50 text-crimson-700 ring-1 ring-crimson-200/80'
      }`}
    >
      {isInternal ? (
        <Building2 className="h-3 w-3" aria-hidden="true" />
      ) : (
        <Globe className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{isInternal ? t('ภายใน', 'Internal') : t('ภายนอก', 'External')}</span>
    </span>
  );
}

export function VenueStatusBadge({ status }: { status: VenueStatus }) {
  const { t } = useLanguage();
  if (status === 'open') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>{t('เปิดรับสมัคร', 'Open')}</span>
      </span>
    );
  }
  if (status === 'upcoming') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
        <Clock className="h-3 w-3" aria-hidden="true" />
        <span>{t('เร็วๆ นี้', 'Upcoming')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
      <span>{t('ปิดรับสมัคร', 'Closed')}</span>
    </span>
  );
}

export function SubmissionStatusBadge({ status }: { status: ContestSubmissionStatus }) {
  const { t } = useLanguage();
  if (status === 'draft') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
        <FileEdit className="h-3 w-3" aria-hidden="true" />
        <span>{t('บันทึกร่าง', 'Draft')}</span>
      </span>
    );
  }
  if (status === 'under_review') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200/80">
        <Clock className="h-3 w-3" aria-hidden="true" />
        <span>{t('รอประกาศผล', 'Under Review')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-navy-200/80">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      <span>{t('ส่งผลงานแล้ว', 'Submitted')}</span>
    </span>
  );
}

export function ResultStatusBadge({
  status,
  awardTitle,
}: {
  status: ContestResultStatus;
  awardTitle?: string;
}) {
  const { t } = useLanguage();
  if (status === 'awarded') {
    return (
      <span
        title={awardTitle}
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80"
      >
        <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span className="max-w-[160px] truncate">{t('ได้รับรางวัล', 'Awarded')}</span>
      </span>
    );
  }
  if (status === 'shortlisted') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span>{t('ผ่านคัดเลือก', 'Shortlisted')}</span>
      </span>
    );
  }
  if (status === 'not_selected') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
        <XCircle className="h-3 w-3" aria-hidden="true" />
        <span>{t('ไม่ผ่านคัดเลือก', 'Not Selected')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80">
      <Clock className="h-3 w-3" aria-hidden="true" />
      <span>{t('รอประกาศผล', 'Pending')}</span>
    </span>
  );
}

export function DeadlineChip({ closeDate }: { closeDate?: string }) {
  const { t } = useLanguage();
  const days = getDaysRemaining(closeDate);
  if (days === null || days < 0) return null;
  if (days <= 14) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-crimson-50 px-2 py-0.5 text-[11px] font-semibold text-crimson-700 ring-1 ring-crimson-200/80">
        <Clock className="h-3 w-3" aria-hidden="true" />
        <span>
          {days === 0
            ? t('ปิดรับวันนี้', 'Closes today')
            : t(`เหลือ ${days} วัน`, `${days}d left`)}
        </span>
      </span>
    );
  }
  return null;
}
