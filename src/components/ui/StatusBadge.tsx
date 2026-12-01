import {
  AlertCircle,
  Award,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  PlayCircle,
  Send,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { MedalTier, PdcaStep, WorkflowStatus } from '../../types/quality';
import { getMedalMeta, getStatusMeta, type StatusTone } from '../../utils/workflowEngine';

const TONE_CLASSES: Record<StatusTone, string> = {
  slate: 'border-navy-200 bg-navy-50 text-navy-800',
  blue: 'border-navy-200 bg-navy-50 text-navy-900',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  teal: 'border-navy-300 bg-navy-100/70 text-navy-900',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  violet: 'border-navy-800 bg-navy-900 text-white',
  rose: 'border-crimson-200 bg-crimson-50 text-crimson-700',
};

function StatusIcon({ status }: { status: WorkflowStatus }) {
  switch (status) {
    case 'Draft':
      return <FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'Abstract Revision Required':
    case 'Full Submission Revision Required':
    case 'Detailed Revision Required':
    case 'Final Revision Required':
      return <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'Abstract Approved':
    case 'Final Approved':
    case 'Closed':
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'Planning Scheduled':
    case 'Presentation Scheduled':
      return <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'In Progress':
      return <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'Judge Reviewing':
    case 'Pending Judge Final Change Review':
      return <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'Final Submission':
      return <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  showEnglish = false,
}: {
  status: WorkflowStatus;
  showEnglish?: boolean;
}) {
  const { lang } = useLanguage();
  const meta = getStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[meta.tone]}`}
    >
      <StatusIcon status={status} />
      <span>{lang === 'en' ? meta.status : meta.thaiLabel}</span>
      {showEnglish && lang === 'th' && (
        <span className="font-mono text-[11px] opacity-75">({meta.status})</span>
      )}
    </span>
  );
}

export function MedalBadge({
  tier,
  closedCount,
}: {
  tier: MedalTier;
  closedCount?: number;
}) {
  const { lang } = useLanguage();
  const meta = getMedalMeta(tier);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${meta.badgeClass}`}
      title={lang === 'en' ? meta.enRequirementText : meta.requirementText}
    >
      <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{lang === 'en' ? meta.enLabel : meta.thaiLabel}</span>
      {typeof closedCount === 'number' && closedCount > 0 && (
        <span className="font-mono text-[10px] opacity-80 tabular-nums">({closedCount})</span>
      )}
    </span>
  );
}

export function StepTextLabel({ step }: { step: PdcaStep }) {
  const labels: Record<PdcaStep, { text: string; className: string }> = {
    1: {
      text: 'Step 1 · PLAN',
      className: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    2: {
      text: 'Step 2 · DO',
      className: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    3: {
      text: 'Step 3 · STUDY',
      className: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    },
    4: {
      text: 'Step 4 · CLOSED',
      className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    },
  };
  const item = labels[step];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap ${item.className}`}
    >
      {item.text}
    </span>
  );
}
