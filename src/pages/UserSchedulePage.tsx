import { Calendar, CalendarPlus, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadAppointmentIcs } from '../utils/icsGenerator';
import { formatThaiDate } from '../utils/workflowEngine';

export function UserSchedulePage() {
  const { id } = useParams<{ id: string }>();
  const { projects } = useQuality();
  const { lang, t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ระบุ', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBackTop />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy-200/70 pb-5">
        <div>
          <p className="font-mono text-xs font-semibold text-crimson-600">
            {t('กำหนดการนำเสนอผลงาน (Step 4: Closed)', 'Presentation Schedule (Step 4: Closed)')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('กำหนดการนัดหมายนำเสนอผลงานรอบสุดท้าย', 'Final Presentation Schedule')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {project.projectCode} · {project.title}
          </p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      <div className="rounded-2xl border border-navy-200/80 bg-navy-50/55 p-4 text-xs leading-relaxed text-navy-900">
        {t(
          'เมื่อ Admin ยืนยันความครบถ้วนของเอกสารฉบับสุดท้ายแล้ว Admin จะกำหนดวัน-เวลานำเสนอผลงานและส่งแจ้งเตือนพร้อมไฟล์ปฏิทิน (.ics) ให้ User และ Judge',
          'Once Admin verifies final documents in CLOSED, Admin schedules the presentation and provides an .ics calendar file for User and Judge.',
        )}
      </div>

      <div className={`${CARD_CLASS} p-6 space-y-3`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold text-crimson-700">
              Step 4 · CLOSED Presentation
            </p>
            <p className="mt-0.5 text-base font-bold text-navy-950">
              {t('นัดหมายนำเสนอผลงานฉบับสุดท้าย', 'Final Project Presentation')}
            </p>
          </div>
          {project.finalAppointment && (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
          )}
        </div>

        {project.finalAppointment ? (
          <>
            <div className="space-y-1.5 text-sm text-slate-700 tabular-nums">
              <p className="flex items-center gap-2 font-semibold text-navy-950">
                <Calendar className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                {formatThaiDate(project.finalAppointment.date, lang)}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                {project.finalAppointment.timeSlot}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" aria-hidden="true" />
                <span>{project.finalAppointment.location}</span>
              </p>
              {project.finalAppointment.note && (
                <p className="text-xs text-slate-600">{project.finalAppointment.note}</p>
              )}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => downloadAppointmentIcs(project, project.finalAppointment!)}
                className={BTN.primary}
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>{t('ดาวน์โหลดไฟล์ปฏิทิน (.ics)', 'Download .ics Calendar')}</span>
              </button>
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500">
            {t(
              'รอ Admin ตรวจเอกสารฉบับสุดท้ายครบถ้วนและจัดคิวนำเสนอผลงาน',
              'Awaiting Admin final verification and presentation scheduling.',
            )}
          </p>
        )}
      </div>

      <PageBackBottom />
    </div>
  );
}
