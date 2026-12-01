import { Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { TeamMemberDetail } from '../../types/quality';
import { BTN } from './uiTokens';

interface TeamMembersTableInputProps {
  members: TeamMemberDetail[];
  onChange: (next: TeamMemberDetail[]) => void;
}

export function createEmptyTeamMember(): TeamMemberDetail {
  return {
    fullName: '',
    employeeId: '',
    position: '',
    department: '',
  };
}

export function TeamMembersTableInput({ members, onChange }: TeamMembersTableInputProps) {
  const { t } = useLanguage();

  const handleFieldChange = (
    index: number,
    field: keyof TeamMemberDetail,
    value: string,
  ) => {
    const next = members.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item,
    );
    onChange(next);
  };

  const handleAddRow = () => {
    onChange([...members, createEmptyTeamMember()]);
  };

  const handleRemoveRow = (index: number) => {
    const next = members.filter((_, idx) => idx !== index);
    onChange(next.length > 0 ? next : [createEmptyTeamMember()]);
  };

  const cellInputClass =
    'w-full rounded-lg border border-navy-200/80 bg-white px-2.5 py-1.5 text-sm text-navy-950 placeholder:text-slate-400 transition-all focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-medium text-slate-800">
          {t('รายชื่อสมาชิกโครงการ', 'Project Members')} <span className="text-rose-600">*</span>
        </label>
        <button type="button" onClick={handleAddRow} className={BTN.secondarySm}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('เพิ่มสมาชิก', 'Add Member')}</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-navy-200/80 bg-white">
        <table className="min-w-[680px] w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-navy-200/80 bg-navy-50/70 text-xs font-semibold text-navy-900">
              <th className="w-14 px-3 py-2.5 text-center">{t('ลำดับ', 'No.')}</th>
              <th className="min-w-[180px] px-2.5 py-2.5">{t('ชื่อ-นามสกุล', 'Full Name')}</th>
              <th className="w-36 px-2.5 py-2.5">{t('รหัสบุคลากร', 'Staff ID')}</th>
              <th className="min-w-[150px] px-2.5 py-2.5">{t('ตำแหน่งในโครงการ', 'Project Role')}</th>
              <th className="min-w-[150px] px-2.5 py-2.5">{t('หน่วยงาน', 'Department')}</th>
              <th className="w-12 px-2 py-2.5 text-center">
                <span className="sr-only">{t('ลบ', 'Remove')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((member, idx) => (
              <tr key={idx} className="align-middle hover:bg-slate-50/50">
                <td className="px-3 py-2 text-center font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {idx + 1}
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={member.fullName}
                    onChange={(e) => handleFieldChange(idx, 'fullName', e.target.value)}
                    placeholder=""
                    aria-label={t(`ชื่อ-นามสกุล สมาชิกคนที่ ${idx + 1}`, `Member ${idx + 1} full name`)}
                    className={cellInputClass}
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={member.employeeId}
                    onChange={(e) => handleFieldChange(idx, 'employeeId', e.target.value)}
                    placeholder=""
                    aria-label={t(`รหัสบุคลากร สมาชิกคนที่ ${idx + 1}`, `Member ${idx + 1} staff ID`)}
                    className={`${cellInputClass} font-mono tabular-nums`}
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={member.position}
                    onChange={(e) => handleFieldChange(idx, 'position', e.target.value)}
                    placeholder=""
                    aria-label={t(`ตำแหน่งในโครงการ สมาชิกคนที่ ${idx + 1}`, `Member ${idx + 1} project role`)}
                    className={cellInputClass}
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={member.department}
                    onChange={(e) => handleFieldChange(idx, 'department', e.target.value)}
                    placeholder=""
                    aria-label={t(`หน่วยงาน สมาชิกคนที่ ${idx + 1}`, `Member ${idx + 1} department`)}
                    className={cellInputClass}
                  />
                </td>
                <td className="px-2 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
                    aria-label={t(`ลบสมาชิกคนที่ ${idx + 1}`, `Remove member ${idx + 1}`)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        {t(
          'ช่องที่ไม่มีข้อมูลสามารถเว้นว่างไว้ได้ (ระบุรายชื่อสมาชิกทุกคนในโครงการ อย่างน้อย 1 คน)',
          'Fields without data can be left blank (at least 1 project member full name is required).',
        )}
      </p>
    </div>
  );
}
