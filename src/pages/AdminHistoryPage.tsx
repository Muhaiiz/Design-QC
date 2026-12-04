import { Eye, FileSpreadsheet, History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  HOSPITAL_DEPARTMENTS,
  PROJECT_CATEGORIES,
  formatThaiDateTime,
} from '../utils/workflowEngine';

export function AdminHistoryPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects } = useQuality();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState<'closed' | 'all'>('all');

  const closedCount = useMemo(
    () => projects.filter((p) => p.status === 'Closed').length,
    [projects],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...projects]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((p) => {
        if (scopeFilter === 'closed' && p.status !== 'Closed') return false;
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (departmentFilter !== 'all' && p.department !== departmentFilter) return false;
        if (!q) return true;
        return (
          p.projectCode.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
        );
      });
  }, [projects, searchQuery, categoryFilter, departmentFilter, scopeFilter]);

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin) · ประวัติผลงานทั้งหมด', 'Admin · All Project History')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t(
              `ประวัติผลงานทั้งหมด (${filtered.length} โครงการ)`,
              `All Project History (${filtered.length})`,
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ดูประวัติผลงานทั้งหมด ทุก Cycle และบันทึกการเปลี่ยนสถานะตั้งแต่เริ่มต้นจนปิดโครงการ',
              'View all project histories, every PDCA cycle, and status transitions.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/export')}
          className={BTN.secondary}
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Export Excel / CSV</span>
        </button>
      </div>

      {/* Scope Toggle: Closed vs All */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'closed' as const,
              label: t(`ปิดโครงการแล้ว (${closedCount})`, `Closed (${closedCount})`),
            },
            {
              id: 'all' as const,
              label: t(`ประวัติทั้งหมด (${projects.length})`, `All (${projects.length})`),
            },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setScopeFilter(tab.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${scopeFilter === tab.id
              ? 'bg-navy-900 text-white shadow-xs'
              : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className={`${CARD_CLASS} grid grid-cols-1 gap-3 p-4 sm:grid-cols-4`}>
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(
              'ค้นหารหัสโครงการ ชื่อโครงการ หรือผู้รับผิดชอบ...',
              'Search code, title, or owner...',
            )}
            className={`${INPUT_CLASS} pl-10`}
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={`h-[42px] w-full ${SELECT_CLASS}`}
        >
          <option value="all">{t('ทุกประเภทผลงาน', 'All Categories')}</option>
          {PROJECT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className={`h-[42px] w-full ${SELECT_CLASS}`}
        >
          <option value="all">{t('ทุกหน่วยงาน', 'All Departments')}</option>
          {HOSPITAL_DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-navy-100 text-left text-sm">
            <thead className="bg-navy-950 text-xs font-semibold text-white">
              <tr>
                <th className="px-3 py-3 whitespace-nowrap">{t('รหัสโครงการ', 'Code')}</th>
                <th className="px-3 py-3">{t('ชื่อผลงาน & ผู้รับผิดชอบ', 'Title & Owner')}</th>
                <th className="px-3 py-3">{t('กิจกรรมล่าสุด', 'Latest Activity')}</th>
                <th className="px-3 py-3">{t('สถานะปัจจุบัน', 'Status')}</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">{t('ประวัติ', 'Events')}</th>
                <th className="px-3 py-3 whitespace-nowrap">{t('อัปเดตล่าสุด', 'Updated')}</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">{t('จัดการ', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    {t('ไม่พบประวัติโครงการในเงื่อนไขที่เลือก', 'No projects match the selected filters.')}
                  </td>
                </tr>
              ) : (
                filtered.map((project) => {
                  const latestEvent = project.history[project.history.length - 1];
                  return (
                    <tr key={project.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono text-xs font-bold text-crimson-600 tabular-nums whitespace-nowrap">
                        {project.projectCode}
                      </td>
                      <td className="max-w-[190px] xl:max-w-[230px] px-3 py-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${project.id}`)}
                          className="block w-full cursor-pointer truncate text-left font-semibold text-navy-950 hover:text-crimson-600 hover:underline"
                          title={project.title}
                        >
                          {project.title}
                        </button>
                        <p className="truncate text-xs text-slate-500">
                          {project.ownerName} · {project.department}
                        </p>
                      </td>
                      <td className="max-w-[200px] xl:max-w-[250px] px-3 py-3">
                        {latestEvent ? (
                          <>
                            <p className="truncate text-xs font-medium text-navy-900" title={latestEvent.action}>
                              {latestEvent.action}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {latestEvent.actorName}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={project.status} />
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                          {project.history.length}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatThaiDateTime(project.updatedAt, lang)}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${project.id}`)}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('ดูประวัติ', 'View')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
