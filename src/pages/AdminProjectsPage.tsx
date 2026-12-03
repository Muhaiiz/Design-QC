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
  const [feedback, setFeedback] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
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
  }, [projects, searchQuery, categoryFilter, departmentFilter, statusFilter]);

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
            `จัดการผลงานคุณภาพทั้งหมด (${projects.length} โครงการ)`,
            `All Quality Projects (${projects.length})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ดูผลงานทุกประเภทและทุกหน่วยงาน กรองตาม 14 สถานะ Workflow และตรวจสอบรายละเอียดเชิงลึก',
            'View projects across all categories and departments, filter by all 14 workflow statuses, and inspect full details.',
          )}
        </p>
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

      {/* Table */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-200/80 bg-navy-950 text-xs font-semibold text-white">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">
                  {t('รหัสโครงการ', 'Project Code')}
                </th>
                <th className="px-4 py-3.5">
                  {t('ชื่อผลงานและผู้รับผิดชอบ', 'Title & Owner')}
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap">
                  {t('ขั้นตอน PDCA', 'PDCA Step')}
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">
                  {t('อัปเดตล่าสุด', 'Last Updated')}
                </th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  {t('การจัดการ', 'Actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {t(
                      'ไม่พบโครงการที่ตรงกับตัวกรองที่เลือก',
                      'No projects match the selected filters.',
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((project) => (
                  <tr key={project.id} className="transition-colors hover:bg-navy-50/60">
                    <td className="px-4 py-4 font-mono text-xs font-bold text-navy-950 tabular-nums whitespace-nowrap">
                      {project.projectCode}
                    </td>
                    <td className="px-4 py-4 max-w-xs">
                      <p className="font-bold text-navy-950 line-clamp-2">{project.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {project.category} · {project.department} · {project.ownerName}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StepTextLabel step={project.currentStep} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatThaiDateTime(project.updatedAt, lang)}
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PageBackBottom />
    </div>
  );
}
