import { CheckCircle2, Eye, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  HOSPITAL_DEPARTMENTS,
  PROJECT_CATEGORIES,
  WORKFLOW_STATUS_LIST,
  canAdminCloseProject,
  formatThaiDateTime,
} from '../utils/workflowEngine';

export function AdminProjectsPage() {
  const navigate = useNavigate();
  const { projects, adminCloseProject } = useQuality();
  const { lang, t } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState<'active' | 'closed' | 'all'>('active');
  const [feedback, setFeedback] = useState('');

  const activeCount = useMemo(
    () => projects.filter((p) => p.status !== 'Closed').length,
    [projects],
  );
  const closedCount = useMemo(
    () => projects.filter((p) => p.status === 'Closed').length,
    [projects],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (scopeFilter === 'active' && statusFilter === 'all' && p.status === 'Closed') {
        return false;
      }
      if (scopeFilter === 'closed' && statusFilter === 'all' && p.status !== 'Closed') {
        return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (departmentFilter !== 'all' && p.department !== departmentFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, categoryFilter, departmentFilter, statusFilter, scopeFilter]);

  const handleQuickClose = (projectId: string, projectCode: string) => {
    const res = adminCloseProject(
      projectId,
      t(
        'ตรวจสอบความครบถ้วนเรียบร้อยแล้ว ปิดโครงการสมบูรณ์และคำนวณผลเกณฑ์ 2 ใน 3',
        'Verified completeness; project closed with 2/3 evaluation summary.',
      ),
    );
    if (res.ok) {
      setFeedback(
        t(
          `ปิดโครงการ ${projectCode} เป็นสถานะ Closed เรียบร้อยแล้ว`,
          `Project ${projectCode} has been marked as Closed.`,
        ),
      );
    } else {
      setFeedback(res.error || t('ไม่สามารถปิดโครงการได้', 'Unable to close project'));
    }
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="text-xs font-bold text-crimson-600">
          {t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `จัดการโครงการ (${filtered.length} โครงการ)`,
            `Manage Projects (${filtered.length})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ติดตามและจัดการโครงการที่กำลังดำเนินการ พร้อมปุ่มตรวจสอบและปิดโครงการ (ดูผลงานที่ปิดแล้วได้ที่หน้าประวัติผลงานทั้งหมด)',
            'Track and manage active quality projects with quick close and inspection actions.',
          )}
        </p>
      </div>

      {/* Scope Toggle: Active vs Closed vs All */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'active' as const,
              label: t(`กำลังดำเนินการ (${activeCount})`, `Active (${activeCount})`),
            },
            {
              id: 'closed' as const,
              label: t(`ปิดโครงการแล้ว (${closedCount})`, `Closed (${closedCount})`),
            },
            {
              id: 'all' as const,
              label: t(`ทั้งหมด (${projects.length})`, `All (${projects.length})`),
            },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setScopeFilter(tab.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === tab.id
                ? 'bg-navy-900 text-white shadow-xs'
                : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-900">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
          >
            {t('ปิดแจ้งเตือน', 'Dismiss')}
          </button>
        </div>
      )}

      {/* Multi-Facet Filters */}
      <div className={`grid grid-cols-1 gap-3 ${CARD_CLASS} p-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('ค้นหารหัส ชื่อผลงาน ผู้ส่ง...', 'Search code, title, owner...')}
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

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          aria-label={t('กรองตามหน่วยงาน', 'Filter by department')}
          className={`${SELECT_CLASS} py-2`}
        >
          <option value="all">{t('ทุกหน่วยงาน', 'All Departments')}</option>
          {HOSPITAL_DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label={t('กรองตามสถานะ Workflow', 'Filter by workflow status')}
          className={`${SELECT_CLASS} py-2`}
        >
          <option value="all">{t('ทุกสถานะ (14 สถานะ)', 'All Statuses (14)')}</option>
          {WORKFLOW_STATUS_LIST.map((st) => (
            <option key={st.status} value={st.status}>
              {lang === 'en' ? st.status : st.thaiLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Project Cards List (clean, zero horizontal overflow) */}
      {filtered.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
          {t(
            'ไม่พบโครงการที่ตรงกับตัวกรองที่เลือก',
            'No projects match the selected filters.',
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((project) => (
            <article
              key={project.id}
              className={`${CARD_CLASS} p-5 transition-colors hover:border-navy-300`}
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                      {project.projectCode}
                    </span>
                    <StepTextLabel step={project.currentStep} />
                    <StatusBadge status={project.status} />
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${project.id}`)}
                    className="block cursor-pointer text-left text-base font-bold text-navy-950 hover:text-crimson-600 hover:underline"
                  >
                    {project.title}
                  </button>

                  <p className="text-xs text-slate-500">
                    {project.category} · {project.department} · {project.ownerName} ·{' '}
                    <span className="tabular-nums">
                      {t('อัปเดตล่าสุด', 'Updated')} {formatThaiDateTime(project.updatedAt, lang)}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  {canAdminCloseProject(project) && (
                    <button
                      type="button"
                      onClick={() => handleQuickClose(project.id, project.projectCode)}
                      className={BTN.emeraldSm}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ปิดโครงการ', 'Close Project')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${project.id}`)}
                    className={BTN.secondarySm}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ตรวจสอบ', 'Inspect')}</span>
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
