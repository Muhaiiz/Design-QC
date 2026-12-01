import { CalendarClock, CalendarPlus, Clock, Eye, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { downloadAppointmentIcs } from '../utils/icsGenerator';
import { canAdminScheduleFinal, formatThaiDate } from '../utils/workflowEngine';

export function UserAppointmentsPage() {
  const navigate = useNavigate();
  const { currentUser, projects, scheduleSlots } = useQuality();
  const { lang, t } = useLanguage();

  const myProjects = useMemo(
    () => (currentUser ? projects.filter((p) => p.ownerUserId === currentUser.id) : []),
    [projects, currentUser],
  );

  const myBookedProjects = useMemo(
    () => myProjects.filter((p) => p.finalAppointment !== null),
    [myProjects],
  );

  const awaitingAdminScheduleProjects = useMemo(
    () => myProjects.filter(canAdminScheduleFinal),
    [myProjects],
  );

  const filteredSlots = useMemo(
    () =>
      scheduleSlots
        .filter((s) => s.activityType === 'final')
        .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`)),
    [scheduleSlots],
  );

  const getBookedProjects = (slotId: string) =>
    projects.filter((p) => p.finalAppointment?.scheduleSlotId === slotId);

  return (
    <div className="space-y-6">
      <div className="border-b border-navy-200/70 pb-5">
        <p className="text-xs font-bold text-crimson-600">
          {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace (User)')} ·{' '}
          {currentUser?.department}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('กำหนดการนำเสนอผลงาน (Step 4: Closed)', 'Presentation Schedules (Step 4: Closed)')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ตรวจสอบกำหนดการนำเสนอผลงานฉบับสุดท้ายที่ Admin จัดสรร พร้อมดาวน์โหลดไฟล์ปฏิทิน (.ics)',
            'View presentation schedules assigned by Admin and download .ics calendar files.',
          )}
        </p>
      </div>

      {/* Awaiting Admin Schedule Callout */}
      {awaitingAdminScheduleProjects.length > 0 && (
        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 via-white to-white p-4 sm:p-5">
          <p className="text-xs font-bold text-amber-800">
            {t(
              `โครงการของคุณที่ตรวจเอกสารครบถ้วนแล้ว · รอ Admin กำหนดวันนำเสนอ (${awaitingAdminScheduleProjects.length} โครงการ)`,
              `Your Verified Projects Awaiting Presentation Scheduling (${awaitingAdminScheduleProjects.length})`,
            )}
          </p>
          <div className="mt-3 space-y-2.5">
            {awaitingAdminScheduleProjects.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-navy-200/70 bg-white px-4 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                      {p.projectCode}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-sm font-bold text-navy-950">{p.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/user/projects/${p.id}`)}
                  className={BTN.secondarySm}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ดูรายละเอียด', 'View Details')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Booked Appointments */}
      <div className={`${CARD_CLASS} p-5`}>
        <div className="flex items-center gap-2 border-b border-navy-100 pb-3">
          <CalendarClock className="h-4 w-4 text-crimson-600" aria-hidden="true" />
          <h2 className="text-sm font-bold text-navy-950">
            {t('นัดหมายนำเสนอผลงานของฉัน', 'My Presentation Appointments')}
          </h2>
        </div>

        {myBookedProjects.length === 0 ? (
          <p className="pt-4 text-xs text-slate-500">
            {t(
              'คุณยังไม่มีรายการนัดหมายนำเสนอผลงานในขณะนี้ (Admin จะกำหนดเมื่อเอกสารฉบับสุดท้ายครบถ้วน)',
              'You have no scheduled presentations yet.',
            )}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {myBookedProjects.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-navy-200/70 bg-navy-50/35 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-crimson-700">
                      {p.projectCode}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-sm font-bold text-navy-950">{p.title}</p>
                  {p.finalAppointment && (
                    <p className="text-xs text-slate-700 tabular-nums">
                      <strong className="text-crimson-700">
                        {t('วันนำเสนอ:', 'Presentation:')}
                      </strong>{' '}
                      {formatThaiDate(p.finalAppointment.date, lang)} ·{' '}
                      {p.finalAppointment.timeSlot} ({p.finalAppointment.location})
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {p.finalAppointment && (
                    <button
                      type="button"
                      onClick={() => downloadAppointmentIcs(p, p.finalAppointment!)}
                      className={BTN.secondarySm}
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                      <span>{t('ปฏิทิน .ics', 'Calendar .ics')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/user/projects/${p.id}`)}
                    className={BTN.secondarySm}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('รายละเอียด', 'Details')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Published Schedule Slots */}
      <div className={`${CARD_CLASS} p-5`}>
        <div className="border-b border-navy-100 pb-4">
          <h2 className="text-sm font-bold text-navy-950">
            {t('รอบตารางนำเสนอผลงานที่ศูนย์คุณภาพเปิดรับ', 'Available Presentation Slots (from Admin)')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {t(
              'อัปเดตตามรอบตารางการนำเสนอในขั้น CLOSED ที่ Admin กำหนดในระบบ',
              'Synced with presentation slots configured by Admin.',
            )}
          </p>
        </div>

        {filteredSlots.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            {t('ยังไม่มีรอบตารางกลางที่เปิดแสดง', 'No master schedule slots published yet.')}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredSlots.map((slot) => {
              const bookedProjects = getBookedProjects(slot.id);
              const capacity = slot.capacity ?? 1;
              const isFull = bookedProjects.length >= capacity;
              const myProjectBooked = bookedProjects.find(
                (p) => currentUser && p.ownerUserId === currentUser.id,
              );
              return (
                <div
                  key={slot.id}
                  className={`rounded-xl border p-4 ${
                    myProjectBooked
                      ? 'border-navy-900 bg-navy-50/70'
                      : isFull
                        ? 'border-slate-200 bg-slate-50/70'
                        : 'border-emerald-200/90 bg-emerald-50/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-950 tabular-nums">
                      {formatThaiDate(slot.date, lang)}
                    </span>
                    {myProjectBooked ? (
                      <span className="rounded-full bg-navy-900 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                        {t(
                          `ของฉัน (${bookedProjects.length}/${capacity})`,
                          `Mine (${bookedProjects.length}/${capacity})`,
                        )}
                      </span>
                    ) : isFull ? (
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 tabular-nums">
                        {t(`เต็ม ${bookedProjects.length}/${capacity}`, `Full ${bookedProjects.length}/${capacity}`)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                        {t(`ว่าง ${bookedProjects.length}/${capacity}`, `Open ${bookedProjects.length}/${capacity}`)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-navy-800 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                    {slot.timeSlot}
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-500" aria-hidden="true" />
                    <span>{slot.location}</span>
                  </p>
                  {slot.note && <p className="mt-1.5 text-[11px] text-slate-500">{slot.note}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
