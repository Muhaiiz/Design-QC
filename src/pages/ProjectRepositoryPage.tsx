import {
  ArrowLeft,
  Award,
  BookMarked,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { MedalBadge, StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { exportProjectsToCsv, exportProjectsToExcel } from '../services/exportService';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../types/quality';
import {
  PROJECT_CATEGORIES,
  computeDepartmentMedals,
  formatFileSize,
  formatThaiDateTime,
  getFinalDeliverableFiles,
  getProjectDepartmentMedal,
} from '../utils/workflowEngine';

export function ProjectRepositoryPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects } = useQuality();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);

  const closedProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'Closed')
        .sort((a, b) => (b.closedAt ?? b.updatedAt).localeCompare(a.closedAt ?? a.updatedAt)),
    [projects],
  );

  const departmentMedals = useMemo(
    () => computeDepartmentMedals(projects).filter((d) => d.closedCount > 0),
    [projects],
  );

  const departments = useMemo(
    () => Array.from(new Set(closedProjects.map((p) => p.department))).sort(),
    [closedProjects],
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return closedProjects.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (departmentFilter !== 'all' && p.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q)
      );
    });
  }, [closedProjects, searchQuery, categoryFilter, departmentFilter]);

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin/dashboard'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard'
    : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      {/* Top Navbar */}
      <PublicNavbar active="repository" />

      <main className="flex-1 py-10 sm:py-12">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate(currentUser ? dashboardPath : '/')}
              className={BTN.secondary}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {currentUser
                  ? t('ย้อนกลับไปแดชบอร์ด', 'Back to Dashboard')
                  : t('ย้อนกลับหน้าหลัก', 'Back to Home')}
              </span>
            </button>

            {filteredProjects.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportProjectsToExcel(filteredProjects, 'quality-repository-closed')
                  }
                  className={BTN.secondary}
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{t('Export Excel (.xlsx)', 'Export Excel (.xlsx)')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportProjectsToCsv(filteredProjects, 'quality-repository-closed')
                  }
                  className={BTN.secondary}
                >
                  <Download className="h-4 w-4 text-navy-800" aria-hidden="true" />
                  <span>{t('Export CSV', 'Export CSV')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Hero Heading */}
          <div className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-[#143366] p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-navy-100">
                <BookMarked className="h-3.5 w-3.5 text-crimson-300" aria-hidden="true" />
                {t('คลังผลงานพัฒนาคุณภาพที่ปิดโครงการแล้ว (Closed)', 'Closed Quality Improvement Repository')}
              </span>
              <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/30 tabular-nums">
                {t(`${closedProjects.length} ผลงานสมบูรณ์`, `${closedProjects.length} Closed Project(s)`)}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {t('คลังผลงานคุณภาพและเหรียญระดับขั้นหน่วยงาน', 'Quality Project Repository & Department Medals')}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-100/85">
              {t(
                'รวบรวมผลงานพัฒนาคุณภาพที่ผ่านครบทั้ง 4 ขั้นตอน PDCA และปิดโครงการแล้ว พร้อมอัปเดตเหรียญระดับขั้นของหน่วยงานอัตโนมัติ (1 = Bronze · 2 = Silver · 3 = Gold · 4+ = Platinum)',
                'Showcase of completed PDCA quality improvement projects with automatic Department Medal Tiers (1 = Bronze, 2 = Silver, 3 = Gold, 4+ = Platinum).',
              )}
            </p>
          </div>

          {/* Automated Department Medal Tier Board */}
          <section className={`${CARD_CLASS} p-5 sm:p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-950">
                  {t('เหรียญระดับขั้นของหน่วยงาน (อัปเดตอัตโนมัติเมื่อปิดโครงการ)', 'Department Medal Tiers (Auto-Updated on Closure)')}
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {t('1 = Bronze · 2 = Silver · 3 = Gold · 4+ = Platinum', '1 = Bronze · 2 = Silver · 3 = Gold · 4+ = Platinum')}
              </span>
            </div>

            {departmentMedals.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                {t('ยังไม่มีหน่วยงานที่ปิดโครงการสมบูรณ์', 'No departments with closed projects yet.')}
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {departmentMedals.map((dept) => (
                  <div
                    key={dept.department}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-navy-200/80 bg-navy-50/35 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-navy-950">{dept.department}</p>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        {t(
                          `ปิดโครงการแล้ว ${dept.closedCount} จากทั้งหมด ${dept.totalCount} โครงการ`,
                          `${dept.closedCount} closed of ${dept.totalCount} total project(s)`,
                        )}
                      </p>
                    </div>
                    <div>
                      <MedalBadge tier={dept.tier} closedCount={dept.closedCount} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Search & Filter */}
          <div className={`grid grid-cols-1 gap-3 ${CARD_CLASS} p-4 md:grid-cols-4`}>
            <div className="relative md:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('ค้นหาด้วยรหัส ชื่อโครงการ หน่วยงาน หรือผู้รับผิดชอบ...', 'Search code, title, department, or lead...')}
                className="w-full rounded-xl border border-navy-200/90 bg-white py-2 pl-9 pr-3 text-sm text-navy-950 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${SELECT_CLASS} py-2`}
              aria-label={t('กรองประเภทผลงาน', 'Filter by category')}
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
              className={`${SELECT_CLASS} py-2`}
              aria-label={t('กรองหน่วยงาน', 'Filter by department')}
            >
              <option value="all">{t('ทุกหน่วยงาน', 'All Departments')}</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Closed Projects Cards */}
          {filteredProjects.length === 0 ? (
            <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
              {t('ไม่พบผลงานที่ปิดโครงการแล้วตามเงื่อนไขที่เลือก', 'No closed projects match your filters.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredProjects.map((project) => {
                const medal = getProjectDepartmentMedal(project, projects);
                const finalFiles = getFinalDeliverableFiles(project);
                const showcaseFile =
                  finalFiles[0] ?? project.fullSubmissionFile ?? project.abstractFile;

                return (
                  <article
                    key={project.id}
                    className={`${CARD_CLASS} flex flex-col justify-between gap-4 p-5 sm:p-6`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                            {project.projectCode}
                          </span>
                          <span className="rounded-md bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-800 ring-1 ring-navy-200/70">
                            {project.category}
                          </span>
                          <MedalBadge tier={medal.tier} />
                        </div>
                        <StatusBadge status={project.status} />
                      </div>

                      <div>
                        <h3 className="text-base font-bold leading-snug text-navy-950">
                          {project.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 tabular-nums">
                          {project.department} · {project.ownerName} ·{' '}
                          {t('ปิดโครงการ', 'Closed')}{' '}
                          {formatThaiDateTime(project.closedAt ?? project.updatedAt, lang)}
                        </p>
                      </div>

                      {(project.finalAbstractText || project.aiSummary || project.abstractText) && (
                        <div className="rounded-xl border border-navy-100 bg-navy-50/40 p-3.5 text-xs leading-relaxed text-slate-700">
                          <p className="mb-1 flex items-center gap-1 font-bold text-navy-900">
                            <Sparkles className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                            <span>{t('สรุปผลลัพธ์โครงการ', 'Project Summary')}</span>
                          </p>
                          <p className="line-clamp-4 whitespace-pre-line">
                            {project.finalAbstractText || project.aiSummary || project.abstractText}
                          </p>
                        </div>
                      )}
                    </div>

                    {showcaseFile && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 pt-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-navy-950">
                            {showcaseFile.fileName}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {showcaseFile.versionLabel ?? 'Final'} · {showcaseFile.fileType} ·{' '}
                            {formatFileSize(showcaseFile.fileSizeBytes)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewTarget({ project, file: showcaseFile })}
                            className={BTN.secondarySm}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void downloadProjectDocument(
                                project,
                                showcaseFile,
                                showcaseFile.fileType === 'PDF',
                              )
                            }
                            className={BTN.darkSm}
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('ดาวน์โหลด', 'Download')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {previewTarget && (
        <PdfPreviewModal
          project={previewTarget.project}
          file={previewTarget.file}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
