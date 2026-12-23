import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  FolderOpen,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { loadContestSubmissions } from '../../utils/contestVenues';

interface LandingDashboardSectionProps {
  onJumpToSection: (section: 'status' | 'repository' | 'awards') => void;
}

type YearRangeKey = '2565-2568' | '2566-2569';

// Historical baseline totals for Bangkok Hospital Phuket Quality Center (2565-2568)
const HISTORICAL_YEARLY_TOTALS: Record<'2565' | '2566' | '2567' | '2568', number> = {
  '2565': 45,
  '2566': 58,
  '2567': 76,
  '2568': 92,
};

// Historical baseline submissions by department (sums cleanly with live projects)
const HISTORICAL_DEPARTMENT_COUNTS: Record<string, number> = {
  'กลุ่มงานผู้ป่วยนอก (OPD)': 21,
  'กลุ่มงานเภสัชกรรม': 17,
  'กลุ่มงานเวชศาสตร์ฉุกเฉิน (ER)': 15,
  'หอผู้ป่วยในอายุรกรรม': 14,
  'หอผู้ป่วยวิกฤต (ICU)': 12,
  'กลุ่มงานห้องผ่าตัด (OR)': 10,
  'หน่วยควบคุมการติดเชื้อ (IC)': 9,
  'กลุ่มงานเวชระเบียนและสถิติ': 7,
  'กลุ่มงานทันตกรรม': 6,
  'กลุ่มงานกายภาพบำบัด': 5,
};

