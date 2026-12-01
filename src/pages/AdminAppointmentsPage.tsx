import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { QualityProject } from '../types/quality';
import { downloadAppointmentIcs } from '../utils/icsGenerator';
import {
  PRESENTATION_LOCATIONS,
  PRESENTATION_TIME_SLOTS,
  canAdminCloseProject,
  canAdminScheduleFinal,
  formatThaiDate,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

export function AdminAppointmentsPage() {
  const navigate = useNavigate();
  const {
    projects,
    scheduleSlots,
    adminAssignFinalAppointment,
    adminCloseProject,
    addScheduleSlot,
    deleteScheduleSlot,
  } = useQuality();
  const { lang, t } = useLanguage();
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [newDate, setNewDate] = useState(defaultDate);
  const [newTimeSlot, setNewTimeSlot] = useState(PRESENTATION_TIME_SLOTS[0]);
  const [newLocation, setNewLocation] = useState(PRESENTATION_LOCATIONS[0]);
  const [newCapacity, setNewCapacity] = useState(3);
  const [newNote, setNewNote] = useState('');

  const [assignDateById, setAssignDateById] = useState<Record<string, string>>({});
  const [assignTimeById, setAssignTimeById] = useState<Record<string, string>>({});
  const [assignLocById, setAssignLocById] = useState<Record<string, string>>({});
  const [assignNoteById, setAssignNoteById] = useState<Record<string, string>>({});

  const pendingFinalAssign = sortQueueOldestFirst(projects.filter(canAdminScheduleFinal));

  const finalList = projects
    .filter((p) => p.finalAppointment !== null)
    .sort((a, b) =>
      (a.finalAppointment?.date ?? '').localeCompare(b.finalAppointment?.date ?? ''),
    );

  const activeSlots = scheduleSlots
    .filter((s) => s.activityType === 'final')
    .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`));

  const getBookedProjectsForSlot = (slotId: string) =>
    projects.filter((p) => p.finalAppointment?.scheduleSlotId === slotId);

  const handleAssignAppointment = (project: QualityProject) => {
    setErrorMsg('');
    setFeedback('');
    const date = assignDateById[project.id] || defaultDate;
    const timeSlot = assignTimeById[project.id] || PRESENTATION_TIME_SLOTS[0];
    const location = assignLocById[project.id] || PRESENTATION_LOCATIONS[0];
    const note = assignNoteById[project.id] || '';

    const res = adminAssignFinalAppointment(project.id, { date, timeSlot, location, note });
    if (!res.ok || !res.data) {
      setErrorMsg(res.error || t('ไม่สามารถจัดคิวนำเสนอได้', 'Unable to assign schedule.'));
      return;
    }

    if (res.data.finalAppointment) {
      downloadAppointmentIcs(res.data, res.data.finalAppointment);
    }

    setFeedback(
      t(
        `กำหนดวัน-เวลานำเสนอให้ ${project.projectCode} พร้อมสร้างไฟล์ .ics และปิดโครงการ (Closed) นำขึ้นคลังผลงานอัตโนมัติเรียบร้อยแล้ว`,
        `Scheduled presentation (.ics) for ${project.projectCode} and automatically Closed the project.`,
      ),
    );
  };

  const handleAddSlot = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedback('');
    const res = addScheduleSlot({
      activityType: 'final',
      date: newDate,
      timeSlot: newTimeSlot,
      location: newLocation,
      capacity: newCapacity,
      note: newNote,
    });
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถเพิ่มตารางนัดหมายได้', 'Unable to add schedule slot.'));
      return;
    }
    setNewNote('');
    setShowAddForm(false);
    setFeedback(t('เพิ่มรอบตารางนัดหมายนำเสนอเรียบร้อยแล้ว', 'Schedule slot added successfully.'));
  };

  const handleDeleteSlot = (slotId: string) => {
    setErrorMsg('');
    setFeedback('');
    const res = deleteScheduleSlot(slotId);
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถลบรอบนัดหมายได้', 'Unable to delete schedule slot.'));
      return;
    }
    setFeedback(t('ลบรอบนัดหมายเรียบร้อยแล้ว', 'Schedule slot removed.'));
  };

  const handleConfirmPresentationAndClose = (projectId: string, projectCode: string) => {
    setErrorMsg('');
    const res = adminCloseProject(
      projectId,
      t(
        'Admin ยืนยันว่าการนำเสนอผลงานเสร็จสิ้นสมบูรณ์ ปิดโครงการ นำผลงานขึ้นคลังและอัปเดตเหรียญระดับขั้น',
        'Admin confirmed presentation completion; project closed and published to Repository.',
      ),
    );
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถปิดโครงการได้', 'Unable to close project.'));
      return;
    }
    setFeedback(
      t(
        `ยืนยันการนำเสนอเสร็จสิ้น · ปิดโครงการ ${projectCode} (Closed) นำผลงานขึ้นคลังผลงานและอัปเดตเหรียญระดับขั้นอัตโนมัติแล้ว`,
        `Confirmed presentation completed — ${projectCode} closed and published to Repository.`,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('Step 4: Closed · จัดคิวนำเสนอผลงาน (.ics) และปิดโครงการอัตโนมัติ', 'Step 4: Closed · Presentation Scheduling (.ics) & Auto-Closure')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('จัดการคิวนำเสนอผลงานฉบับสุดท้ายและปิดโครงการ', 'Final Presentation Schedule & Project Closure')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'เมื่อกำหนดวัน-เวลานำเสนอแล้ว ระบบจะส่งแจ้งเตือน User & Judge พร้อมไฟล์ปฏิทิน .ics และเปลี่ยนสถานะเป็นปิดโครงการ (Closed) ขึ้นคลังผลงานทันที',
              'Scheduling a presentation notifies User & Judge with an .ics file and automatically closes the project.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setErrorMsg('');
          }}
          className={BTN.secondary}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มรอบตารางกลาง', 'Add Master Slot')}</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-emerald-900">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-sm font-semibold text-crimson-800">
          {errorMsg}
        </div>
      )}

      {/* Projects Awaiting Final Presentation Schedule Assignment */}
      <div className={`${CARD_CLASS} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div>
            <p className="font-mono text-[11px] font-bold text-crimson-600">
              STEP 4: CLOSED · READY FOR SCHEDULING
            </p>
            <h2 className="text-base font-bold text-navy-950">
              {t(
                `โครงการเอกสารครบถ้วน · รอ Admin กำหนดวันและเวลานำเสนอ (${pendingFinalAssign.length})`,
                `Verified Projects Awaiting Presentation Schedule (${pendingFinalAssign.length})`,
              )}
            </h2>
          </div>
        </div>

        {pendingFinalAssign.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            {t(
              'ไม่มีโครงการรอจัดคิวนำเสนอในขณะนี้ (โครงการจะแสดงเมื่อ Admin ยืนยันความครบถ้วนของเอกสารในขั้น CLOSED)',
              'No projects awaiting presentation scheduling right now.',
            )}
          </p>
        ) : (
          <div className="space-y-4">
            {pendingFinalAssign.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-navy-200 bg-navy-50/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                        {p.projectCode}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="mt-1 text-sm font-bold text-navy-950">{p.title}</p>
                    <p className="text-xs text-slate-600">
                      {p.department} · User: {p.ownerName}
                      {p.assignedJudgeName ? ` · Judge: ${p.assignedJudgeName}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/projects/${p.id}`)}
                    className={BTN.secondarySm}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ดูรายละเอียด', 'View')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-bold text-navy-900">
                      {t('วันที่นำเสนอ', 'Date')}
                    </label>
                    <input
                      type="date"
                      value={assignDateById[p.id] || defaultDate}
                      onChange={(e) =>
                        setAssignDateById((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className={`mt-1 py-2 tabular-nums ${INPUT_CLASS}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-navy-900">
                      {t('ช่วงเวลา', 'Time Slot')}
                    </label>
                    <select
                      value={assignTimeById[p.id] || PRESENTATION_TIME_SLOTS[0]}
                      onChange={(e) =>
                        setAssignTimeById((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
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
                    <label className="block text-[11px] font-bold text-navy-900">
                      {t('สถานที่ / ห้องประชุม', 'Location')}
                    </label>
                    <select
                      value={assignLocById[p.id] || PRESENTATION_LOCATIONS[0]}
                      onChange={(e) =>
                        setAssignLocById((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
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
                    <label className="block text-[11px] font-bold text-navy-900">
                      {t('รายละเอียดเพิ่มเติม', 'Details / Note')}
                    </label>
                    <input
                      type="text"
                      value={assignNoteById[p.id] ?? ''}
                      onChange={(e) =>
                        setAssignNoteById((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder={t('รายละเอียดการนำเสนอ...', 'Optional presentation details...')}
                      className={`mt-1 py-2 ${INPUT_CLASS}`}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleAssignAppointment(p)}
                    className={BTN.primary}
                  >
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
            ))}
          </div>
        )}
      </div>

      {/* Add Schedule Slot Form */}
      {showAddForm && (
        <form onSubmit={handleAddSlot} className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
          <div className="flex items-center justify-between border-b border-navy-100 pb-3">
            <h2 className="text-sm font-bold text-navy-950">
              {t('เพิ่มรอบตารางกลางสำหรับการนำเสนอผลงาน (Step 4)', 'New Presentation Schedule Slot')}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-navy-950"
            >
              {t('ยกเลิก', 'Cancel')}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-bold text-navy-900">{t('วันที่', 'Date')}</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900">{t('ช่วงเวลา', 'Time Slot')}</label>
              <select
                value={newTimeSlot}
                onChange={(e) => setNewTimeSlot(e.target.value)}
                className={`mt-1.5 block w-full tabular-nums ${SELECT_CLASS}`}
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
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className={`mt-1.5 block w-full ${SELECT_CLASS}`}
              >
                {PRESENTATION_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900">{t('รับจำนวน', 'Capacity')}</label>
              <input
                type="number"
                min={1}
                max={50}
                value={newCapacity}
                onChange={(e) => setNewCapacity(Math.max(1, Number(e.target.value) || 1))}
                required
                className={`mt-1.5 font-mono tabular-nums ${INPUT_CLASS}`}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-bold text-navy-900">{t('หมายเหตุ', 'Note')}</label>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>
            <button type="submit" className={BTN.primary}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('บันทึกรอบนัดหมาย', 'Save Slot')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Scheduled Final Presentations Table + Confirm Presentation Completed */}
      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="border-b border-crimson-700 bg-crimson-600 px-5 py-3.5 text-white">
          <p className="font-mono text-xs font-bold text-white">
            Step 4 Presentations ·{' '}
            {t(
              'กำหนดการนำเสนอผลงาน (หลังนำเสนอเสร็จ Admin กดยืนยันเพื่อปิดโครงการ)',
              'Scheduled Presentations (Confirm completion after presentation to close)',
            )}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-200/70 bg-navy-50/70 text-xs font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">{t('รหัส', 'Code')}</th>
                <th className="px-4 py-3">{t('ชื่อผลงาน / ผู้เข้าร่วมนำเสนอ', 'Project / Participants')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('วันที่ / เวลานัด', 'Date / Time')}</th>
                <th className="px-4 py-3">{t('สถานที่', 'Location')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t('สถานะปัจจุบัน', 'Status')}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{t('การดำเนินการ', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {finalList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {t('ยังไม่มีรายการกำหนดการนำเสนอผลงานในระบบ', 'No scheduled presentations yet.')}
                  </td>
                </tr>
              ) : (
                finalList.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {p.projectCode}
                    </td>
                    <td className="max-w-xs px-4 py-4">
                      <p className="line-clamp-1 font-semibold text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.department} · User: {p.ownerName}
                        {p.assignedJudgeName ? ` · Judge: ${p.assignedJudgeName}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      <p className="font-semibold">{formatThaiDate(p.finalAppointment!.date, lang)}</p>
                      <p className="text-slate-500">{p.finalAppointment!.timeSlot}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-700">{p.finalAppointment!.location}</td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => downloadAppointmentIcs(p, p.finalAppointment!)}
                          className={BTN.secondarySm}
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                          <span>.ics</span>
                        </button>
                        {canAdminCloseProject(p) && (
                          <button
                            type="button"
                            onClick={() => handleConfirmPresentationAndClose(p.id, p.projectCode)}
                            className={BTN.emeraldSm}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {t('ยืนยันนำเสนอเสร็จสิ้น & ปิดโครงการ', 'Confirm Presented & Close')}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${p.id}`)}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('ดูโครงการ', 'View')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Master Published Schedule Slots */}
      {activeSlots.length > 0 && (
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
            <h2 className="text-sm font-bold text-navy-950">
              {t('รอบตารางกลางของศูนย์คุณภาพ', 'Master Presentation Schedule Slots')}
            </h2>
            <span className="rounded-full bg-navy-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-navy-700">
              {t(`${activeSlots.length} รอบ`, `${activeSlots.length} slot(s)`)}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeSlots.map((slot) => {
              const bookedProjects = getBookedProjectsForSlot(slot.id);
              const capacity = slot.capacity ?? 1;
              return (
                <div
                  key={slot.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-navy-200/80 bg-navy-50/35 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy-950 tabular-nums">
                        {formatThaiDate(slot.date, lang)}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-navy-800 ring-1 ring-navy-200 tabular-nums">
                        {bookedProjects.length}/{capacity}
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-navy-800 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                      {slot.timeSlot}
                    </p>
                    <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-500" aria-hidden="true" />
                      <span>{slot.location}</span>
                    </p>
                  </div>
                  {bookedProjects.length === 0 && (
                    <div className="flex justify-end border-t border-navy-100/70 pt-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-crimson-700 hover:bg-crimson-50"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>{t('ลบรอบนี้', 'Delete')}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
