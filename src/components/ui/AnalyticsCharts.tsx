import { useLanguage } from '../../context/LanguageContext';
import type { DashboardAnalytics } from '../../utils/workflowEngine';

const CATEGORY_COLORS: Record<string, string> = {
  CQI: 'bg-navy-900',
  Kaizen: 'bg-crimson-600',
  Lean: 'bg-navy-700',
  Innovation: 'bg-crimson-500',
  R2R: 'bg-navy-500',
};

export function AnalyticsCharts({ analytics }: { analytics: DashboardAnalytics }) {
  const { lang, t } = useLanguage();
  const maxCat = Math.max(1, ...analytics.byCategory.map((c) => c.count));
  const maxDept = Math.max(1, ...analytics.byDepartment.map((d) => d.count));
  const activeStatuses = analytics.byStatus.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Category Distribution Bar Chart */}
      <div className="rounded-2xl border border-navy-200/80 bg-white p-6 lg:col-span-5">
        <h2 className="text-sm font-bold text-navy-950">
          {t('จำนวนผลงานแยกตามประเภท', 'Projects by Category')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          {t('CQI, Kaizen, Lean, Innovation และ R2R', 'CQI, Kaizen, Lean, Innovation & R2R')}
        </p>

        <div className="mt-5 space-y-3.5">
          {analytics.byCategory.map((item) => {
            const pct = Math.round((item.count / maxCat) * 100);
            return (
              <div key={item.category}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-navy-900">{item.category}</span>
                  <span className="font-mono font-semibold text-navy-950 tabular-nums">
                    {t(
                      `${item.count} โครงการ`,
                      `${item.count} ${item.count === 1 ? 'project' : 'projects'}`,
                    )}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-navy-100">
                  <div
                    className={`h-full rounded-full transition-all ${CATEGORY_COLORS[item.category] ?? 'bg-navy-900'}`}
                    style={{ width: `${Math.max(item.count > 0 ? 8 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* PDCA Step Breakdown */}
        <div className="mt-6 border-t border-navy-100 pt-5">
          <p className="text-xs font-bold text-navy-900">
            {t('สัดส่วนตามขั้นตอน PDCA (Step 1–4)', 'Breakdown by PDCA Step (Steps 1–4)')}
          </p>
          <div className="mt-3 grid grid-cols-2 divide-y divide-navy-200/70 overflow-hidden rounded-xl border border-navy-200/80 bg-navy-50/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {analytics.byStep.map((s) => (
              <div key={s.step} className="p-3">
                <p className="font-mono text-[11px] font-semibold text-navy-700">Step {s.step}</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-navy-950 tabular-nums">
                  {s.count}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Department Breakdown */}
      <div className="rounded-2xl border border-navy-200/80 bg-white p-6 lg:col-span-7">
        <h2 className="text-sm font-bold text-navy-950">
          {t('จำนวนผลงานตามหน่วยงาน / หอผู้ป่วย', 'Projects by Department / Ward')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          {t(
            'สรุปการส่งผลงานของทุกหน่วยงานในโรงพยาบาล',
            'Summary of submissions across all hospital departments',
          )}
        </p>

        <div className="mt-4 space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {analytics.byDepartment.length === 0 ? (
            <p className="text-xs text-slate-500">
              {t('ยังไม่มีข้อมูลผลงานในระบบ', 'No project data available')}
            </p>
          ) : (
            analytics.byDepartment.map((dept, index) => {
              const pct = Math.round((dept.count / maxDept) * 100);
              return (
                <div key={dept.department} className="flex items-center gap-3 text-xs">
                  <span className="w-44 shrink-0 truncate font-medium text-navy-900" title={dept.department}>
                    {dept.department}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
                    <div
                      className={`h-full rounded-full ${index === 0 ? 'bg-crimson-600' : 'bg-navy-900'}`}
                      style={{ width: `${Math.max(10, pct)}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono font-semibold text-navy-950 tabular-nums shrink-0">
                    {dept.count}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Status Distribution Table */}
        <div className="mt-6 border-t border-navy-100 pt-5">
          <p className="text-xs font-bold text-navy-900 mb-3">
            {t('สรุปตามสถานะ Workflow ปัจจุบัน', 'Summary by Current Workflow Status')}
          </p>
          <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {activeStatuses.map((item) => {
              const statusLabel = lang === 'en' ? item.status : item.thaiLabel;
              return (
                <div
                  key={item.status}
                  className="flex items-center justify-between gap-2 border-b border-navy-100 py-1.5 text-xs"
                >
                  <span className="truncate text-slate-700" title={statusLabel}>
                    {statusLabel}
                  </span>
                  <span className="font-mono font-bold text-navy-950 tabular-nums shrink-0">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
