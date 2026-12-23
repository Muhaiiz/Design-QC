import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Lock,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { downloadProjectDocument } from '../../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../../types/quality';
import {
  canAccessProjectFiles,
  formatFileSize,
  formatThaiDateTime,
  searchPublicProjects,
} from '../../utils/workflowEngine';
import { ProjectTimelineTracker } from '../ui/ProjectTimelineTracker';
import { StatusBadge } from '../ui/StatusBadge';
import { BTN } from '../ui/uiTokens';

interface LandingStatusSectionProps {
  onPreviewFile: (target: { project: QualityProject; file: UploadedFileMeta }) => void;
}

export function LandingStatusSection({ onPreviewFile }: LandingStatusSectionProps) {
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const trimmedQuery = searchQuery.trim();

  const matchedProjects = useMemo(
    () => searchPublicProjects(projects, searchQuery),
    [projects, searchQuery],
  );

  const recentCodes = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 2)
        .map((p) => p.projectCode),
    [projects],
  );

  const toggleExpand = (projectId: string) => {
    setExpandedIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId],
    );
  };

  return (
    <section id="status" className="scroll-mt-24">
      {/* ============================================================
          CLEAN WHITE PUBLIC LOOKUP BANNER
         ============================================================ */}
      <div className="relative overflow-hidden border-y border-slate-200/70 bg-white py-14 text-[#0A1F44] sm:py-16">
        {/* Subtle Light Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.45]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(226,232,240,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,232,240,0.6) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        {/* Subtle Ambient Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-crimson-50/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-navy-50/90 blur-3xl"
        />

        <div className="relative mx-auto max-w-[920px] px-4 text-center sm:px-6">
          {/* Top Pill */}
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1 text-xs font-semibold text-[#0A1F44]">
            <span className="h-2 w-2 rounded-full bg-[#E11D48]" aria-hidden="true" />
            <span>{t('ตรวจสอบสถานะสาธารณะ', 'Public Status Lookup')}</span>
          </span>

          {/* Centered Title & Subtitle */}
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0A1F44] sm:text-3xl lg:text-[34px]">
            {t(
              'ค้นหาและตรวจสอบสถานะผลงานพัฒนาคุณภาพ',
              'Search & Check Quality Project Status',
            )}
          </h2>
          <p className="mt-2 text-xs text-slate-500 sm:text-sm">
            {t(
              'ค้นหาด้วยรหัสโครงการ ชื่อโครงการ หรือหน่วยงาน เพื่อดูสถานะ PDCA และรายละเอียดล่าสุด',
              'Search by project code, title, or department to view live PDCA status and details',
            )}
          </p>

          {/* Elevated White Search Bar with Crimson Action Button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
            }}
            className="mx-auto mt-7 max-w-[740px]"
          >
            <div className="flex items-center rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(9,24,48,0.16)] focus-within:border-[#0A1F44] focus-within:ring-4 focus-within:ring-navy-900/10">
              <Search
                className="ml-3.5 h-5 w-5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="landing-status-search" className="sr-only">
                {t('ค้นหาด้วยรหัสโครงการ หรือชื่อโครงการ', 'Search by project code or title')}
              </label>
              <input
                id="landing-status-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'กรอกรหัสโครงการ (เช่น QC-2569-001) ชื่อโครงการ หรือหน่วยงาน...',
                  'Enter project code (e.g. QC-2569-001), title, or department...',
                )}
                className="h-11 w-full bg-transparent px-3.5 text-sm text-[#0A1F44] placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('ล้างคำค้นหา', 'Clear search')}
                  className="mr-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                className="h-11 shrink-0 cursor-pointer rounded-xl bg-[#D91E36] px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#B8162B]"
              >
                {t('ค้นหา', 'Search')}
              </button>
            </div>
          </form>

          {/* Subtle Quick-Pick Hints */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <span>{t('ลองค้นหา:', 'Try:')}</span>
            {['QC-2569', ...recentCodes].map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => setSearchQuery(hint)}
                className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] font-semibold text-[#0A1F44] transition-colors hover:border-[#C8102E]/40 hover:bg-crimson-50 hover:text-[#C8102E]"
              >
                {hint}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================
          SEARCH RESULTS DRAWER (Appears Cleanly When Query Is Entered)
         ============================================================ */}
      {trimmedQuery && (
        <div className="border-b border-slate-200/80 bg-[#F4F7FC] py-8">
          <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_8px_28px_-14px_rgba(9,24,48,0.12)]">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs font-semibold text-slate-500">
                <span>
                  {t(
                    `ผลการค้นหา “${trimmedQuery}” (${matchedProjects.length} โครงการ)`,
                    `Results for “${trimmedQuery}” (${matchedProjects.length})`,
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="cursor-pointer font-semibold text-[#C8102E] hover:underline"
                >
                  {t('ล้างการค้นหา', 'Clear')}
                </button>
              </div>

              {matchedProjects.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <p className="text-sm font-bold text-[#0A1F44]">
                    {t(
                      `ไม่พบโครงการที่ตรงกับ “${trimmedQuery}”`,
                      `No projects found for “${trimmedQuery}”`,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t(
                      'ตรวจสอบรหัสโครงการหรือลองค้นหาด้วยคำสำคัญอื่น',
                      'Check the project code or try another keyword.',
                    )}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {matchedProjects.map((project) => {
                    const isExpanded = expandedIds.includes(project.id);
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

                    return (
                      <div key={project.id} className="transition-colors hover:bg-slate-50/60">
                        <button
                          type="button"
                          onClick={() => toggleExpand(project.id)}
                          className="flex w-full cursor-pointer flex-col gap-3 px-5 py-4 text-left sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                            <span className="shrink-0 rounded-lg bg-[#EEF3FA] px-2.5 py-1 font-mono text-xs font-bold text-[#0A1F44]">
                              {project.projectCode}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-sm font-bold text-[#0A1F44]">
                                {project.title}
                              </h3>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {project.department} · {project.ownerName}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                            <StatusBadge status={project.status} />
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </span>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="space-y-5 border-t border-slate-100 bg-slate-50/50 px-5 py-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span>
                                {t('ประเภท:', 'Category:')}{' '}
                                <strong className="font-semibold text-[#0A1F44]">
                                  {project.category}
                                </strong>
                              </span>
                              <span className="tabular-nums">
                                {t('อัปเดตล่าสุด:', 'Updated:')}{' '}
                                {formatThaiDateTime(project.updatedAt, lang)}
                              </span>
                            </div>

                            <ProjectTimelineTracker
                              projects={[project]}
                              viewerRole={currentUser?.role ?? 'user'}
                              singleProjectMode
                            />

                            <div className="border-t border-slate-200/70 pt-4">
                              <p className="text-xs font-bold text-[#0A1F44]">
                                {t('เอกสารประกอบโครงการ', 'Project Documents')}
                              </p>
                              {downloadableFiles.length === 0 ? (
                                <p className="mt-1.5 text-xs text-slate-500">
                                  {t('ยังไม่มีไฟล์เอกสารแนบในระบบ', 'No files attached yet.')}
                                </p>
                              ) : (
                                <div className="mt-2.5 space-y-2">
                                  {downloadableFiles.map((slot) => (
                                    <div
                                      key={slot.file.id}
                                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3 ${
                                        slot.isFinal
                                          ? 'border-emerald-200 bg-emerald-50/30'
                                          : 'border-slate-200'
                                      }`}
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <div
                                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                            slot.isFinal
                                              ? 'bg-emerald-100 text-emerald-700'
                                              : 'bg-crimson-50 text-[#C8102E]'
                                          }`}
                                        >
                                          <FileText className="h-4 w-4" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] font-bold text-navy-800">
                                              {slot.label}
                                            </span>
                                            {slot.isFinal && (
                                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                                {t('ฉบับสมบูรณ์', 'Complete')}
                                              </span>
                                            )}
                                          </div>
                                          <p className="truncate text-xs font-bold text-navy-950">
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
                                                onPreviewFile({ project, file: slot.file })
                                              }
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
                                                  slot.file,
                                                  true,
                                                )
                                              }
                                              className={BTN.primarySm}
                                            >
                                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                              <span>{t('ดาวน์โหลด', 'Download')}</span>
                                            </button>
                                          </>
                                        ) : (
                                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                                            <Lock className="h-3 w-3" aria-hidden="true" />
                                            {t(
                                              'เปิดเมื่อปิดโครงการ (Closed)',
                                              'Available when Closed',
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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
