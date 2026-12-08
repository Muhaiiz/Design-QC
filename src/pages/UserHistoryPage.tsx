import { History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  PROJECT_CATEGORIES,
  formatThaiDateTime,
  isUserInProjectTeam,
} from '../utils/workflowEngine';

export function UserHistoryPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusScope, setStatusScope] = useState<'all' | 'active' | 'closed'>('active');

  const ownedProjects = useMemo(
    () =>
      (currentUser ? projects.filter((p) => isUserInProjectTeam(p, currentUser)) : projects).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [projects, currentUser],
  );

  const activeProjects = useMemo(
    () => ownedProjects.filter((p) => p.status !== 'Closed'),
    [ownedProjects],
  );
  const closedProjects = useMemo(
    () => ownedProjects.filter((p) => p.status === 'Closed'),
    [ownedProjects],
  );

  const myProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ownedProjects.filter((p) => {
      if (statusScope === 'active' && p.status === 'Closed') return false;
      if (statusScope === 'closed' && p.status !== 'Closed') return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [ownedProjects, statusScope, searchQuery, categoryFilter]);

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
            'เลือกโครงการเพื่อเปิดดูไทม์ไลน์เหตุการณ์และบันทึกการเปลี่ยนสถานะตั้งแต่เริ่มต้นจนปิดโครงการ',
            'Select a project to view its full chronological timeline and status audit log.',
          )}
        </p>
      </div>

      {/* Filters */}
      <div className={`${CARD_CLASS} space-y-3 p-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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

        <div className="flex flex-wrap items-center gap-1.5 border-t border-navy-100 pt-3">
          {(
            [
              {
                id: 'active',
                label: t('กำลังดำเนินการ', 'In Progress'),
                count: activeProjects.length,
              },
              {
                id: 'closed',
                label: t('ปิดโครงการแล้ว', 'Completed / Closed'),
                count: closedProjects.length,
              },
              { id: 'all', label: t('ทั้งหมด', 'All'), count: ownedProjects.length },
            ] as const
          ).map((tab) => {
            const active = statusScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusScope(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-2xs'
                    : 'bg-navy-50/70 text-navy-800 hover:bg-navy-100'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Project History List (Click to view timeline on dedicated page) */}
      {myProjects.length === 0 ? (
        <div className={`${CARD_CLASS} px-6 py-12 text-center text-sm text-slate-500`}>
          {t('ไม่พบประวัติโครงการในเงื่อนไขที่เลือก', 'No project history found matching the selected criteria.')}
        </div>
      ) : (
        <div className="space-y-3">
          {myProjects.map((project) => (
            <article
              key={project.id}
              className={`${CARD_CLASS} p-5 transition-colors hover:border-navy-300`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                      {project.projectCode}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/user/history/${project.id}`)}
                    className="block cursor-pointer text-left text-base font-bold text-navy-950 hover:text-blue-600 hover:underline"
                  >
                    {project.title}
                  </button>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {project.category} · {project.department} · {t('อัปเดตล่าสุด', 'Updated')}{' '}
                    {formatThaiDateTime(project.updatedAt, lang)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => navigate(`/user/history/${project.id}`)}
                    className={BTN.primarySm}
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ดูประวัติ', 'View History')}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
