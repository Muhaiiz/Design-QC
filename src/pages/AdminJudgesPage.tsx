import { AlertCircle, CheckCircle2, Edit3, Plus, Power, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { UserAccount } from '../types/quality';
import { formatThaiDateTime } from '../utils/workflowEngine';

export function AdminJudgesPage() {
  const { accounts, projects, createAccount, updateAccount, toggleAccountActive } = useQuality();
  const { lang, t } = useLanguage();
  const judgeAccounts = accounts.filter((a) => a.role === 'judge');
  const defaultCommittee = t(
    'คณะกรรมการพัฒนาคุณภาพโรงพยาบาล',
    'Hospital Quality Development Committee',
  );

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [name, setName] = useState('');
  const [department, setDepartment] = useState(defaultCommittee);
  const [specialty, setSpecialty] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDepartment(defaultCommittee);
    setSpecialty('');
    setEmail('');
    setPhone('');
    setNotice(null);
    setShowForm(true);
  };

  const openEdit = (acc: UserAccount) => {
    setEditing(acc);
    setName(acc.name);
    setDepartment(acc.department);
    setSpecialty(acc.specialty ?? '');
    setEmail(acc.email);
    setPhone(acc.phone);
    setNotice(null);
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (editing) {
      if (!name.trim() || !email.trim()) {
        setNotice({
          type: 'err',
          text: t(
            'กรุณากรอกชื่อและอีเมลกรรมการให้ครบถ้วน',
            'Please enter both judge name and email.',
          ),
        });
        return;
      }
      const res = updateAccount({
        ...editing,
        name: name.trim(),
        department: department.trim() || defaultCommittee,
        specialty: specialty.trim() || undefined,
        email: email.trim(),
        phone: phone.trim() || '-',
      });
      if (res.ok) {
        setShowForm(false);
        setNotice({
          type: 'ok',
          text: t(
            `อัปเดตข้อมูลกรรมการ ${name.trim()} เรียบร้อยแล้ว`,
            `Judge ${name.trim()} has been updated.`,
          ),
        });
      }
      return;
    }

    const res = createAccount({
      name,
      role: 'judge',
      department: department.trim() || defaultCommittee,
      specialty,
      email,
      phone,
    });
    if (!res.ok) {
      setNotice({
        type: 'err',
        text: res.error || t('สร้างบัญชีกรรมการไม่สำเร็จ', 'Failed to create judge account'),
      });
      return;
    }
    setShowForm(false);
    setNotice({
      type: 'ok',
      text: t(`เพิ่มกรรมการ ${name.trim()} เรียบร้อยแล้ว`, `Added judge ${name.trim()}.`),
    });
  };

  const handleToggle = (acc: UserAccount) => {
    const res = toggleAccountActive(acc.id);
    if (!res.ok) {
      setNotice({
        type: 'err',
        text: res.error || t('เปลี่ยนสถานะไม่สำเร็จ', 'Failed to update status'),
      });
      return;
    }
    setNotice({
      type: 'ok',
      text: acc.active
        ? t(`ระงับสิทธิ์กรรมการ ${acc.name} แล้ว`, `Suspended judge ${acc.name}.`)
        : t(`เปิดใช้งานกรรมการ ${acc.name} แล้ว`, `Activated judge ${acc.name}.`),
    });
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t(
              `จัดการคณะกรรมการผู้ทรงคุณวุฒิ (Judge · ${judgeAccounts.length} ท่าน)`,
              `Expert Judges Management (Judge · ${judgeAccounts.length})`,
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'กำหนดรายชื่อกรรมการ ความเชี่ยวชาญเฉพาะด้าน (CQI / Lean / Innovation / R2R) และสถานะการใช้งาน',
              'Manage judge profiles, specialties (CQI / Lean / Innovation / R2R), and account status.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className={BTN.primary}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มกรรมการใหม่', 'Add New Judge')}</span>
        </button>
      </div>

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

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-navy-300 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-navy-950">
            {editing
              ? t(`แก้ไขข้อมูลกรรมการ: ${editing.name}`, `Edit Judge: ${editing.name}`)
              : t('เพิ่มบัญชีกรรมการ (Judge) ใหม่', 'Add New Judge Account')}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="jName" className="block text-xs font-semibold text-slate-700">
                {t('ชื่อ - นามสกุล / ตำแหน่งวิชาการ', 'Full Name / Academic Title')}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <input
                id="jName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder={t('เช่น นพ.วิชัย กิจการดี', 'e.g., Dr. Wichai Kitkandee')}
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="jSpecialty" className="block text-xs font-semibold text-slate-700">
                {t('ความเชี่ยวชาญเฉพาะด้าน (Specialty)', 'Specialty')}
              </label>
              <input
                id="jSpecialty"
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder={t(
                  'เช่น Lean Healthcare, Patient Safety, R2R',
                  'e.g., Lean Healthcare, Patient Safety, R2R',
                )}
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="jDept" className="block text-xs font-semibold text-slate-700">
                {t('สังกัดคณะกรรมการ', 'Committee Affiliation')}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <input
                id="jDept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="jEmail" className="block text-xs font-semibold text-slate-700">
                {t('อีเมล', 'Email')} <span className="text-rose-600">*</span>
              </label>
              <input
                id="jEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="judge@hospital.local"
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="jPhone" className="block text-xs font-semibold text-slate-700">
                {t('เบอร์ติดต่อ', 'Phone Number')}
              </label>
              <input
                id="jPhone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081-xxx-xxxx"
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={BTN.secondary}
            >
              {t('ยกเลิก', 'Cancel')}
            </button>
            <button
              type="submit"
              className={BTN.primary}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {editing ? t('บันทึกการแก้ไข', 'Save Changes') : t('เพิ่มกรรมการ', 'Add Judge')}
              </span>
            </button>
          </div>
        </form>
      )}

      <div className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-200/80 bg-navy-950 text-xs font-semibold text-white">
              <tr>
                <th className="px-4 py-3.5">{t('ชื่อกรรมการ', 'Judge Name')}</th>
                <th className="px-4 py-3.5">
                  {t('ความเชี่ยวชาญ / สังกัด', 'Specialty / Committee')}
                </th>
                <th className="px-4 py-3.5">{t('อีเมล / โทรศัพท์', 'Email / Phone')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">
                  {t('จำนวนความเห็นที่ให้', 'Reviews Given')}
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  {t('จัดการ', 'Actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {judgeAccounts.map((acc) => {
                const reviewCount = projects.reduce(
                  (total, p) => total + p.comments.filter((c) => c.authorId === acc.id).length,
                  0,
                );
                return (
                  <tr key={acc.id} className="transition-colors hover:bg-navy-50/60">
                    <td className="px-4 py-4">
                      <p className="font-bold text-navy-950">{acc.name}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {t('สร้างเมื่อ', 'Created')} {formatThaiDateTime(acc.createdAt, lang)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-navy-800">
                        {acc.specialty || t('ทั่วไป', 'General')}
                      </p>
                      <p className="text-xs text-slate-500">{acc.department}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p>{acc.email}</p>
                      <p className="font-mono tabular-nums">{acc.phone}</p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {t(`${reviewCount} รายการ`, `${reviewCount} reviews`)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium ${
                          acc.active
                            ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700'
                            : 'border-slate-200/80 bg-slate-100/70 text-slate-600'
                        }`}
                      >
                        {acc.active ? t('ปฏิบัติหน้าที่', 'Active') : t('ระงับชั่วคราว', 'Suspended')}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(acc)}
                          className={BTN.secondarySm}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('แก้ไข', 'Edit')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(acc)}
                          className={acc.active ? BTN.dangerSm : BTN.emeraldSoftSm}
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{acc.active ? t('ระงับ', 'Disable') : t('เปิดใช้', 'Enable')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <PageBackBottom />
    </div>
  );
}
