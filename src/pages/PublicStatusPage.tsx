import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Lock,
  MessageSquareText,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  PDCA_STEPS_META,
  canAccessProjectFiles,
  formatFileSize,
  formatThaiDate,
  formatThaiDateTime,
  searchPublicProjects,
} from '../utils/workflowEngine';

export function PublicStatusPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);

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

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      {/* Sticky Top Navbar */}
      <PublicNavbar active="status" />

      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="mb-6">
              <button type="button" onClick={() => navigate('/')} className={BTN.secondary}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ย้อนกลับหน้าหลัก', 'Back to Home')}</span>
              </button>
            </div>
          </div>
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-crimson-700 shadow-2xs ring-1 ring-crimson-200/70">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('ตรวจสอบสถานะสาธารณะ · ไม่ต้องเข้าสู่ระบบ', 'Public Status Lookup · No Sign-in Required')}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
              {t('ค้นหาและตรวจสอบสถานะผลงานพัฒนาคุณภาพ', 'Search & Check Quality Project Status')}
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {t(
                'บุคลากรและผู้สนใจสามารถค้นหาสถานะปัจจุบัน ขั้นตอน PDCA และเปิดดูเอกสาร PDF ได้ทันที',
                'Staff and visitors can search current status, PDCA progress, and view PDF documents.',
              )}
            </p>

            {/* Centered Search Bar */}
            <div className="mt-6">
              <label htmlFor="public-project-search" className="sr-only">
                {t('ค้นหาด้วยรหัสโครงการ หรือ ชื่อโครงการ', 'Search by project code or title')}
              </label>
              <div className="flex items-center rounded-2xl border border-navy-200/90 bg-white p-1.5 shadow-[0_12px_32px_-14px_rgba(9,24,48,0.18)] transition-all duration-150 focus-within:border-navy-800 focus-within:ring-4 focus-within:ring-navy-900/10">
                <Search className="ml-3 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
                <input
                  id="public-project-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'กรอกรหัสโครงการ (เช่น QC-2569-1001) หรือ ชื่อโครงการ...',
                    'Enter project code (e.g. QC-2569-1001) or title...',
                  )}
                  autoFocus
                  className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none sm:text-base"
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

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  {t('รองรับรหัสโครงการบางส่วน (เช่น ', 'Supports partial project code (e.g. ')}
                  <span className="font-mono font-semibold text-navy-800">QC-2569</span>
                  {t(') หรือคำสำคัญในชื่อโครงการ', ') or keywords in the project title')}
                </span>
                {trimmedQuery && (
                  <span className="rounded-md bg-white px-2.5 py-0.5 font-semibold text-navy-800 ring-1 ring-navy-200/80 tabular-nums">
                    {t(
                      `พบ ${matchedProjects.length} จาก ${projects.length} โครงการ`,
                      `Found ${matchedProjects.length} of ${projects.length} projects`,
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Search Results */}
          {trimmedQuery && (
            <div className="mt-8">
              {matchedProjects.length === 0 ? (
                <div className="mx-auto max-w-3xl rounded-xl border border-navy-200 bg-white px-6 py-8 text-center">
                  <p className="text-sm font-bold text-navy-950">
                    {t(
                      `ไม่พบโครงการที่ตรงกับคำค้นหา “${trimmedQuery}”`,
                      `No projects matching “${trimmedQuery}”`,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t(
                      'ตรวจสอบรหัสโครงการหรือลองค้นหาด้วยคำสำคัญสั้นลง',
                      'Check the project code or try a shorter keyword.',
                    )}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {matchedProjects.map((project) => {
                    const latestComment =
                      project.comments.length > 0
                        ? project.comments[project.comments.length - 1]
                        : null;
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
                      <article
                        key={project.id}
                        className="overflow-hidden rounded-2xl border border-navy-200/80 bg-white shadow-[0_10px_30px_-18px_rgba(9,24,48,0.16)]"
                      >
                        {/* Card Header */}
                        <div
                          className={`flex flex-wrap items-start justify-between gap-4 bg-navy-50/35 px-5 py-4 sm:px-6 sm:py-5 ${
                            isExpanded ? 'border-b border-navy-100' : ''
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

                          {/* Compact 4-Step PDCA Progress Strip */}
                          <div>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-navy-900">
                                {t(
                                  'ความคืบหน้า Workflow PDCA 4 ขั้นตอน',
                                  '4-Step PDCA Workflow Progress',
                                )}
                              </span>
                              <span className="font-mono text-xs font-bold text-crimson-600 tabular-nums">
                                {t(
                                  `ขั้นตอนปัจจุบัน: Step ${project.currentStep} / 4`,
                                  `Current Step: ${project.currentStep} / 4`,
                                )}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                              {PDCA_STEPS_META.map((item) => {
                                const isClosedAll = project.status === 'Closed';
                                const isCompleted = isClosedAll || item.step < project.currentStep;
                                const isCurrent = !isClosedAll && item.step === project.currentStep;

                                return (
                                  <div
                                    key={item.step}
                                    className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                                      isCurrent
                                        ? 'border-navy-900 bg-navy-900 text-white'
                                        : isCompleted
                                          ? 'border-navy-200/80 bg-navy-50/55 text-navy-950'
                                          : 'border-slate-200/80 bg-slate-50/50 text-slate-500'
                                    }`}
                                  >
                                    <div className="mt-0.5 shrink-0">
                                      {isCompleted ? (
                                        <CheckCircle2
                                          className="h-4 w-4 text-emerald-600"
                                          aria-hidden="true"
                                        />
                                      ) : isCurrent ? (
                                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-crimson-500 font-mono text-[10px] font-bold text-white">
                                          {item.step}
                                        </span>
                                      ) : (
                                        <Lock
                                          className="h-3.5 w-3.5 text-slate-400"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p
                                        className={`font-mono text-[10px] font-bold uppercase ${
                                          isCurrent
                                            ? 'text-crimson-300'
                                            : isCompleted
                                              ? 'text-navy-700'
                                              : 'text-slate-400'
                                        }`}
                                      >
                                        {item.code}
                                      </p>
                                      <p
                                        className={`mt-0.5 text-xs font-bold ${
                                          isCurrent ? 'text-white' : 'text-navy-950'
                                        }`}
                                      >
                                        {lang === 'en' ? item.enTitle : item.title}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Appointments & Latest Comment */}
                          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <div className="rounded-xl border border-navy-200/70 bg-navy-50/35 p-4">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                                <Calendar
                                  className="h-3.5 w-3.5 text-crimson-600"
                                  aria-hidden="true"
                                />
                                <span>
                                  {t('กำหนดการนัดหมายนำเสนอ', 'Presentation Schedule')}
                                </span>
                              </div>
                              <div className="mt-3 divide-y divide-navy-200/50 text-xs tabular-nums">
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="font-semibold text-navy-950">
                                    {t('กำหนดการนำเสนอผลงาน (Step 4)', 'Final Presentation (Step 4)')}
                                  </span>
                                  {project.finalAppointment ? (
                                    <span className="font-medium text-navy-800">
                                      {formatThaiDate(project.finalAppointment.date, lang)}{' '}
                                      {t('เวลา', 'at')} {project.finalAppointment.timeSlot} (
                                      {project.finalAppointment.location})
                                    </span>
                                  ) : (
                                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80">
                                      {t('ยังไม่ได้นัดหมาย', 'Not scheduled yet')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="rounded-xl border border-navy-200/70 bg-navy-50/35 p-4">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                                <MessageSquareText
                                  className="h-3.5 w-3.5 text-crimson-600"
                                  aria-hidden="true"
                                />
                                <span>
                                  {t(
                                    'ข้อเสนอแนะล่าสุด (Admin / Judge)',
                                    'Latest Feedback (Admin / Judge)',
                                  )}
                                </span>
                              </div>
                              {latestComment ? (
                                <div className="mt-3 rounded-lg bg-white/80 p-3 text-xs ring-1 ring-navy-200/60">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-navy-950">
                                      {latestComment.authorName}
                                    </span>
                                    <span className="rounded-md bg-navy-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-navy-700">
                                      {latestComment.authorRole === 'judge' ? 'Judge' : 'Admin'} ·
                                      Step {latestComment.step}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 leading-relaxed text-slate-600">
                                    {latestComment.comment}
                                  </p>
                                </div>
                              ) : (
                                <p className="mt-3 text-xs text-slate-500">
                                  {t('ยังไม่มีข้อเสนอแนะเพิ่มเติมในระบบ', 'No additional feedback yet')}
                                </p>
                              )}
                            </div>
                          </div>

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
                                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                                      slot.isFinal
                                        ? 'border-emerald-300/90 bg-emerald-50/45 shadow-xs'
                                        : 'border-navy-200/75 bg-white'
                                    }`}
                                  >
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                      <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                          slot.isFinal
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-crimson-50 text-crimson-600'
                                        }`}
                                      >
                                        <FileText className="h-4 w-4" aria-hidden="true" />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <p
                                            className={`text-[11px] font-bold ${
                                              slot.isFinal ? 'text-emerald-800' : 'text-navy-700'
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
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Deep Navy Institutional Footer */}
      <footer className="border-t border-navy-900 bg-navy-950 py-7 text-navy-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandLogo variant="footer" />
          <p className="text-xs text-navy-300">
            {t(
              `รองรับ Desktop, Tablet และ Mobile · ข้อมูลจำลอง ${projects.length} โครงการ`,
              `Responsive Desktop, Tablet & Mobile · ${projects.length} Demo Projects`,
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
