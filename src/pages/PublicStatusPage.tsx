import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Lock,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState, type MouseEvent } from 'react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { ProjectTimelineTracker } from '../components/ui/ProjectTimelineTracker';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../types/quality';
import {
  canAccessProjectFiles,
  formatFileSize,
  formatThaiDateTime,
  searchPublicProjects,
} from '../utils/workflowEngine';

export function PublicStatusPage() {
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 40, active: false });

  const handleHeroMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const toggleExpand = (projectId: string) => {
    setExpandedIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId],
    );
  };

  const trimmedQuery = searchQuery.trim();
  const matchedProjects = useMemo(
    () => searchPublicProjects(projects, searchQuery),
    [projects, searchQuery],
  );
  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 3),
    [projects],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      {/* Sticky Top Navbar */}
      <PublicNavbar active="status" />

      <main className="flex-1">
        {/* Deep Navy Hero Search Section */}
        <section
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
          className="relative overflow-hidden border-b border-navy-900/20 bg-gradient-to-br from-[#08162C] via-[#112B54] to-[#1C437D] pt-8 pb-12 text-white sm:pt-10 sm:pb-16"
        >
          {/* Mouse-follow Interactive Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,255,255,0.13), transparent 70%)`,
            }}
          />
          {/* Subtle Ambient Glow & Dot Mesh */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-crimson-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="mx-auto max-w-3xl text-center"
            >
              <p className="text-sm tracking-wide sm:text-[15px]">
                <span className="font-bold text-white drop-shadow-xs">
                  {t('ตรวจสอบสถานะสาธารณะ', 'Public Status Lookup')}
                </span>
                <span className="mx-2 font-bold text-crimson-400">/</span>
                <span className="font-semibold text-sky-300">
                  {t('ไม่ต้องเข้าสู่ระบบ', 'No Sign-in Required')}
                </span>
              </p>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {t('ค้นหาและตรวจสอบสถานะผลงานพัฒนาคุณภาพ', 'Search & Check Quality Project Status')}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-navy-100/85 sm:text-base">
                {t(
                  'ค้นหาสถานะปัจจุบัน ความคืบหน้าตามวงจร PDCA กำหนดการนัดหมาย และเปิดดูเอกสาร PDF ได้ทันที',
                  'Search current status, PDCA progress, presentation schedules, and view PDF documents.',
                )}
              </p>

              {/* Elevated Search Bar */}
              <div className="mt-7">
                <label htmlFor="public-project-search" className="sr-only">
                  {t('ค้นหาด้วยรหัสโครงการ หรือ ชื่อโครงการ', 'Search by project code or title')}
                </label>
                <div className="flex items-center rounded-2xl border border-white/25 bg-white p-1.5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.5)] transition-all duration-150 focus-within:ring-4 focus-within:ring-sky-400/25">
                  <Search className="ml-3.5 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
                  <input
                    id="public-project-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(
                      'กรอกรหัสโครงการ (เช่น QC-2569-001) หรือ ชื่อโครงการ...',
                      'Enter project code (e.g. QC-2569-001) or title...',
                    )}
                    autoFocus
                    className="min-h-[46px] w-full bg-transparent px-3.5 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none sm:text-base"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('ล้างคำค้นหา', 'Clear search')}
                      className="mr-1 shrink-0 cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-navy-50 hover:text-navy-900"
                    >
                      {t('ล้างคำค้นหา', 'Clear')}
                    </button>
                  )}
                </div>

                {/* Quick Search Hints & Result Count */}
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-navy-100/80">
                  <span>{t('ลองค้นหา:', 'Try searching:')}</span>
                  {['QC-2569', ...recentProjects.slice(0, 2).map((p) => p.projectCode)].map(
                    (hint) => (
                      <button
                        key={hint}
                        type="button"
                        onClick={() => setSearchQuery(hint)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/20"
                      >
                        {hint}
                      </button>
                    ),
                  )}
                  {trimmedQuery && (
                    <span className="ml-1 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 font-semibold text-emerald-200 tabular-nums">
                      {t(
                        `พบ ${matchedProjects.length} จาก ${projects.length} โครงการ`,
                        `Found ${matchedProjects.length} of ${projects.length} projects`,
                      )}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {/* Search Results */}
          {trimmedQuery && (
            <div>
              {matchedProjects.length === 0 ? (
                <div className="mx-auto max-w-2xl rounded-2xl border border-navy-200/80 bg-white px-6 py-12 text-center shadow-xs">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-600">
                    <Search className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-base font-bold text-navy-950">
                    {t(
                      `ไม่พบโครงการที่ตรงกับคำค้นหา “${trimmedQuery}”`,
                      `No projects matching “${trimmedQuery}”`,
                    )}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {t(
                      'ตรวจสอบรหัสโครงการหรือลองค้นหาด้วยคำสำคัญสั้นลง',
                      'Check the project code or try a shorter keyword.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`mt-5 ${BTN.secondarySm}`}
                  >
                    {t('ล้างคำค้นหา', 'Clear search')}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {matchedProjects.map((project, idx) => {
                    const finalFiles = project.finalSubmissionFiles?.length
                      ? project.finalSubmissionFiles
                      : project.finalSubmissionFile
                        ? [project.finalSubmissionFile]
                        : [];
                    const fullFiles = project.fullSubmissionFiles?.length
                      ? project.fullSubmissionFiles
                      : project.fullSubmissionFile
                        ? [project.fullSubmissionFile]
                        : [];
                    const downloadableFiles = [
                      ...finalFiles.map((file) => ({
                        step: 4,
                        isFinal: true,
                        label: t('ผลงานฉบับสมบูรณ์ (Step 4)', 'Final Complete Version (Step 4)'),
                        file,
                      })),
                      ...fullFiles.map((file) => ({
                        step: 2,
                        isFinal: false,
                        label: t('ผลงานฉบับเต็ม (Step 2)', 'Full Submission (Step 2)'),
                        file,
                      })),
                      ...(project.abstractFile
                        ? [
                          {
                            step: 1,
                            isFinal: false,
                            label: t('บทคัดย่อ PDF (Step 1)', 'Abstract PDF (Step 1)'),
                            file: project.abstractFile,
                          },
                        ]
                        : []),
                    ];

                    const isExpanded = expandedIds.includes(project.id);

                    return (
                      <motion.article
                        key={project.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                        className="overflow-hidden rounded-2xl border border-navy-200/80 bg-white shadow-[0_12px_32px_-18px_rgba(9,24,48,0.18)] transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(9,24,48,0.24)]"
                      >
                        {/* Card Header */}
                        <div
                          className={`flex flex-wrap items-start justify-between gap-4 bg-navy-50/35 px-5 py-4 sm:px-6 sm:py-5 ${isExpanded ? 'border-b border-navy-100' : ''
                            }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                                {project.projectCode}
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-navy-800 ring-1 ring-navy-200/70">
                                {project.category}
                              </span>
                              <span className="text-xs text-slate-600">{project.department}</span>
                            </div>
                            <h2 className="mt-2 text-lg font-bold text-navy-950">
                              {project.title}
                            </h2>
                            <p className="mt-1 text-xs text-slate-500 tabular-nums">
                              {t('ผู้รับผิดชอบหลัก:', 'Project Lead:')}{' '}
                              <span className="font-medium text-navy-900">
                                {project.ownerName}
                              </span>{' '}
                              · {t('อัปเดตล่าสุด', 'Last updated')}{' '}
                              {formatThaiDateTime(project.updatedAt, lang)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <StatusBadge status={project.status} />
                            <button
                              type="button"
                              onClick={() => toggleExpand(project.id)}
                              className={BTN.secondarySm}
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{t('ซ่อนรายละเอียด', 'Hide Details')}</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{t('แสดงรายละเอียด', 'Show Details')}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="space-y-5 p-5 sm:p-6">
                            {/* Compact 7-Stage Project Status Tracker */}
                            <ProjectTimelineTracker
                              projects={[project]}
                              viewerRole={currentUser?.role ?? 'user'}
                              singleProjectMode
                            />

                            {/* Available PDF Downloads */}
                            <div className="border-t border-navy-100 pt-4">
                              <p className="text-xs font-bold text-navy-900">
                                {t(
                                  'เอกสารประกอบโครงการที่เปิดดูและดาวน์โหลดเป็น PDF ได้',
                                  'Project Documents Available to View & Download as PDF',
                                )}
                              </p>
                              {downloadableFiles.length === 0 ? (
                                <p className="mt-1.5 text-xs text-slate-500">
                                  {t(
                                    'โครงการนี้ยังไม่มีไฟล์เอกสารแนบในระบบ',
                                    'No documents attached to this project yet',
                                  )}
                                </p>
                              ) : (
                                <div className="mt-2.5 space-y-2.5">
                                  {downloadableFiles.map((slot) => (
                                    <div
                                      key={slot.file.id}
                                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${slot.isFinal
                                        ? 'border-emerald-300/90 bg-emerald-50/45 shadow-xs'
                                        : 'border-navy-200/75 bg-white'
                                        }`}
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <div
                                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${slot.isFinal
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-crimson-50 text-crimson-600'
                                            }`}
                                        >
                                          <FileText className="h-4 w-4" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <p
                                              className={`text-[11px] font-bold ${slot.isFinal ? 'text-emerald-800' : 'text-navy-700'
                                                }`}
                                            >
                                              {slot.label}
                                            </p>
                                            {slot.isFinal ? (
                                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                                {t('ฉบับสมบูรณ์', 'Complete')}
                                              </span>
                                            ) : (
                                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                                                Step {slot.step}
                                              </span>
                                            )}
                                          </div>
                                          <p className="mt-0.5 truncate text-xs font-bold text-navy-950">
                                            {slot.file.fileName}
                                          </p>
                                          <p className="text-[11px] text-slate-500 tabular-nums">
                                            {slot.file.fileType} ·{' '}
                                            {formatFileSize(slot.file.fileSizeBytes)}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex shrink-0 items-center gap-1.5">
                                        {canAccessProjectFiles(project, currentUser) ? (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPreviewTarget({ project, file: slot.file })
                                              }
                                              className={BTN.secondarySm}
                                            >
                                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                              <span>{t('ดูตัวอย่าง', 'Preview')}</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                void downloadProjectDocument(project, slot.file, true)
                                              }
                                              className={BTN.primarySm}
                                            >
                                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                              <span>{t('ดาวน์โหลด', 'Download')}</span>
                                            </button>
                                          </>
                                        ) : (
                                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                                            <Lock className="h-3 w-3 text-slate-500" aria-hidden="true" />
                                            {t(
                                              'เปิดสาธารณะเมื่อปิดโครงการ (Closed) หรือเข้าสู่ระบบตามสิทธิ์',
                                              'Public when Closed or sign in with role access',
                                            )}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Deep Navy Institutional Footer */}
      <footer className="border-t border-navy-900 bg-navy-950 py-8 text-navy-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandLogo variant="footer" />
          <p className="text-xs text-navy-300">
            {t(
              'โรงพยาบาลกรุงเทพภูเก็ต · ระบบบริหารจัดการโครงการพัฒนาคุณภาพ (PDCA)',
              'Bangkok Hospital Phuket · Quality Center PDCA Management System',
            )}
          </p>
        </div>
      </footer>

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
