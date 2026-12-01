import { Check, ChevronDown, Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage, type Language } from '../../context/LanguageContext';

const OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'th', label: 'ภาษาไทย (TH)', short: 'TH' },
  { code: 'en', label: 'English (ENG)', short: 'ENG' },
];

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const currentShort = lang === 'th' ? 'TH' : 'ENG';

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch language"
        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-navy-200/90 bg-white px-3 py-1.5 text-xs font-bold text-navy-900 shadow-2xs transition-all duration-150 hover:border-navy-400 hover:bg-navy-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900"
      >
        <Languages className="h-4 w-4 text-crimson-600" aria-hidden="true" />
        <span className="tracking-wide">{currentShort}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-navy-500 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Language options"
          className="absolute right-0 z-50 mt-1.5 w-40 overflow-hidden rounded-xl border border-navy-200/90 bg-white p-1 shadow-[0_12px_32px_-12px_rgba(9,24,48,0.22)]"
        >
          {OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLang(opt.code);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-navy-900 text-white'
                    : 'text-navy-900 hover:bg-navy-50'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 text-crimson-300" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
