import { Eye, History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { PROJECT_CATEGORIES, formatThaiDateTime } from '../utils/workflowEngine';

export function UserHistoryPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const myProjects = useMemo(() => {
    const owned = currentUser
      ? projects.filter((p) => p.ownerUserId === currentUser.id)
      : projects;
    const q = searchQuery.trim().toLowerCase();
    return owned.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [projects, currentUser, searchQuery, categoryFilter]);

  const recentEvents = useMemo(() => {
    const owned = currentUser
      ? projects.filter((p) => p.ownerUserId === currentUser.id)
      : [];
    return owned
      .flatMap((p) =>
        p.history.map((h) => ({
          ...h,
          projectId: p.id,
          projectCode: p.projectCode,
          projectTitle: p.title,
        })),
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);
  }, [projects, currentUser]);

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="text-xs font-semibold text-crimson-600">
          {t('ประวัติการส่งผลงาน', 'Submission History')} · {currentUser?.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('ประวัติโครงการและบันทึกการเปลี่ยนสถานะ', 'Project History & Status Audit Log')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ตรวจสอบรายการผลงานทั้งหมดที่คุณรับผิดชอบ พร้อมลำดับเหตุการณ์ตั้งแต่ส่งบทคัดย่อจนถึงปิดโครงการ',
            'Review all projects you own along with chronological events from abstract submission to closure.',
          )}
        </p>
      </div>

      {/* Filters */}
      <div className={`flex flex-col gap-3 ${CARD_CLASS} p-4 sm:flex-row sm:items-center`}>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('ค้นหารหัสโครงการ หรือชื่อผลงาน...', 'Search project code or title...')}
            className={`${INPUT_CLASS} pl-10 py-2`}
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label={t('กรองตามประเภท', 'Filter by category')}
          className={`${SELECT_CLASS} py-2`}
        >
          <option value="all">{t('ทุกประเภทผลงาน', 'All Categories')}</option>
          {PROJECT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Owned Projects Table */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-900 bg-navy-950 text-xs font-semibold text-white">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('รหัสโครงการ', 'Project Code')}</th>
                <th className="px-4 py-3.5">{t('ชื่อผลงาน', 'Project Title')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('ขั้นตอน PDCA', 'PDCA Step')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('สถานะล่าสุด', 'Latest Status')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('ความเห็นทั้งหมด', 'Comments')}</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">{t('รายละเอียด', 'Details')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {myProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {t('ไม่พบประวัติโครงการในเงื่อนไขที่เลือก', 'No project history found matching the selected criteria.')}
                  </td>
                </tr>
              ) : (
                myProjects.map((project) => (
                  <tr key={project.id} className="transition-colors hover:bg-navy-50/60">
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                      {project.projectCode}
                    </td>
                    <td className="px-4 py-4 max-w-xs">
                      <p className="font-semibold text-navy-950 line-clamp-2">{project.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {project.category} · {project.department}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StepTextLabel step={project.currentStep} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {project.comments.length} {t('รายการ', 'comments')}
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/user/projects/${project.id}`)}
                        className={BTN.secondarySm}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('ดูประวัติและไฟล์', 'View History & Files')}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chronological Timeline */}
      <div className={`${CARD_CLASS} p-6`}>
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-crimson-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-navy-950">
            {t('ลำดับเหตุการณ์ล่าสุดของฉัน', 'My Recent Activity Timeline')}
          </h2>
        </div>
        {recentEvents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t('ยังไม่มีประวัติการดำเนินการ', 'No activity history yet.')}</p>
        ) : (
          <ol className="mt-4 divide-y divide-navy-100">
            {recentEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy-950">
                    <span className="font-mono text-xs font-semibold text-navy-800">
                      {ev.projectCode}
                    </span>{' '}
                    — {ev.action}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {ev.projectTitle} · {t('โดย', 'by')} {ev.actorName} ({ev.actorRole.toUpperCase()})
                    {ev.note ? ` · ${ev.note}` : ''}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                  {formatThaiDateTime(ev.createdAt, lang)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <PageBackBottom />
    </div>
  );
}
