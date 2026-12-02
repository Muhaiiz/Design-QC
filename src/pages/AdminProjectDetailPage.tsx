import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
} from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadAppointmentIcs } from '../utils/icsGenerator';
import {
  PRESENTATION_LOCATIONS,
  PRESENTATION_TIME_SLOTS,
  canAdminCloseProject,
  canAdminScheduleFinal,
} from '../utils/workflowEngine';

export function AdminProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    projects,
    adminAssignFinalAppointment,
    adminCloseProject,
  } = useQuality();
  const { t } = useLanguage();

  const project = projects.find((p) => p.id === id);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [schedDate, setSchedDate] = useState(defaultDate);
  const [schedTime, setSchedTime] = useState(PRESENTATION_TIME_SLOTS[0]);
  const [schedLoc, setSchedLoc] = useState(PRESENTATION_LOCATIONS[0]);
  const [schedNote, setSchedNote] = useState('');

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

  const canSchedFinal = canAdminScheduleFinal(project);
  const canClose = canAdminCloseProject(project);
  const hasAnyAction = canSchedFinal || canClose;

  const handleAssignSchedule = () => {
    setNotice(null);
    const res = adminAssignFinalAppointment(project.id, {
      date: schedDate,
      timeSlot: schedTime,
      location: schedLoc,
      note: schedNote,
    });

    if (!res.ok || !res.data) {
      setNotice({ type: 'err', text: res.error || t('จัดสรรนัดหมายไม่สำเร็จ', 'Failed to schedule') });
      return;
    }
    if (res.data.finalAppointment) {
      downloadAppointmentIcs(res.data, res.data.finalAppointment);
    }
    setSchedNote('');
    setNotice({
      type: 'ok',
      text: t(
        'กำหนดวันนำเสนอผลงาน (.ics) และปิดโครงการสมบูรณ์ (Closed) ขึ้นคลังผลงานอัตโนมัติเรียบร้อยแล้ว',
        'Presentation scheduled (.ics downloaded) and project automatically Closed.',
      ),
    });
  };

  const handleClose = () => {
    setNotice(null);
    const res = adminCloseProject(
      project.id,
      comment ||
        t(
          'Admin ยืนยันการนำเสนอเสร็จสิ้น ปิดโครงการสมบูรณ์และนำผลงานฉบับสุดท้ายขึ้นคลังผลงาน',
          'Admin confirmed presentation completion; project closed and published to Repository.',
        ),
    );
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ปิดโครงการไม่สำเร็จ', 'Failed to close project') });
      return;
    }
    setComment('');
    setNotice({
      type: 'ok',
      text: t(
        'ยืนยันการนำเสนอเสร็จสิ้น · ปิดโครงการ (Closed) ขึ้นคลังผลงานและอัปเดตเหรียญระดับขั้นอัตโนมัติเรียบร้อยแล้ว',
        'Presentation confirmed — Project Closed, published to Repository, and Medal Tier updated.',
      ),
    });
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            notice.type === 'err'
              ? 'border-rose-200/80 bg-rose-50/70 text-rose-900'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
          }`}
        >
          {notice.type === 'err' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {hasAnyAction && (
        <div className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/75 p-6">
          <div>
            <p className="font-mono text-xs font-bold text-crimson-600">
              {t('Admin Action Panel · การดำเนินการของเจ้าหน้าที่ศูนย์คุณภาพ', 'Admin Action Panel')}
            </p>
            <h2 className="mt-1 text-base font-bold text-navy-950">
              {canSchedFinal
                ? t('จัดคิวนำเสนอผลงาน & สร้างไฟล์ .ics (Step 4: Closed)', 'Schedule Presentation & .ics (Step 4)')
                : t('ยืนยันการนำเสนอเสร็จสิ้นและปิดโครงการ (Step 4: Closed)', 'Confirm Presentation Completed & Close Project')}
            </h2>
          </div>

          {canSchedFinal ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-bold text-navy-900">{t('วันที่นำเสนอ', 'Date')}</label>
                  <input
                    type="date"
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className={`mt-1 py-2 tabular-nums ${INPUT_CLASS}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900">{t('ช่วงเวลา', 'Time Slot')}</label>
                  <select
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className={`mt-1 block w-full py-2 ${SELECT_CLASS}`}
                  >
                    {PRESENTATION_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900">{t('สถานที่', 'Location')}</label>
                  <select
                    value={schedLoc}
                    onChange={(e) => setSchedLoc(e.target.value)}
                    className={`mt-1 block w-full py-2 ${SELECT_CLASS}`}
                  >
                    {PRESENTATION_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900">{t('รายละเอียดการนำเสนอ', 'Details')}</label>
                  <input
                    type="text"
                    value={schedNote}
                    onChange={(e) => setSchedNote(e.target.value)}
                    placeholder={t('รายละเอียดเพิ่มเติม...', 'Optional note...')}
                    className={`mt-1 py-2 ${INPUT_CLASS}`}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={handleAssignSchedule} className={BTN.primary}>
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {t(
                      'กำหนดวันนำเสนอ (.ics) & ปิดโครงการทันที',
                      'Schedule Presentation (.ics) & Close Project',
                    )}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="adminDetailCmt" className="block text-xs font-semibold text-slate-700">
                  {t('หมายเหตุ / ความเห็นจาก Admin', 'Admin Notes / Feedback')}
                </label>
                <textarea
                  id="adminDetailCmt"
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t(
                    'กรอกข้อเสนอแนะหรือบันทึกเพิ่มเติมสำหรับทีมพัฒนาคุณภาพ...',
                    'Enter feedback or notes for the quality team...',
                  )}
                  className={`mt-1.5 ${INPUT_CLASS} py-2`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {canClose && (
                  <button type="button" onClick={handleClose} className={BTN.emerald}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {t(
                        'ยืนยันการนำเสนอเสร็จสิ้น · ปิดโครงการขึ้นคลังผลงาน',
                        'Confirm Presentation Completed · Close Project',
                      )}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <ProjectDetailContent project={project} />

      <PageBackBottom />
    </div>
  );
}
