import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Eye,
  Filter,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import type { PdcaStep, QualityProject, UserRole, WorkflowStatus } from '../../types/quality';
import { formatThaiDateTime, WORKFLOW_STATUS_LIST } from '../../utils/workflowEngine';
import { StatusBadge, StepTextLabel } from '../ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';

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

export function DashboardOverviewCards({
  cards,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
}: {
  cards: DashboardKpiCard[];
  columnsClass?: string;
}) {
  return (
    <section aria-label="Dashboard Overview" className={`grid gap-3 ${columnsClass}`}>
      {cards.map((card) => {
        const Icon = card.icon;
        const interactive = Boolean(card.onClick);
        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            disabled={!interactive}
            className={`group flex min-h-[88px] flex-col justify-between rounded-xl border border-navy-200/80 bg-white px-4 py-3 text-left shadow-[0_1px_2px_rgba(9,24,48,0.03)] transition-all duration-150 ${
              interactive
                ? 'cursor-pointer hover:-translate-y-0.5 hover:border-navy-400 hover:shadow-[0_10px_24px_-12px_rgba(9,24,48,0.18)]'
                : 'cursor-default'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <p className="text-xs font-semibold leading-snug text-slate-500">{card.label}</p>
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 ${card.iconBoxClass}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p
                className={`font-mono text-2xl font-bold leading-none tabular-nums ${card.valueClass}`}
              >
                {card.value}
              </p>
              {card.sublabel && (
                <span className="truncate text-[11px] font-medium text-slate-400">
                  {card.sublabel}
                </span>
              )}
            </div>
          </button>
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
