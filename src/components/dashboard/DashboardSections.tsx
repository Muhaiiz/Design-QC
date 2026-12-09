import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  Filter,
  Layers,
  Search,
  Sparkles,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import type { PdcaStep, QualityProject, UserRole, WorkflowStatus } from '../../types/quality';
import {
  formatThaiDateTime,
  WORKFLOW_STATUS_LIST,
  type DashboardAnalytics,
} from '../../utils/workflowEngine';
import { StatusBadge, StepTextLabel } from '../ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';

export type FiscalYearFilter = 'all' | '2569' | '2568' | '2567';

export function matchesFiscalYear(project: QualityProject, fiscalYear: FiscalYearFilter): boolean {
  if (fiscalYear === 'all') return true;
  if (project.projectCode.includes(`-${fiscalYear}-`)) return true;
  const createdYearBe = String(new Date(project.createdAt).getFullYear() + 543);
  return createdYearBe === fiscalYear;
}

export interface DashboardKpiCard {
  id: string;
  label: string;
  value: number;
  sublabel?: string;
  icon: LucideIcon;
  iconBoxClass: string;
  valueClass: string;
  onClick?: () => void;
}

function AnimatedNumber({
  value,
  delay = 0,
  decimals = 0,
  suffix = '',
}: {
  value: number;
  delay?: number;
  decimals?: number;
  suffix?: string;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (value <= 0) {
      setDisplayValue(0);
      return;
    }

    let rafId = 0;
    const duration = 800;
    const startDelayMs = delay * 1000;
    const startTime = performance.now() + startDelayMs;

    const tick = (now: number) => {
      if (now < startTime) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = eased * value;
      setDisplayValue(decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    setDisplayValue(0);
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, delay, decimals]);

  const formatted = decimals > 0 ? displayValue.toFixed(decimals) : String(displayValue);

  return (
    <motion.span
      key={value}
      initial={{ scale: 0.68, y: 8, opacity: 0.35 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      transition={{
        type: 'spring',
        stiffness: 340,
        damping: 12,
        delay,
      }}
      className="inline-block origin-left"
    >
      {formatted}
      {suffix}
    </motion.span>
  );
}

export function DashboardOverviewCards({
  cards,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  animateNumbers = false,
}: {
  cards: DashboardKpiCard[];
  columnsClass?: string;
  animateNumbers?: boolean;
}) {
  return (
    <section aria-label="Dashboard Overview" className={`grid gap-4 ${columnsClass}`}>
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const interactive = Boolean(card.onClick);
        return (
          <motion.button
            key={card.id}
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.05 }}
            onClick={card.onClick}
            disabled={!interactive}
            className={`group relative flex min-h-[100px] flex-col justify-between overflow-hidden rounded-2xl border border-navy-200/80 bg-white px-5 py-4 text-left shadow-[0_10px_28px_-16px_rgba(9,24,48,0.16)] transition-all duration-200 ${
              interactive
                ? 'cursor-pointer hover:-translate-y-1 hover:border-navy-300 hover:shadow-[0_18px_36px_-16px_rgba(9,24,48,0.24)]'
                : 'cursor-default'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <p className="text-xs font-semibold leading-snug text-slate-500">{card.label}</p>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${card.iconBoxClass}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <p
                className={`font-mono text-2xl font-bold leading-none tabular-nums sm:text-[26px] ${card.valueClass}`}
              >
                {animateNumbers ? (
                  <AnimatedNumber value={card.value} delay={idx * 0.06} />
                ) : (
                  card.value
                )}
              </p>
              {card.sublabel && (
                <span className="truncate rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/70 transition-colors group-hover:bg-navy-50 group-hover:text-navy-800">
                  {card.sublabel}
                </span>
              )}
            </div>
          </motion.button>
        );
      })}
    </section>
  );
}

interface ActivityItem {
  id: string;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  action: string;
  actorName: string;
  actorRole: UserRole;
  createdAt: string;
}

export function RecentActivitiesTimeline({
  projects,
  getDetailPath,
  maxItems = 6,
}: {
  projects: QualityProject[];
  getDetailPath: (project: QualityProject) => string;
  maxItems?: number;
}) {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const activities = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];
    for (const project of projects) {
      for (const h of project.history) {
        items.push({
          id: `${project.id}-${h.id}`,
          projectId: project.id,
          projectCode: project.projectCode,
          projectTitle: project.title,
          action: h.action,
          actorName: h.actorName,
          actorRole: h.actorRole,
          createdAt: h.createdAt,
        });
      }
    }
    return items
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, maxItems);
  }, [projects, maxItems]);

  const roleBadgeLabel = (role: UserRole) => {
    if (role === 'admin') return 'Admin';
    if (role === 'judge') return 'Working Team';
    return 'User';
  };

  return (
    <section
      className={`${CARD_CLASS} flex flex-col p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)]`}
      aria-label="Recent Activities"
    >
      <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <h2 className="text-sm font-bold text-navy-950">
            {t('กิจกรรมล่าสุดของระบบ', 'Recent Activities')}
          </h2>
        </div>
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 tabular-nums">
          {activities.length}
        </span>
      </div>

      {activities.length === 0 ? (
        <p className="py-10 text-center text-xs text-slate-500">
          {t('ยังไม่มีประวัติกิจกรรมในขอบเขตสิทธิ์นี้', 'No recent activities yet.')}
        </p>
      ) : (
        <ol className="relative mt-4 space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[9px] before:w-px before:bg-indigo-100">
          {activities.map((item) => {
            const targetProject = projects.find((p) => p.id === item.projectId);
            return (
              <li key={item.id} className="relative pl-7">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 left-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600 ring-2 ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => targetProject && navigate(getDetailPath(targetProject))}
                  className="group block w-full cursor-pointer text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                      {item.projectCode}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {item.actorName} ({roleBadgeLabel(item.actorRole)})
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs font-semibold text-navy-950 group-hover:text-indigo-700">
                    {item.action}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.projectTitle}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                    {formatThaiDateTime(item.createdAt, lang)}
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function PdcaTrendAndGaugeRow({
  projects,
  analytics,
  stepFilter,
  onSelectStep,
  onViewTable,
  bannerTitle,
  bannerDescription,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  showBanner = true,
  showGauge = true,
  animateNumbers = false,
}: {
  projects: QualityProject[];
  analytics: DashboardAnalytics;
  stepFilter?: 'all' | PdcaStep;
  onSelectStep?: (step: 'all' | PdcaStep) => void;
  onViewTable: () => void;
  bannerTitle?: string;
  bannerDescription?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  showBanner?: boolean;
  showGauge?: boolean;
  animateNumbers?: boolean;
}) {
  const { lang, t } = useLanguage();

  const activeInProgressCount = useMemo(
    () => projects.filter((p) => p.status !== 'Closed' && p.status !== 'Draft').length,
    [projects],
  );

  const completionPct = useMemo(() => {
    if (analytics.total === 0) return 0;
    return Number(((analytics.closedCount / analytics.total) * 100).toFixed(1));
  }, [analytics.total, analytics.closedCount]);

  const trendSeries = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; count: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(lang === 'en' ? 'en-US' : 'th-TH', {
        month: 'short',
      });
      months.push({ key, label, count: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const p of projects) {
      const d = new Date(p.updatedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) bucket.count += 1;
    }
    return months;
  }, [projects, lang]);

  const chartGeometry = useMemo(() => {
    const width = 460;
    const height = 150;
    const padX = 24;
    const padY = 18;
    const maxVal = Math.max(4, ...trendSeries.map((m) => m.count));

    const pts = trendSeries.map((m, idx) => {
      const x =
        trendSeries.length === 1
          ? width / 2
          : padX + (idx / (trendSeries.length - 1)) * (width - padX * 2);
      const y = height - padY - (m.count / maxVal) * (height - padY * 2);
      return { x, y, ...m };
    });

    if (pts.length === 0) {
      return { width, height, linePath: '', areaPath: '', pts: [] };
    }

    let linePath = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const last = pts[pts.length - 1];
    const first = pts[0];
    const areaPath = `${linePath} L ${last.x} ${height - padY} L ${first.x} ${height - padY} Z`;

    return { width, height, linePath, areaPath, pts };
  }, [trendSeries]);

  const gaugeRadius = 74;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference * (1 - completionPct / 100);

  const pdcaQuickTiles: Array<{
    step: PdcaStep;
    code: string;
    label: string;
    count: number;
    dotClass: string;
  }> = [
    {
      step: 1,
      code: 'PLAN',
      label: t('รอพิจารณาแผนงาน', 'Plan Review'),
      count: analytics.byStep.find((s) => s.step === 1)?.count ?? 0,
      dotClass: 'bg-amber-500',
    },
    {
      step: 2,
      code: 'DO',
      label: t('กำลังดำเนินโครงการ', 'In Execution'),
      count: analytics.byStep.find((s) => s.step === 2)?.count ?? 0,
      dotClass: 'bg-blue-600',
    },
    {
      step: 3,
      code: 'STUDY',
      label: t('อยู่ระหว่างประเมิน', 'Evaluation'),
      count: analytics.byStep.find((s) => s.step === 3)?.count ?? 0,
      dotClass: 'bg-indigo-600',
    },
    {
      step: 4,
      code: 'CLOSED',
      label: t('ปิดโครงการแล้ว', 'Closed'),
      count: analytics.byStep.find((s) => s.step === 4)?.count ?? 0,
      dotClass: 'bg-emerald-600',
    },
  ];

  const hasRightColumn = (showBanner && Boolean(bannerTitle)) || showGauge;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section
        className={`flex flex-col justify-between ${CARD_CLASS} p-5 ${
          hasRightColumn ? 'lg:col-span-7' : 'lg:col-span-12'
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-navy-950">
              {t('ภาพรวมสถานะโครงการตามวงจร PDCA', 'PDCA Project Activity & Status')}
            </h2>

            <button type="button" onClick={onViewTable} className={BTN.secondarySm}>
              {t('ดูรายการทั้งหมด', 'View Table')}
            </button>
          </div>

          <div className="mt-4 w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="h-40 w-full"
              role="img"
              aria-label={t('กราฟแนวโน้มโครงการรายเดือน', 'Monthly project trend chart')}
            >
              <defs>
                <linearGradient id="qcTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.22" />
                  <stop offset="65%" stopColor="#3B82F6" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.2, 0.45, 0.7, 0.9].map((ratio) => (
                <line
                  key={ratio}
                  x1="20"
                  x2={chartGeometry.width - 20}
                  y1={chartGeometry.height * ratio}
                  y2={chartGeometry.height * ratio}
                  stroke="#E2E8F0"
                  strokeDasharray="3 4"
                />
              ))}
              {chartGeometry.pts.map((pt) => (
                <line
                  key={`v-${pt.key}`}
                  x1={pt.x}
                  x2={pt.x}
                  y1={pt.y}
                  y2={chartGeometry.height - 18}
                  stroke="#E2E8F0"
                  strokeDasharray="2 3"
                  opacity={pt.count > 0 ? 0.9 : 0.35}
                />
              ))}
              {chartGeometry.areaPath && (
                <path d={chartGeometry.areaPath} fill="url(#qcTrendFill)" />
              )}
              {chartGeometry.linePath && (
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="#1E3A8A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}
              {chartGeometry.pts.map((pt, idx) => {
                const isLatest = idx === chartGeometry.pts.length - 1;
                const hasValue = pt.count > 0;
                return (
                  <g key={pt.key}>
                    {hasValue && (
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fill="#0F2547"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {pt.count}
                      </text>
                    )}
                    {isLatest && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="8"
                        fill="#1D4ED8"
                        fillOpacity="0.14"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hasValue ? '4.5' : '3.5'}
                      fill={hasValue ? '#1E3A8A' : '#CBD5E1'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="mt-1.5 flex items-center justify-between px-4 text-[11px] font-semibold text-slate-500">
              {trendSeries.map((m, idx) => (
                <span
                  key={m.key}
                  className={`rounded-full px-2.5 py-0.5 ${
                    idx === trendSeries.length - 1
                      ? 'bg-navy-900 text-white shadow-xs'
                      : m.count > 0
                        ? 'text-navy-900'
                        : 'text-slate-400'
                  }`}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-navy-100 pt-4 sm:grid-cols-4">
          {pdcaQuickTiles.map((tile) => {
            const active = stepFilter === tile.step;
            return (
              <button
                key={tile.step}
                type="button"
                onClick={() => {
                  onSelectStep?.(active ? 'all' : tile.step);
                  onViewTable();
                }}
                className={`cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? 'border-navy-800 bg-navy-50/90'
                    : 'border-navy-200/70 bg-navy-50/35 hover:border-navy-400 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-navy-900">
                    <span className={`h-2 w-2 rounded-full ${tile.dotClass}`} />
                    {tile.code}
                  </span>
                  <span className="font-mono text-sm font-bold text-navy-950 tabular-nums">
                    {animateNumbers ? (
                      <AnimatedNumber value={tile.count} delay={0.05} />
                    ) : (
                      tile.count
                    )}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">{tile.label}</p>
              </button>
            );
          })}
        </div>
      </section>

      {hasRightColumn && (
        <div className="flex flex-col gap-5 lg:col-span-5">
          {showBanner && bannerTitle && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-[#132E59] p-6 text-white shadow-[0_14px_28px_-14px_rgba(9,24,48,0.55)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-crimson-600/20 blur-2xl"
              />
              <div className="relative">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-navy-100">
                  <Sparkles className="h-3 w-3 text-crimson-400" aria-hidden="true" />
                  <span>PDCA Quality Center</span>
                </div>
                <h2 className="mt-2.5 text-lg font-bold leading-snug">{bannerTitle}</h2>
                {bannerDescription && (
                  <p className="mt-1 text-xs leading-relaxed text-navy-100/85">
                    {bannerDescription}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {primaryActionLabel && onPrimaryAction && (
                    <button
                      type="button"
                      onClick={onPrimaryAction}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-navy-950 shadow-sm transition-all hover:bg-navy-50"
                    >
                      <span>{primaryActionLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                    </button>
                  )}
                  {secondaryActionLabel && onSecondaryAction && (
                    <button
                      type="button"
                      onClick={onSecondaryAction}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20"
                    >
                      <span>{secondaryActionLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {showGauge && (
            <section className={`flex flex-1 flex-col justify-between ${CARD_CLASS} p-5`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-950">
                  {t('อัตราปิดโครงการสำเร็จ', 'Project Completion Rate')}
                </h2>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                  CLOSED
                </span>
              </div>

              <div className="my-2 flex flex-col items-center justify-center">
                <div className="relative flex items-center justify-center">
                  <svg width="190" height="108" viewBox="0 0 190 108" aria-hidden="true">
                    <defs>
                      <linearGradient id="qcGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#0F2547" />
                        <stop offset="100%" stopColor="#DC2626" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 21 94 A 74 74 0 0 1 169 94"
                      fill="none"
                      stroke="#E6EEF8"
                      strokeWidth="18"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 21 94 A 74 74 0 0 1 169 94"
                      fill="none"
                      stroke="url(#qcGaugeGrad)"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeOffset}
                    />
                  </svg>
                  <div className="absolute bottom-1 text-center">
                    <p className="font-mono text-2xl font-bold text-navy-950 tabular-nums">
                      {animateNumbers ? (
                        <AnimatedNumber value={completionPct} decimals={1} suffix="%" delay={0.12} />
                      ) : (
                        `${completionPct}%`
                      )}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      {analytics.closedCount} / {analytics.total} {t('โครงการ', 'projects')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-navy-100 pt-3 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-navy-50/70 px-3 py-2">
                  <span className="text-slate-600">{t('กำลังดำเนินการ', 'Active')}</span>
                  <span className="font-mono font-bold text-navy-950 tabular-nums">
                    {animateNumbers ? (
                      <AnimatedNumber value={activeInProgressCount} delay={0.16} />
                    ) : (
                      activeInProgressCount
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 px-3 py-2">
                  <span className="text-emerald-800">{t('ปิดแล้ว', 'Closed')}</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {animateNumbers ? (
                      <AnimatedNumber value={analytics.closedCount} delay={0.2} />
                    ) : (
                      analytics.closedCount
                    )}
                  </span>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export function DepartmentAndCategoryRow({
  analytics,
  onFilterTerm,
}: {
  analytics: DashboardAnalytics;
  onFilterTerm?: (term: string) => void;
}) {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className={`${CARD_CLASS} p-5`}>
        <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-navy-800" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('แยกผลงานตามแผนก / หน่วยงาน', 'Projects by Department')}
            </h2>
          </div>
          <span className="rounded-full bg-navy-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-navy-800 tabular-nums">
            {analytics.byDepartment.length}
          </span>
        </div>

        {analytics.byDepartment.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            {t('ยังไม่มีข้อมูลแผนกในขอบเขตนี้', 'No department data in current scope.')}
          </p>
        ) : (
          <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {analytics.byDepartment.map((item) => {
              const pct =
                analytics.total > 0 ? Math.round((item.count / analytics.total) * 100) : 0;
              return (
                <button
                  key={item.department}
                  type="button"
                  onClick={() => onFilterTerm?.(item.department)}
                  className={`group block w-full text-left ${onFilterTerm ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-navy-900 group-hover:text-crimson-600">
                      {item.department}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-bold text-navy-950 tabular-nums">
                      {item.count} <span className="font-normal text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-navy-50">
                    <div
                      style={{ width: `${Math.max(pct, 4)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-navy-900 to-navy-600 transition-all duration-300"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className={`${CARD_CLASS} p-5`}>
        <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('แยกผลงานตามประเภทงาน', 'Projects by Category')}
            </h2>
          </div>
          <span className="rounded-full bg-crimson-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-crimson-700 tabular-nums">
            {analytics.byCategory.filter((c) => c.count > 0).length}
          </span>
        </div>

        {analytics.byCategory.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            {t('ยังไม่มีข้อมูลประเภทผลงาน', 'No category data available.')}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {analytics.byCategory.map((item, idx) => {
              const pct =
                analytics.total > 0 ? Math.round((item.count / analytics.total) * 100) : 0;
              const barColors = [
                'bg-navy-900',
                'bg-crimson-600',
                'bg-emerald-600',
                'bg-amber-500',
                'bg-navy-600',
              ];
              const barColor = barColors[idx % barColors.length];
              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => onFilterTerm?.(item.category)}
                  className={`flex flex-col justify-between rounded-xl border border-navy-200/75 bg-navy-50/35 p-3.5 text-left transition-all hover:border-navy-400 hover:bg-white ${onFilterTerm ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-navy-950">
                      {item.category}
                    </span>
                    <span className="font-mono text-base font-bold text-navy-950 tabular-nums">
                      {item.count}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
                      <div
                        style={{ width: `${item.count > 0 ? Math.max(pct, 6) : 0}%` }}
                        className={`h-full rounded-full ${barColor}`}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function YearlyComparisonChart({
  projects,
  fiscalYearFilter,
  onSelectFiscalYear,
}: {
  projects: QualityProject[];
  fiscalYearFilter: FiscalYearFilter;
  onSelectFiscalYear: (fy: FiscalYearFilter) => void;
}) {
  const { t } = useLanguage();

  const yearlyComparison = useMemo(() => {
    const years: Array<'2567' | '2568' | '2569'> = ['2567', '2568', '2569'];
    const rows = years.map((year) => {
      const items = projects.filter((p) => matchesFiscalYear(p, year));
      const closed = items.filter((p) => p.status === 'Closed').length;
      return { year, total: items.length, closed };
    });
    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    return { rows, maxTotal };
  }, [projects]);

  return (
    <section className={`${CARD_CLASS} p-5`} aria-label="Yearly Comparison Chart">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-navy-800" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-navy-950">
              {t(
                'เปรียบเทียบจำนวนโครงการที่ส่งในแต่ละปีงบประมาณ',
                'Yearly Project Submissions Comparison',
              )}
            </h2>
            <p className="text-[11px] text-slate-500">
              {t(
                'เปรียบเทียบยอดส่งทั้งหมดและโครงการที่ปิดแล้วรายปี (คลิกแท่งกราฟเพื่อเลือกดูปีนั้น)',
                'Compare total submitted vs. closed projects by fiscal year (click a bar to filter)',
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-navy-900">
            <span className="h-2.5 w-2.5 rounded-xs bg-navy-900" />
            {t('ส่งทั้งหมด', 'Total Submitted')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            {t('ปิดโครงการแล้ว', 'Closed')}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4 sm:gap-8">
        {yearlyComparison.rows.map((row) => {
          const totalHeightPct =
            row.total > 0
              ? Math.max(12, Math.round((row.total / yearlyComparison.maxTotal) * 100))
              : 4;
          const closedHeightPct =
            row.closed > 0
              ? Math.max(10, Math.round((row.closed / yearlyComparison.maxTotal) * 100))
              : 4;
          const isSelected = fiscalYearFilter === row.year;
          return (
            <button
              key={row.year}
              type="button"
              onClick={() => onSelectFiscalYear(isSelected ? 'all' : row.year)}
              className={`group flex cursor-pointer flex-col items-center rounded-2xl border p-4 transition-all ${
                isSelected
                  ? 'border-navy-800 bg-navy-50/75 ring-2 ring-navy-900/10'
                  : 'border-navy-200/70 bg-navy-50/25 hover:border-navy-400 hover:bg-white'
              }`}
            >
              <div className="flex h-36 w-full items-end justify-center gap-3 sm:gap-4">
                <div className="flex h-full flex-col items-center justify-end gap-1">
                  <span className="font-mono text-xs font-bold text-navy-950 tabular-nums">
                    {row.total}
                  </span>
                  <div
                    style={{ height: `${totalHeightPct}%` }}
                    className={`w-7 sm:w-9 rounded-t-lg transition-all duration-300 ${
                      row.total > 0 ? 'bg-navy-900 group-hover:bg-navy-800' : 'bg-navy-100'
                    }`}
                  />
                </div>

                <div className="flex h-full flex-col items-center justify-end gap-1">
                  <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                    {row.closed}
                  </span>
                  <div
                    style={{ height: `${closedHeightPct}%` }}
                    className={`w-7 sm:w-9 rounded-t-lg transition-all duration-300 ${
                      row.closed > 0 ? 'bg-emerald-600 group-hover:bg-emerald-500' : 'bg-emerald-100'
                    }`}
                  />
                </div>
              </div>

              <div className="mt-3 w-full border-t border-navy-100 pt-2.5 text-center">
                <p className="text-xs font-bold text-navy-950">
                  {t(`ปีงบประมาณ ${row.year}`, `FY ${row.year}`)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {t(`ส่ง ${row.total} โครงการ`, `${row.total} submitted`)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ProjectManagementTable({
  projects,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  stepFilter,
  onStepFilterChange,
  getDetailPath,
  getPrimaryAction,
  title,
  closedOnly = false,
}: {
  projects: QualityProject[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  stepFilter: 'all' | PdcaStep;
  onStepFilterChange: (step: 'all' | PdcaStep) => void;
  getDetailPath: (project: QualityProject) => string;
  getPrimaryAction?: (
    project: QualityProject,
  ) => { label: string; onClick: () => void } | null;
  title?: string;
  closedOnly?: boolean;
}) {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...projects]
      .filter((p) => {
        if (closedOnly && p.status !== 'Closed') return false;
        if (!closedOnly && stepFilter !== 'all' && p.currentStep !== stepFilter) return false;
        if (!closedOnly && statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.projectCode.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          (p.projectLeader ?? p.ownerName).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [projects, searchQuery, statusFilter, stepFilter, closedOnly]);

  const availableStatuses = useMemo(() => {
    const set = new Set<WorkflowStatus>(projects.map((p) => p.status));
    return WORKFLOW_STATUS_LIST.filter((m) => set.has(m.status));
  }, [projects]);

  const hasFilter = closedOnly
    ? searchQuery.trim() !== ''
    : searchQuery.trim() !== '' || statusFilter !== 'all' || stepFilter !== 'all';

  return (
    <section
      id="dashboard-project-table"
      className={`overflow-hidden ${CARD_CLASS}`}
    >
      <div className="flex flex-col gap-3 border-b border-navy-100 bg-navy-50/35 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-crimson-600" aria-hidden="true" />
          <h2 className="text-sm font-bold text-navy-950">
            {title ?? t('รายการโครงการที่ติดตาม', 'Project Management')}
          </h2>
          <span className="rounded-full bg-navy-100/70 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800 tabular-nums">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[210px] flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('ค้นหารหัส, ชื่อโครงการ, หน่วยงาน...', 'Search code, title, dept...')}
              className={`${INPUT_CLASS} py-1.5 pl-8 text-xs`}
            />
          </div>

          {!closedOnly && (
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <select
                value={stepFilter === 'all' ? 'all' : String(stepFilter)}
                onChange={(e) =>
                  onStepFilterChange(
                    e.target.value === 'all' ? 'all' : (Number(e.target.value) as PdcaStep),
                  )
                }
                aria-label={t('กรองตามขั้นตอน PDCA', 'Filter by PDCA stage')}
                className={`${SELECT_CLASS} py-1.5 text-xs`}
              >
                <option value="all">{t('ทุกขั้นตอน PDCA', 'All PDCA')}</option>
                <option value="1">PLAN</option>
                <option value="2">DO</option>
                <option value="3">STUDY</option>
                <option value="4">CLOSED</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                aria-label={t('กรองตามสถานะ', 'Filter by status')}
                className={`${SELECT_CLASS} max-w-[190px] py-1.5 text-xs`}
              >
                <option value="all">{t('ทุกสถานะ', 'All Statuses')}</option>
                {availableStatuses.map((s) => (
                  <option key={s.status} value={s.status}>
                    {lang === 'en' ? s.status : s.thaiLabel}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onStatusFilterChange('all');
                onStepFilterChange('all');
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ล้างตัวกรอง', 'Clear')}</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-semibold text-navy-950">
            {t('ไม่พบโครงการที่ตรงกับเงื่อนไข', 'No matching projects found')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t('ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองสถานะ', 'Try adjusting your search or filter criteria.')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[1040px] w-full text-left text-sm">
            <thead className="border-b border-navy-200/80 bg-navy-50/75 text-xs font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">{t('รหัสโครงการ', 'Code')}</th>
                <th className="min-w-[280px] px-4 py-3 whitespace-nowrap">{t('ชื่อโครงการ', 'Project Title')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('ประเภทผลงาน', 'Category')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('หน่วยงาน', 'Department')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('ผู้รับผิดชอบ', 'Responsible')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('ขั้นตอนปัจจุบัน', 'Current Stage')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('อัปเดตล่าสุด', 'Last Updated')}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  {t('จัดการ', 'Action')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {filtered.map((project) => {
                const action = getPrimaryAction?.(project);
                return (
                  <tr key={project.id} className="transition-colors hover:bg-navy-50/45">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                        {project.projectCode}
                      </span>
                    </td>
                    <td className="min-w-[280px] max-w-[360px] px-4 py-3.5 align-top">
                      <p className="font-semibold leading-snug text-navy-950">{project.title}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {project.category}
                      </span>
                    </td>
                    <td className="min-w-[140px] px-4 py-3.5 text-xs text-slate-600">
                      {project.department}
                    </td>
                    <td className="min-w-[140px] px-4 py-3.5 text-xs font-medium text-navy-900 whitespace-nowrap">
                      {project.projectLeader || project.ownerName}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StepTextLabel step={project.currentStep} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatThaiDateTime(project.updatedAt, lang)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {action && (
                          <button
                            type="button"
                            onClick={action.onClick}
                            className={BTN.actionBlueSm}
                          >
                            <span>{action.label}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(getDetailPath(project))}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('ดูรายละเอียด', 'Details')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
