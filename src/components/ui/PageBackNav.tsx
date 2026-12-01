import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { getBackDestination } from '../../utils/workflowEngine';
import { BTN } from './uiTokens';

interface PageBackNavProps {
  customTo?: string;
  customLabel?: string;
  className?: string;
}

export function PageBackTop({ customTo, customLabel, className = '' }: PageBackNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser } = useQuality();

  const destination = currentUser
    ? getBackDestination(currentUser.role, location.pathname, lang)
    : {
        to: '/',
        label: t('หน้าข้อมูลแนะนำระบบ', 'Home'),
        buttonText: t('ย้อนกลับไปหน้าข้อมูลแนะนำระบบ', 'Back to Home'),
      };

  const targetTo = customTo ?? destination.to;
  const buttonText = customLabel ?? destination.buttonText;

  return (
    <div className={`mb-2 ${className}`}>
      <button
        type="button"
        onClick={() => navigate(targetTo)}
        data-testid="page-back-top"
        className={`${BTN.secondarySm} min-h-[38px] rounded-xl px-3.5 text-navy-800`}
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{buttonText}</span>
      </button>
    </div>
  );
}

export function PageBackBottom({ customTo, customLabel, className = '' }: PageBackNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser } = useQuality();

  const destination = currentUser
    ? getBackDestination(currentUser.role, location.pathname, lang)
    : {
        to: '/',
        label: t('หน้าข้อมูลแนะนำระบบ', 'Home'),
        buttonText: t('ย้อนกลับไปหน้าข้อมูลแนะนำระบบ', 'Back to Home'),
      };

  const targetTo = customTo ?? destination.to;
  const targetLabel = customLabel
    ? customLabel.replace(/^(ย้อนกลับไป|Back to\s+)/, '')
    : destination.label;
  const buttonText = customLabel ?? destination.buttonText;

  return (
    <div
      className={`mt-10 flex flex-col gap-3 border-t border-navy-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <p className="text-xs text-slate-600">
        {t('ปลายทางย้อนกลับ:', 'Return destination:')} {targetLabel}
      </p>
      <button
        type="button"
        onClick={() => navigate(targetTo)}
        data-testid="page-back-bottom"
        className={`${BTN.secondary} min-h-[42px] text-sm`}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{buttonText}</span>
      </button>
    </div>
  );
}
