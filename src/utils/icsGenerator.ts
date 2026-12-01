import type { AppointmentSlot, QualityProject } from '../types/quality';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function parseTimeRange(timeSlot: string): {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
} {
  const matches = timeSlot.match(/(\d{1,2}):(\d{2})/g);
  if (matches && matches.length >= 2) {
    const [sh, sm] = matches[0].split(':').map(Number);
    const [eh, em] = matches[1].split(':').map(Number);
    return {
      startHour: Number.isFinite(sh) ? sh : 9,
      startMinute: Number.isFinite(sm) ? sm : 0,
      endHour: Number.isFinite(eh) ? eh : 9,
      endMinute: Number.isFinite(em) ? em : 30,
    };
  }
  if (matches && matches.length === 1) {
    const [sh, sm] = matches[0].split(':').map(Number);
    const totalEnd = (sh || 9) * 60 + (sm || 0) + 30;
    return {
      startHour: sh || 9,
      startMinute: sm || 0,
      endHour: Math.floor(totalEnd / 60) % 24,
      endMinute: totalEnd % 60,
    };
  }
  return { startHour: 9, startMinute: 0, endHour: 9, endMinute: 30 };
}

function formatLocalIcsStamp(dateStr: string, hour: number, minute: number): string {
  const cleanDate = dateStr.replace(/-/g, '').slice(0, 8);
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${cleanDate}T${hh}${mm}00`;
}

function formatUtcStamp(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}${mm}${dd}T${hh}${min}${ss}Z`;
}

export function buildAppointmentIcs(
  project: QualityProject,
  appointment: AppointmentSlot,
): string {
  const { startHour, startMinute, endHour, endMinute } = parseTimeRange(appointment.timeSlot);
  const dtStart = formatLocalIcsStamp(appointment.date, startHour, startMinute);
  const dtEnd = formatLocalIcsStamp(appointment.date, endHour, endMinute);
  const dtStamp = formatUtcStamp(new Date());

  const activityTitle =
    appointment.activityType === 'planning'
      ? `[Quality Center · Plan] นัดนำเสนอแผนโครงการ ${project.projectCode}`
      : `[Quality Center · Final] นัดนำเสนอผลงานรอบสุดท้าย ${project.projectCode}`;

  const descLines = [
    `รหัสโครงการ: ${project.projectCode}`,
    `ชื่อผลงาน: ${project.title}`,
    `ประเภท: ${project.category}`,
    `หน่วยงาน: ${project.department}`,
    `ผู้รับผิดชอบหลัก: ${project.ownerName}`,
    `จัดสรรนัดหมายโดย: ${appointment.scheduledBy}`,
    appointment.note ? `หมายเหตุ: ${appointment.note}` : '',
  ].filter(Boolean);

  const uid = `${appointment.id}-${project.projectCode}@quality-center.hospital.local`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hospital Quality Center//PDCA Scheduling//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Bangkok',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:ICT',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Asia/Bangkok:${dtStart}`,
    `DTEND;TZID=Asia/Bangkok:${dtEnd}`,
    `SUMMARY:${escapeIcsText(activityTitle)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    `LOCATION:${escapeIcsText(appointment.location)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadAppointmentIcs(
  project: QualityProject,
  appointment: AppointmentSlot,
): void {
  if (typeof window === 'undefined') return;
  const icsContent = buildAppointmentIcs(project, appointment);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stage = appointment.activityType === 'planning' ? 'plan' : 'final';
  link.href = url;
  link.download = `${project.projectCode.toLowerCase()}-${stage}-schedule.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