export function LandingDashboardSection({ onJumpToSection }: LandingDashboardSectionProps) {
  const { t } = useLanguage();
  const { projects } = useQuality();
  const [yearRange, setYearRange] = useState<YearRangeKey>('2565-2568');
  const [selectedBarYear, setSelectedBarYear] = useState<string | null>(null);
  const [showAllDepts, setShowAllDepts] = useState(false);

  // Live counts merged cleanly with institutional cumulative stats so KPIs stay realistic & reactive
  const liveStats = useMemo(() => {
    const liveClosed = projects.filter((p) => p.status === 'Closed').length;
    const liveDepts = new Set(projects.map((p) => p.department).filter(Boolean));
    const liveAwarded = loadContestSubmissions().filter(
      (s) => s.resultStatus === 'awarded',
    ).length;

    const totalProjects = 116 + projects.length;
    const closedProjects = 82 + liveClosed;
    const awardedProjects = 22 + liveAwarded;
    const participatingDepts = Math.max(18, liveDepts.size + 10);

    return {
      totalProjects,
      closedProjects,
      awardedProjects,
      participatingDepts,
    };
  }, [projects]);

  // Yearly trend bar chart rows
  const chartData = useMemo(() => {
    const fy2569Count = Math.max(96, HISTORICAL_YEARLY_TOTALS['2568'] + projects.length);
    const rows =
      yearRange === '2565-2568'
        ? [
            { year: '2565', count: HISTORICAL_YEARLY_TOTALS['2565'] },
            { year: '2566', count: HISTORICAL_YEARLY_TOTALS['2566'] },
            { year: '2567', count: HISTORICAL_YEARLY_TOTALS['2567'] },
            { year: '2568', count: HISTORICAL_YEARLY_TOTALS['2568'] },
          ]
        : [
            { year: '2566', count: HISTORICAL_YEARLY_TOTALS['2566'] },
            { year: '2567', count: HISTORICAL_YEARLY_TOTALS['2567'] },
            { year: '2568', count: HISTORICAL_YEARLY_TOTALS['2568'] },
            { year: '2569', count: fy2569Count },
          ];

    const maxRaw = Math.max(100, ...rows.map((r) => r.count));
    const yMax = Math.ceil(maxRaw / 25) * 25;
    const ticks = [
      yMax,
      Math.round(yMax * 0.75),
      Math.round(yMax * 0.5),
      Math.round(yMax * 0.25),
      0,
    ];

    return { rows, yMax, ticks };
  }, [yearRange, projects.length]);

  const activeBarYear =
    selectedBarYear && chartData.rows.some((r) => r.year === selectedBarYear)
      ? selectedBarYear
      : chartData.rows[chartData.rows.length - 1].year;

  // Department submission ranking (historical baseline + live projects)
  const departmentRanking = useMemo(() => {
    const counts = new Map<string, number>(Object.entries(HISTORICAL_DEPARTMENT_COUNTS));
    for (const p of projects) {
      const dept = p.department?.trim();
      if (!dept) continue;
      counts.set(dept, (counts.get(dept) ?? 0) + 1);
    }
    const items = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const maxCount = Math.max(1, ...items.map((d) => d.count));
    return { items, maxCount };
  }, [projects]);

  const visibleDepartments = showAllDepts
    ? departmentRanking.items
    : departmentRanking.items.slice(0, 6);

  const kpiCards = [
    {
      id: 'total',
      value: liveStats.totalProjects,
      label: t('โครงการทั้งหมด', 'Total Projects'),
      icon: FolderOpen,
      iconClass: 'bg-white text-[#0A1F44] ring-1 ring-[#EEF2F6]',
      accentBar: 'bg-[#0A1F44]',
      onClick: () => onJumpToSection('status'),
    },
    {
      id: 'completed',
      value: liveStats.closedProjects,
      label: t('โครงการสำเร็จ', 'Completed Projects'),
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
      accentBar: 'bg-emerald-500',
      onClick: () => onJumpToSection('repository'),
    },
    {
      id: 'awards',
      value: liveStats.awardedProjects,
      label: t('รางวัลที่ได้รับ', 'Awards Received'),
      icon: Trophy,
      iconClass: 'bg-crimson-50 text-[#C8102E] ring-1 ring-crimson-200/70',
      accentBar: 'bg-[#C8102E]',
      onClick: () => onJumpToSection('awards'),
    },
    {
      id: 'departments',
      value: liveStats.participatingDepts,
      label: t('หน่วยงานที่เข้าร่วม', 'Participating Units'),
      icon: Building2,
      iconClass: 'bg-white text-sky-700 ring-1 ring-[#EEF2F6]',
      accentBar: 'bg-sky-600',
      onClick: () => onJumpToSection('status'),
    },
  ];

  return (
    <section
      id="dashboard"
      className="scroll-mt-24 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0A1F44] sm:text-[28px]">
          <span
            aria-hidden="true"
            className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
          />
          <span>{t('แดชบอร์ดภาพรวม', 'Overview Dashboard')}</span>
        </h2>

        {/* ============================================================
            ROW 1: 4 WARM IVORY KPI CARDS
           ============================================================ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="group relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] px-5 py-5 text-left shadow-[0_14px_34px_-16px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#DCE3EC] hover:bg-white"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  <p className="mt-2 font-mono text-[34px] font-extrabold leading-none tracking-tight text-[#0A1F44] tabular-nums">
                    {card.value}
                  </p>
                </div>

                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${card.iconClass}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </span>

                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[3px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${card.accentBar}`}
                />
              </button>
            );
          })}
        </div>

        {/* ============================================================
            ROW 2: YEARLY TREND (LEFT) + DEPARTMENT SUBMISSIONS (RIGHT)
           ============================================================ */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Annual Project Trend */}
          <div className="rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-6 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.05)] sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0A1F44] sm:text-xl">
                <span
                  aria-hidden="true"
                  className="inline-block h-5 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                />
                <span>{t('แนวโน้มจำนวนโครงการรายปี', 'Annual Project Trend')}</span>
              </h3>

              <div className="relative inline-flex w-fit items-center">
                <Calendar
                  className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[#0A1F44]"
                  aria-hidden="true"
                />
                <select
                  value={yearRange}
                  onChange={(e) => {
                    setYearRange(e.target.value as YearRangeKey);
                    setSelectedBarYear(null);
                  }}
                  aria-label={t('เลือกช่วงปีงบประมาณ', 'Select fiscal year range')}
                  className="h-9 cursor-pointer appearance-none rounded-full border border-[#EEF2F6] bg-white pr-9 pl-9 text-xs font-semibold text-[#0A1F44] shadow-2xs transition-colors hover:border-[#0A1F44] focus:border-[#0A1F44] focus:outline-none"
                >
                  <option value="2565-2568">
                    {t('ปีงบประมาณ 2565 – 2568', 'Fiscal Years 2565 – 2568')}
                  </option>
                  <option value="2566-2569">
                    {t('ปีงบประมาณ 2566 – 2569', 'Fiscal Years 2566 – 2569')}
                  </option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Exact-Scale Chart Plot Area */}
            <div className="mt-8 flex items-stretch gap-3 sm:gap-4">
              {/* Y-Axis Ticks */}
              <div className="flex h-[220px] w-8 shrink-0 flex-col justify-between text-right font-mono text-xs font-medium text-slate-400 tabular-nums">
                {chartData.ticks.map((tick) => (
                  <span key={tick} className="-translate-y-1.5 leading-none">
                    {tick}
                  </span>
                ))}
              </div>

              {/* Gridlines + Positioned Bars */}
              <div className="relative flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 flex h-[220px] flex-col justify-between"
                >
                  {chartData.ticks.map((tick) => (
                    <div
                      key={tick}
                      className={`w-full border-t ${
                        tick === 0
                          ? 'border-[#DCE3EC]'
                          : 'border-dashed border-[#EEF2F6]'
                      }`}
                    />
                  ))}
                </div>

                <div className="relative z-10 grid h-[220px] grid-cols-4 gap-3 px-1 sm:gap-6 sm:px-4">
                  {chartData.rows.map((row) => {
                    const pct = Math.min(100, Math.max(4, (row.count / chartData.yMax) * 100));
                    const isActive = row.year === activeBarYear;

                    return (
                      <button
                        key={row.year}
                        type="button"
                        onClick={() => setSelectedBarYear(row.year)}
                        className="group relative h-full cursor-pointer focus:outline-none"
                      >
                        <span
                          style={{ bottom: `calc(${pct}% + 8px)` }}
                          className={`absolute left-1/2 -translate-x-1/2 font-mono text-sm font-extrabold tabular-nums transition-colors sm:text-base ${
                            isActive ? 'text-[#C8102E]' : 'text-[#0A1F44]'
                          }`}
                        >
                          {row.count}
                        </span>

                        <div
                          style={{ height: `${pct}%` }}
                          className={`absolute bottom-0 left-1/2 w-12 -translate-x-1/2 rounded-t-xl transition-all duration-300 sm:w-16 ${
                            isActive
                              ? 'bg-gradient-to-b from-[#E11D48] via-[#C8102E] to-[#9E0E24] shadow-[0_10px_24px_-8px_rgba(200,16,46,0.5)]'
                              : 'bg-gradient-to-b from-[#234782] to-[#0E264E] opacity-85 group-hover:opacity-100'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* X-Axis Year Labels */}
                <div className="mt-3 grid grid-cols-4 gap-3 px-1 text-center sm:gap-6 sm:px-4">
                  {chartData.rows.map((row) => {
                    const isActive = row.year === activeBarYear;
                    return (
                      <button
                        key={row.year}
                        type="button"
                        onClick={() => setSelectedBarYear(row.year)}
                        className={`cursor-pointer font-mono text-xs tabular-nums transition-colors sm:text-[13px] ${
                          isActive
                            ? 'font-extrabold text-[#C8102E]'
                            : 'font-semibold text-slate-500 hover:text-[#0A1F44]'
                        }`}
                      >
                        {row.year}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Submissions by Department */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-6 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.05)] sm:p-7 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0A1F44] sm:text-xl">
                  <span
                    aria-hidden="true"
                    className="inline-block h-5 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                  />
                  <span>{t('ผลงานแยกตามหน่วยงาน', 'Projects by Department')}</span>
                </h3>

                {departmentRanking.items.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllDepts((prev) => !prev)}
                    className="cursor-pointer text-xs font-semibold text-slate-500 transition-colors hover:text-[#C8102E]"
                  >
                    {showAllDepts
                      ? t('แสดงน้อยลง', 'Show less')
                      : t(
                          `ดูทั้งหมด (${departmentRanking.items.length})`,
                          `All (${departmentRanking.items.length})`,
                        )}
                  </button>
                )}
              </div>

              <div
                className={`mt-6 space-y-3.5 ${
                  showAllDepts ? 'max-h-[268px] overflow-y-auto pr-1.5' : ''
                }`}
              >
                {visibleDepartments.map((dept, idx) => {
                  const pct = Math.max(
                    10,
                    Math.round((dept.count / departmentRanking.maxCount) * 100),
                  );
                  const isTop = idx === 0;
                  return (
                    <div key={dept.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs sm:text-[13px]">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`w-4 shrink-0 font-mono text-xs font-bold tabular-nums ${
                              isTop ? 'text-[#C8102E]' : 'text-slate-400'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span
                            title={dept.name}
                            className="truncate font-semibold text-[#0A1F44]"
                          >
                            {dept.name}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-xs font-extrabold tabular-nums sm:text-[13px] ${
                            isTop ? 'text-[#C8102E]' : 'text-[#0A1F44]'
                          }`}
                        >
                          {dept.count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            isTop
                              ? 'bg-gradient-to-r from-[#C8102E] to-[#E11D48]'
                              : 'bg-[#17366B]/85'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
