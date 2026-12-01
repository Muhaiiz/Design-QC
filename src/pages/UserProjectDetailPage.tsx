import { CalendarPlus, FileCheck2, FileEdit, Upload } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadAppointmentIcs } from '../utils/icsGenerator';
import {
  canUserEditAbstract,
  canUserSubmitFinal,
  canUserSubmitFull,
  getStatusMeta,
} from '../utils/workflowEngine';

export function UserProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, currentUser } = useQuality();
  const { t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ระบุ', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  const isOwner = currentUser?.id === project.ownerUserId;
  const meta = getStatusMeta(project.status);

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Contextual Workflow Action Banner */}
      <div className="rounded-2xl border border-navy-200 bg-navy-50/75 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-crimson-600">
              {t('สถานะและการดำเนินการขั้นถัดไป', 'Current Status & Next Action')}
            </p>
            <p className="mt-1 text-sm text-navy-950">{t(meta.description, meta.enDescription)}</p>
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {canUserEditAbstract(project) && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/edit`)}
                  className={BTN.actionBlue}
                >
                  <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('แก้ไขและส่งแผนงานใหม่', 'Edit & Resubmit Plan')}</span>
                </button>
              )}

              {canUserSubmitFull(project) && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/full-submission`)}
                  className={BTN.actionBlue}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {project.status === 'Detailed Revision Required'
                      ? t('อัปโหลดผลงาน Version ใหม่ (ส่งตรง Judge)', 'Upload New Version (to Judge)')
                      : t('ส่งผลงานฉบับเต็ม (DO)', 'Submit Full Work (DO)')}
                  </span>
                </button>
              )}

              {canUserSubmitFinal(project) && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${project.id}/final-submission`)}
                  className={BTN.actionBlue}
                >
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {project.status === 'Final Revision Required'
                      ? t('แก้ไขเอกสารฉบับสุดท้าย (ในขั้น CLOSED)', 'Revise Final File (in CLOSED)')
                      : t('ตรวจสอบ & ยืนยันไฟล์ฉบับสุดท้าย (CLOSED)', 'Confirm / Edit Final File (CLOSED)')}
                  </span>
                </button>
              )}

              {project.finalAppointment && (
                <button
                  type="button"
                  onClick={() => downloadAppointmentIcs(project, project.finalAppointment!)}
                  className={BTN.secondary}
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                  <span>{t('ดาวน์โหลดปฏิทินนำเสนอ (.ics)', 'Download Presentation .ics')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ProjectDetailContent project={project} />

      <PageBackBottom />
    </div>
  );
}
