import { CheckCircle2, Lock } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { QualityProject } from '../../types/quality';
import { PDCA_STEPS_META } from '../../utils/workflowEngine';

export function WorkflowStepper({ project }: { project: QualityProject }) {
  const { lang, t } = useLanguage();
  return (
    <div className="rounded-2xl border border-navy-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-bold text-navy-950">
            {t('ความคืบหน้า Workflow PDCA 4 ขั้นตอน', '4-Step PDCA Workflow Progress')}
          </h2>
          <p className="text-xs text-slate-600">
            {t(
              'ระบบควบคุมลำดับขั้นตอนอัตโนมัติ (ไม่สามารถข้ามขั้นตอนก่อนหน้าได้)',
              'Sequential gate control (cannot skip previous steps)',
            )}
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-crimson-600 tabular-nums">
          {t(`ขั้นตอนปัจจุบัน: Step ${project.currentStep} / 4`, `Current Step: ${project.currentStep} / 4`)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PDCA_STEPS_META.map((item) => {
          const isClosedAll = project.status === 'Closed';
          const isCompleted = isClosedAll || item.step < project.currentStep;
          const isCurrent = !isClosedAll && item.step === project.currentStep;

          return (
            <div
              key={item.step}
              className={`rounded-xl border p-4 transition-colors ${isCurrent
                  ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
                  : isCompleted
                    ? 'border-navy-200 bg-navy-50/70 text-navy-950'
                    : 'border-navy-200/60 bg-white text-slate-500 opacity-80'
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] font-bold ${isCurrent
                      ? 'text-crimson-300'
                      : isCompleted
                        ? 'text-navy-800'
                        : 'text-slate-500'
                    }`}
                >
                  {item.code}
                </span>
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 text-navy-800 shrink-0" aria-hidden="true" />
                ) : isCurrent ? (
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-crimson-300">
                    Active
                  </span>
                ) : (
                  <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                )}
              </div>
              <p
                className={`mt-1.5 text-sm font-bold ${isCurrent ? 'text-white' : 'text-navy-950'
                  }`}
              >
                {lang === 'en' ? item.enTitle : item.title}
              </p>
              <p
                className={`mt-1 text-xs leading-relaxed ${isCurrent ? 'text-navy-100/90' : 'text-slate-600'
                  }`}
              >
                {lang === 'en' ? item.enSubtitle : item.subtitle}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
