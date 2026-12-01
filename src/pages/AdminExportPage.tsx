import { Download, FileSpreadsheet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { exportProjectsToCsv, exportProjectsToExcel } from '../services/exportService';
import {
  HOSPITAL_DEPARTMENTS,
  PROJECT_CATEGORIES,
  WORKFLOW_STATUS_LIST,
  formatThaiDate,
} from '../utils/workflowEngine';

export function AdminExportPage() {
  const { projects } = useQuality();
  const { lang, t } = useLanguage();
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exportMsg, setExportMsg] = useState('');

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (departmentFilter !== 'all' && p.department !== departmentFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [projects, categoryFilter, departmentFilter, statusFilter]);

  const handleExportExcel = () => {
    exportProjectsToExcel(filtered);
    setExportMsg(
      t(
        `ส่งออกไฟล์ Excel (.xlsx) จำนวน ${filtered.length} โครงการเรียบร้อยแล้ว`,
        `Exported ${filtered.length} projects to Excel (.xlsx).`,
      ),
    );
  };

  const handleExportCsv = () => {
    exportProjectsToCsv(filtered);
    setExportMsg(
      t(
        `ส่งออกไฟล์ CSV (UTF-8) จำนวน ${filtered.length} โครงการเรียบร้อยแล้ว`,
        `Exported ${filtered.length} projects to CSV (UTF-8).`,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('ส่งออกข้อมูลโครงการ (Export Excel / CSV)', 'Export Project Data (Excel / CSV)')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ส่งออกข้อมูลโครงการทั้งหมด บทคัดย่อ ลิงก์ไฟล์ผลงาน (Step 2 / Step 4) นัดหมายนำเสนอทั้ง 2 กิจกรรม และความเห็นล่าสุด',
              'Export all project details, abstracts, file links (Step 2 / Step 4), both presentation schedules, and latest comments.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className={BTN.secondary}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportExcel}
            className={BTN.primary}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Export Excel (.xlsx) ({filtered.length})</span>
          </button>
        </div>
      </div>

      {exportMsg && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-900">
          {exportMsg}
        </div>
      )}

      {/* Filter Bar */}
      <div className={`grid grid-cols-1 gap-3 ${CARD_CLASS} p-4 sm:grid-cols-3`}>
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
          aria-label={t('กรองตามสถานะ', 'Filter by status')}
          className={`${SELECT_CLASS} py-2`}
        >
          <option value="all">{t('ทุกสถานะ Workflow', 'All Workflow Statuses')}</option>
          {WORKFLOW_STATUS_LIST.map((st) => (
            <option key={st.status} value={st.status}>
              {lang === 'en' ? st.status : st.thaiLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Preview Table */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="border-b border-navy-800 bg-navy-950 px-5 py-3 text-xs font-semibold text-white">
          {t(
            `ตัวอย่างข้อมูลที่จะส่งออก (${filtered.length} โครงการ — ไม่มีคอลัมน์คะแนนตามข้อกำหนดระบบ)`,
            `Export Preview (${filtered.length} projects — score columns excluded per system policy)`,
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-200/70 bg-navy-50/70 text-xs font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">
                  {t('รหัสโครงการ', 'Project Code')}
                </th>
                <th className="px-4 py-3">
                  {t('ชื่อผลงาน / หน่วยงาน', 'Project Title / Department')}
                </th>
                <th className="px-4 py-3 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3 whitespace-nowrap">
                  {t('ไฟล์ Step 2 / Step 4', 'Files (Step 2 / Step 4)')}
                </th>
                <th className="px-4 py-3 whitespace-nowrap">
                  {t('นัดแผน (Step 1)', 'Plan Appt. (Step 1)')}
                </th>
                <th className="px-4 py-3 whitespace-nowrap">
                  {t('นัดสุดท้าย (Step 4)', 'Final Appt. (Step 4)')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {t(
                      'ไม่มีรายการที่ตรงกับเงื่อนไขที่เลือก',
                      'No projects match the selected criteria.',
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-navy-50/60">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-navy-950 tabular-nums whitespace-nowrap">
                      {p.projectCode}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-bold text-navy-950 line-clamp-1">{p.title}</p>
                      <p className="text-xs text-slate-600">
                        {p.category} · {p.department}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p>Step 2: {p.fullSubmissionFile?.fileName || '-'}</p>
                      <p>Step 4: {p.finalSubmissionFile?.fileName || '-'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {p.planAppointment
                        ? `${formatThaiDate(p.planAppointment.date, lang)} (${p.planAppointment.timeSlot})`
                        : '-'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {p.finalAppointment
                        ? `${formatThaiDate(p.finalAppointment.date, lang)} (${p.finalAppointment.timeSlot})`
                        : '-'}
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
