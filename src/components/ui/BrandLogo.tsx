import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export const HOSPITAL_LOGO_SRC = '/assets/aistudio/image_453060bc.png';

type BrandLogoVariant = 'navbar' | 'sidebar' | 'login' | 'footer';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
}

export function BrandLogo({ variant = 'navbar', className = '' }: BrandLogoProps) {
  const { t } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  if (variant === 'footer') {
    return (
      <div className={`flex flex-wrap items-center gap-3 ${className}`}>
        <div className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5 shadow-2xs">
          {!imgFailed ? (
            <img
              src={HOSPITAL_LOGO_SRC}
              alt="Bangkok Hospital Phuket"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-7 w-auto object-contain"
            />
          ) : (
            <span className="text-xs font-bold tracking-tight text-navy-950 whitespace-nowrap">
              Bangkok Hospital Phuket
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">BPK Innovation Conceptual</p>
          <p className="text-xs text-navy-300">
            {t(
              'ระบบบริหารจัดการผลงานพัฒนาคุณภาพโรงพยาบาล',
              'Hospital Quality Improvement Project Management System',
            )}
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
        {!imgFailed ? (
          <img
            src={HOSPITAL_LOGO_SRC}
            alt="Bangkok Hospital Phuket"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-8 w-auto shrink-0 object-contain"
          />
        ) : (
          <span className="text-xs font-bold tracking-tight text-navy-950 whitespace-nowrap">
            Bangkok Hospital Phuket
          </span>
        )}
        <span className="h-6 w-px shrink-0 bg-navy-200" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold leading-tight tracking-tight text-navy-950">
            BPK Innovation Conceptual
          </p>
          <p className="truncate text-[10px] font-medium text-crimson-600">
            {t('ศูนย์พัฒนาคุณภาพ', 'Hospital Quality')}
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'login') {
    return (
      <div className={`flex flex-wrap items-center gap-3.5 ${className}`}>
        {!imgFailed ? (
          <img
            src={HOSPITAL_LOGO_SRC}
            alt="Bangkok Hospital Phuket"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-10 w-auto shrink-0 object-contain sm:h-11"
          />
        ) : (
          <span className="text-sm font-bold tracking-tight text-navy-950">
            Bangkok Hospital Phuket
          </span>
        )}
        <span className="hidden h-7 w-px bg-navy-200 sm:block" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-tight text-navy-950 sm:text-base">
            BPK Innovation Conceptual
          </p>
          <p className="text-xs font-medium text-crimson-600">
            {t(
              'ศูนย์พัฒนาคุณภาพ · ระบบบริหารงานคุณภาพ PDCA',
              'Hospital Quality · PDCA Management System',
            )}
          </p>
        </div>
      </div>
    );
  }

  // Default: 'navbar' (Clean single-row lockup for Landing Top Bar)
  return (
    <div className={`flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {!imgFailed ? (
        <img
          src={HOSPITAL_LOGO_SRC}
          alt="Bangkok Hospital Phuket"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-8 w-auto shrink-0 object-contain sm:h-9"
        />
      ) : (
        <span className="text-sm font-bold tracking-tight text-navy-950">
          Bangkok Hospital Phuket
        </span>
      )}
      <span className="hidden h-6 w-px bg-navy-200 sm:inline-block" aria-hidden="true" />
      <span className="hidden text-sm font-bold tracking-tight text-navy-950 sm:inline">
        BPK Innovation Conceptual
      </span>
    </div>
  );
}
