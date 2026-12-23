import {
  Calendar,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { exportProjectsToCsv, exportProjectsToExcel } from '../../services/exportService';
import { downloadProjectDocument } from '../../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../../types/quality';
import {
  computeEvaluationSummary,
  formatFileSize,
  formatProgramLevelLabel,
  formatThaiDateTime,
  getFinalDeliverableFiles,
  loadProjectCategories,
} from '../../utils/workflowEngine';
import { StatusBadge } from '../ui/StatusBadge';
import { BTN, SELECT_CLASS } from '../ui/uiTokens';

function extractYearBe(project: QualityProject): string {
  const match = project.projectCode.match(/-(25\d{2})-/);
  if (match) return match[1];
  const d = new Date(project.closedAt ?? project.updatedAt ?? project.createdAt);
  const y = d.getFullYear();
  return Number.isNaN(y) ? '2569' : String(y > 2400 ? y : y + 543);
}

interface LandingRepositorySectionProps {
  onPreviewFile: (target: { project: QualityProject; file: UploadedFileMeta }) => void;
}

export function LandingRepositorySection({ onPreviewFile }: LandingRepositorySectionProps) {
  const { lang, t } = useLanguage();
  const { projects } = useQuality();
  const [showAll, setShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [selectedProject, setSelectedProject] = useState<QualityProject | null>(null);

  const projectCategories = useMemo(() => loadProjectCategories(), []);

  const closedProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'Closed')
        .sort((a, b) => (b.closedAt ?? b.updatedAt).localeCompare(a.closedAt ?? a.updatedAt)),
    [projects],
  );

  // If there are fewer than 4 closed projects, include latest approved/in-progress projects for visual fullness
  const showcaseBaseProjects = useMemo(() => {
    if (closedProjects.length >= 4) return closedProjects;
    const closedIds = new Set(closedProjects.map((p) => p.id));
    const extras = projects
      .filter((p) => !closedIds.has(p.id) && p.status !== 'Draft')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return [...closedProjects, ...extras];
  }, [closedProjects, projects]);

  const departments = useMemo(
    () => Array.from(new Set(showcaseBaseProjects.map((p) => p.department))).sort(),
    [showcaseBaseProjects],
  );

  const availableCategories = useMemo(() => {
    const set = new Set<string>(projectCategories);
    for (const p of showcaseBaseProjects) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [projectCategories, showcaseBaseProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return showcaseBaseProjects.filter((p) => {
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
  }, [showcaseBaseProjects, searchQuery, categoryFilter, departmentFilter]);

  const visibleProjects = showAll ? filteredProjects : filteredProjects.slice(0, 4);

  return (
    <section id="repository" className="scroll-mt-24 py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Section Header (matches reference layout) */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0A1F44] sm:text-[28px]">
              <span
                aria-hidden="true"
                className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
              />
              <span>{t('คลังผลงานคุณภาพ', 'Quality Project Repository')}</span>
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {t(
                'คลังองค์ความรู้และผลงานพัฒนาคุณภาพที่ผ่านการรับรองและอนุญาตให้เผยแพร่',
                'Certified quality improvement projects and innovations approved for hospital-wide knowledge sharing.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showAll && filteredProjects.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    exportProjectsToExcel(filteredProjects, 'quality-repository-closed')
                  }
                  className={BTN.secondarySm}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportProjectsToCsv(filteredProjects, 'quality-repository-closed')
                  }
                  className={BTN.secondarySm}
                >
                  <Download className="h-3.5 w-3.5 text-navy-800" aria-hidden="true" />
                  <span>CSV</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#EEF2F6] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#0A1F44] shadow-2xs transition-colors hover:border-[#0A1F44] hover:bg-white"
            >
              <span>
                {showAll
                  ? t('แสดงแบบย่อ', 'Show Less')
                  : t(`ดูทั้งหมด (${showcaseBaseProjects.length})`, `View All (${showcaseBaseProjects.length})`)}
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 transition-transform ${showAll ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Expanded Filter Bar */}
        {showAll && (
          <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-4 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.05)] md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'ค้นหารหัส ชื่อโครงการ หน่วยงาน หรือผู้รับผิดชอบ...',
                  'Search code, title, department, or lead...',
                )}
                className="h-10 w-full rounded-xl border border-[#EEF2F6] bg-white pr-3 pl-10 text-sm text-[#0A1F44] focus:border-[#0A1F44] focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${SELECT_CLASS} h-10 border-[#EEF2F6] bg-white py-1.5 text-xs`}
              aria-label={t('กรองประเภทผลงาน', 'Filter by category')}
            >
              <option value="all">{t('ทุกประเภทโครงการ', 'All Categories')}</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className={`${SELECT_CLASS} h-10 border-[#EEF2F6] bg-white py-1.5 text-xs`}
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
        )}

        {/* 4-Column Warm Ivory Card Grid */}
        {visibleProjects.length === 0 ? (
          <div className="mt-7 rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-10 text-center text-sm text-slate-500">
            {t('ไม่พบผลงานที่ตรงตามเงื่อนไขที่เลือก', 'No projects match your current filters.')}
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProjects.map((project) => {
              const yearBe = extractYearBe(project);
              const badgeLabel = project.adminFinalProgramLevel
                ? formatProgramLevelLabel(project.adminFinalProgramLevel)
                : project.category;
              const summarySnippet =
                project.finalAbstractText || project.aiSummary || project.abstractText;

              return (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#FFFFFF] p-5 pt-6 shadow-[0_14px_34px_-16px_rgba(10,31,68,0.12)] transition-all duration-200 hover:-translate-y-1 hover:border-[#0A1F44]/30 hover:shadow-[0_20px_40px_-16px_rgba(10,31,68,0.18)]"
                >
                  {/* Deep Navy & Crimson Top Accent Bar */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A1F44] via-[#1B3A73] to-[#C8102E]"
                  />
                  <div className="space-y-3">
                    {/* Top Row: Project Code + Year */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#0A1F44] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-2xs">
                        {project.projectCode}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-[#0A1F44] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
                        <span>{yearBe}</span>
                      </span>
                    </div>

                    {/* Title & Department */}
                    <div>
                      <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#0A1F44] transition-colors group-hover:text-[#C8102E]">
                        {project.title}
                      </h3>
                      <p className="mt-1 truncate text-xs font-medium text-slate-500">
                        {project.department}
                      </p>
                    </div>

                    {/* Concise Abstract Preview */}
                    {summarySnippet && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-600/90">
                        {summarySnippet}
                      </p>
                    )}
                  </div>

                  {/* Bottom Row: Category Pill + Detail Link */}
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E6EDF5] pt-3">
                    <span
                      title={badgeLabel}
                      className="max-w-[70%] truncate rounded-full bg-[#0A1F44]/[0.06] px-3 py-1 text-[11px] font-semibold text-[#0A1F44] ring-1 ring-[#0A1F44]/10"
                    >
                      {badgeLabel}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-[#C8102E] transition-all group-hover:translate-x-0.5">
                      <span>{t('อ่านสรุป', 'Read')}</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Repository Project Detail Modal */}
      {selectedProject && (() => {
        const finalFiles = getFinalDeliverableFiles(selectedProject);
        const showcaseFile =
          finalFiles[0] ?? selectedProject.fullSubmissionFile ?? selectedProject.abstractFile;
        const evalSummary =
          selectedProject.evaluationSummary ?? computeEvaluationSummary(selectedProject);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs"
            onClick={() => setSelectedProject(null)}
          >
            <div
              className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-6 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-[#C8102E] ring-1 ring-crimson-200/70">
                      {selectedProject.projectCode}
                    </span>
                    <span className="rounded-md bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-800">
                      {selectedProject.adminFinalProgramLevel
                        ? formatProgramLevelLabel(selectedProject.adminFinalProgramLevel)
                        : selectedProject.category}
                    </span>
                    <StatusBadge status={selectedProject.status} />
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[#0A1F44]">
                    {selectedProject.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedProject.department} · {selectedProject.ownerName} ·{' '}
                    {formatThaiDateTime(selectedProject.closedAt ?? selectedProject.updatedAt, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label={t('ปิดหน้าต่าง', 'Close')}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-navy-950"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                {evalSummary && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-navy-100 bg-navy-50/40 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-slate-600">
                      {t('คะแนนประเมินเฉลี่ย:', 'Average Score:')}
                    </span>
                    <span className="rounded-md bg-[#0A1F44] px-2 py-0.5 font-mono font-bold text-white tabular-nums">
                      {evalSummary.averageTotalScore} / {evalSummary.maxTotalScore ?? 100}
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed text-slate-700">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0A1F44]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
                    <span>{t('สรุปสาระสำคัญและผลลัพธ์โครงการ', 'Executive Summary & Outcomes')}</span>
                  </p>
                  <p className="whitespace-pre-line text-xs leading-relaxed sm:text-sm">
                    {selectedProject.finalAbstractText ||
                      selectedProject.aiSummary ||
                      selectedProject.abstractText ||
                      t('ไม่มีข้อความสรุปโครงการ', 'No summary provided.')}
                  </p>
                </div>

                {showcaseFile && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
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
                        onClick={() => {
                          onPreviewFile({ project: selectedProject, file: showcaseFile });
                          setSelectedProject(null);
                        }}
                        className={BTN.secondarySm}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProjectDocument(
                            selectedProject,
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
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
