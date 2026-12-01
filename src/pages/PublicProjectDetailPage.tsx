import { ArrowLeft, Download, Eye, FileText, Lock, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { UploadedFileMeta } from '../types/quality';
import {
  formatFileSize,
  getFinalDeliverableFiles,
  isProjectAssignedToJudge,
} from '../utils/workflowEngine';

export function PublicProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { currentUser, projects } = useQuality();
  const [previewFile, setPreviewFile] = useState<UploadedFileMeta | null>(null);

  const project = projects.find((p) => p.id === id);

  const hasFullAccess =
    Boolean(project && currentUser) &&
    (currentUser!.role === 'admin' ||
      (currentUser!.role === 'user' && project!.ownerUserId === currentUser!.id) ||
      (currentUser!.role === 'judge' &&
        isProjectAssignedToJudge(project!, currentUser!.id)));

  const canView = Boolean(project) && (project!.status === 'Closed' || hasFullAccess);
  const finalFiles = project ? getFinalDeliverableFiles(project) : [];

  const responsibleName = project ? project.projectLeader || project.ownerName : '';
  const memberNames = project
    ? Array.from(
        new Set(
          (project.memberDetails && project.memberDetails.length > 0
            ? project.memberDetails.map((m) => m.fullName.trim())
            : project.members.map((m) => m.trim())
          ).filter(Boolean),
        ),
      )
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      <PublicNavbar active="dashboard" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className={BTN.secondary}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('ย้อนกลับหน้า Dashboard', 'Back to Dashboard')}</span>
          </button>
        </div>

        {!project || !canView ? (
          <div className={`${CARD_CLASS} p-10 text-center`}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-navy-950">
              {t('ไม่พบข้อมูลโครงการหรือไม่มีสิทธิ์เข้าถึง', 'Project Not Found or Access Restricted')}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {t(
                'หน้าสาธารณะจะแสดงรายละเอียดเฉพาะโครงการที่ปิดโครงการแล้ว (Closed) เท่านั้น',
                'Public view only displays details for closed projects.',
              )}
            </p>
            <div className="mt-5 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className={BTN.secondary}
              >
                {t('กลับหน้า Dashboard', 'Go to Dashboard')}
              </button>
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className={BTN.primary}
                >
                  {t('เข้าสู่ระบบ', 'Sign In')}
                </button>
              )}
            </div>
          </div>
        ) : hasFullAccess ? (
          <ProjectDetailContent project={project} />
        ) : (
          <div className="space-y-5">
            {/* Public View: Project Name, Responsible Person & Team Members Only */}
            <section className={`${CARD_CLASS} p-6 sm:p-7`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-crimson-50 px-2.5 py-1 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                  {project.projectCode}
                </span>
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                  {t('ปิดโครงการแล้ว (Closed)', 'Closed')}
                </span>
              </div>

              <h1 className="mt-3 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
                {project.title}
              </h1>

              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-navy-100 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {t('ผู้รับผิดชอบโครงการ', 'Project Leader')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy-950">{responsibleName}</p>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Users className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                    <span>{t('รายชื่อสมาชิกโครงการ', 'Project Members')}</span>
                  </p>
                  {memberNames.length === 0 ? (
                    <p className="mt-1 text-sm text-slate-500">-</p>
                  ) : (
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {memberNames.map((name) => (
                        <li
                          key={name}
                          className="rounded-lg border border-navy-200/80 bg-navy-50/60 px-2.5 py-1 text-xs font-medium text-navy-900"
                        >
                          {name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {/* Public View: Final Project Files Only */}
            <section className={`${CARD_CLASS} p-6 sm:p-7`}>
              <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-navy-950">
                    {t('ไฟล์ผลงานฉบับสุดท้าย', 'Final Project Files')}
                  </h2>
                </div>
                <span className="rounded-full bg-navy-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-navy-800 tabular-nums">
                  {finalFiles.length}
                </span>
              </div>

              {finalFiles.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  {t('ยังไม่มีไฟล์ผลงานฉบับสุดท้าย', 'No final project files available.')}
                </p>
              ) : (
                <div className="mt-4 divide-y divide-navy-100">
                  {finalFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy-950">
                          {file.fileName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {file.fileType} · {formatFileSize(file.fileSizeBytes)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(file)}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('เปิดดูไฟล์', 'Preview')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadProjectDocument(project, file)}
                          className={BTN.primarySm}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('ดาวน์โหลด', 'Download')}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {project && previewFile && (
        <PdfPreviewModal
          project={project}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
}
