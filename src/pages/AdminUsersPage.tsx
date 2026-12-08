import { AlertCircle, CheckCircle2, Edit3, Plus, Power, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { UserAccount, UserRole } from '../types/quality';
import { HOSPITAL_DEPARTMENTS, formatThaiDateTime } from '../utils/workflowEngine';

export function AdminUsersPage({ embedded = false }: { embedded?: boolean }) {
  const { currentUser, accounts, projects, createAccount, updateAccount, toggleAccountActive } =
    useQuality();
  const { lang, t } = useLanguage();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const filteredAccounts =
    roleFilter === 'all' ? accounts : accounts.filter((a) => a.role === roleFilter);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [department, setDepartment] = useState(HOSPITAL_DEPARTMENTS[0]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openCreate = () => {
    setEditing(null);
    setEmployeeId('');
    setName('');
    setRole('user');
    setDepartment(HOSPITAL_DEPARTMENTS[0]);
    setEmail('');
    setPhone('');
    setSpecialty('');
    setNotice(null);
    setShowForm(true);
  };

  const openEdit = (acc: UserAccount) => {
    setEditing(acc);
    setEmployeeId(acc.employeeId ?? '');
    setName(acc.name);
    setRole(acc.role);
    setDepartment(acc.department);
    setEmail(acc.email);
    setPhone(acc.phone);
    setSpecialty(acc.specialty ?? '');
    setNotice(null);
    setShowForm(true);
  };

  const handleRoleChange = (acc: UserAccount, nextRole: UserRole) => {
    setNotice(null);
    if (currentUser && currentUser.id === acc.id && nextRole !== acc.role) {
      setNotice({
        type: 'err',
        text: t('ไม่สามารถเปลี่ยนบทบาทของบัญชีที่กำลังใช้งานอยู่ได้', 'Cannot change the role of the currently signed-in account.'),
      });
      return;
    }
    const res = updateAccount({ ...acc, role: nextRole });
    if (res.ok) {
      setNotice({
        type: 'ok',
        text: t(
          `เปลี่ยนบทบาทของ ${acc.name} เป็น ${nextRole.toUpperCase()} เรียบร้อยแล้ว`,
          `Updated ${acc.name}'s role to ${nextRole.toUpperCase()}.`,
        ),
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (editing) {
      if (!name.trim() || !email.trim()) {
        setNotice({
          type: 'err',
          text: t('กรุณากรอกชื่อและอีเมลให้ครบถ้วน', 'Please enter both name and email.'),
        });
        return;
      }
      if (currentUser && currentUser.id === editing.id && role !== editing.role) {
        setNotice({
          type: 'err',
          text: t('ไม่สามารถเปลี่ยนบทบาทของบัญชีที่กำลังใช้งานอยู่ได้', 'Cannot change your own active role.'),
        });
        return;
      }
      const res = updateAccount({
        ...editing,
        employeeId: employeeId.trim() || undefined,
        name: name.trim(),
        role,
        department,
        email: email.trim(),
        phone: phone.trim() || '-',
        specialty: role === 'judge' ? specialty.trim() || undefined : undefined,
      });
      if (res.ok) {
        setShowForm(false);
        setNotice({
          type: 'ok',
          text: t(
            `อัปเดตข้อมูลบัญชี ${name.trim()} เรียบร้อยแล้ว`,
            `Account ${name.trim()} has been updated.`,
          ),
        });
      }
      return;
    }

    const res = createAccount({
      employeeId: employeeId.trim() || undefined,
      name,
      role,
      department,
      email,
      phone,
      specialty: role === 'judge' ? specialty.trim() || undefined : undefined,
    });
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('สร้างบัญชีไม่สำเร็จ', 'Failed to create account') });
      return;
    }
    setShowForm(false);
    setNotice({
      type: 'ok',
      text: t(
        `เพิ่มบัญชี ${name.trim()} (${role.toUpperCase()}) เรียบร้อยแล้ว`,
        `Added account ${name.trim()} (${role.toUpperCase()}).`,
      ),
    });
  };

  const handleToggle = (acc: UserAccount) => {
    const res = toggleAccountActive(acc.id);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('เปลี่ยนสถานะไม่สำเร็จ', 'Failed to update status') });
      return;
    }
    setNotice({
      type: 'ok',
      text: acc.active
        ? t(`ระงับการใช้งานบัญชี ${acc.name} แล้ว`, `Deactivated account ${acc.name}.`)
        : t(`เปิดใช้งานบัญชี ${acc.name} แล้ว`, `Activated account ${acc.name}.`),
    });
  };

  const departmentOptions = HOSPITAL_DEPARTMENTS.includes(department)
    ? HOSPITAL_DEPARTMENTS
    : [department, ...HOSPITAL_DEPARTMENTS];

  return (
    <div className="space-y-6">
      {!embedded ? (
        <>
          <PageBackTop />

          <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold text-crimson-600">
                {t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
                {t(
                  `จัดการบัญชีผู้ใช้และบทบาท (${accounts.length} บัญชี)`,
                  `Manage Accounts & Roles (${accounts.length})`,
                )}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {t(
                  'เพิ่ม แก้ไขหน่วยงาน เปลี่ยนบทบาท (User / Admin / Working Team) หรือระงับสิทธิ์การเข้าใช้งาน',
                  'Add, edit departments, change roles (User / Admin / Working Team), or toggle access.',
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={openCreate}
              className={BTN.primary}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>{t('เพิ่มบัญชีผู้ใช้ใหม่', 'Add New User')}</span>
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-navy-950">
            {t(`บัญชีผู้ใช้ทั้งหมด (${accounts.length} บัญชี)`, `All Accounts (${accounts.length})`)}
          </p>
          <button type="button" onClick={openCreate} className={BTN.primarySm}>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('เพิ่มบัญชีผู้ใช้ใหม่', 'Add New User')}</span>
          </button>
        </div>
      )}

      {/* Role Filter Pills */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-navy-200/80 bg-navy-100/70 p-1">
        {(['all', 'user', 'admin', 'judge'] as const).map((r) => {
          const active = roleFilter === r;
          const count = r === 'all' ? accounts.length : accounts.filter((a) => a.role === r).length;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'text-navy-800 hover:text-navy-950'
              }`}
            >
              {r === 'all' ? t('ทั้งหมด', 'All') : r.toUpperCase()} ({count})
            </button>
          );
        })}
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
          className="space-y-4 rounded-2xl border border-navy-300 bg-white p-6"
        >
          <h2 className="text-base font-bold text-navy-950">
            {editing
              ? t(`แก้ไขข้อมูลผู้ใช้: ${editing.name}`, `Edit User: ${editing.name}`)
              : t('เพิ่มบัญชีผู้ใช้ใหม่', 'Add New Account')}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="uEmpId" className="block text-xs font-semibold text-slate-700">
                {t('รหัสประจำตัว (6 หลัก)', 'ID Code (6 digits)')}
              </label>
              <input
                id="uEmpId"
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder={t('เช่น 100001 (เว้นว่างเพื่อสร้างอัตโนมัติ)', 'e.g., 100001 (auto if blank)')}
                className={`mt-1.5 ${INPUT_CLASS} py-2 font-mono`}
              />
            </div>

            <div>
              <label htmlFor="uName" className="block text-xs font-semibold text-slate-700">
                {t('ชื่อ - นามสกุล / ตำแหน่ง', 'Full Name / Position')}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <input
                id="uName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder={t('เช่น พว.สุภาภรณ์ ใจดี', 'e.g., RN Supaporn Jaidee')}
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="uRole" className="block text-xs font-semibold text-slate-700">
                {t('บทบาท (Role)', 'Role')} <span className="text-rose-600">*</span>
              </label>
              <select
                id="uRole"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={`mt-1.5 block w-full ${SELECT_CLASS} py-2`}
              >
                <option value="user">User ({t('ผู้ส่งผลงาน', 'Submitter')})</option>
                <option value="admin">Admin ({t('ผู้ดูแลระบบ', 'Administrator')})</option>
                <option value="judge">Judge ({t('กรรมการ', 'Judge')})</option>
              </select>
            </div>

            <div>
              <label htmlFor="uDept" className="block text-xs font-semibold text-slate-700">
                {t('หน่วยงาน / หอผู้ป่วย', 'Department / Ward')}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <select
                id="uDept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={`mt-1.5 block w-full ${SELECT_CLASS} py-2`}
              >
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="uEmail" className="block text-xs font-semibold text-slate-700">
                {t('อีเมล', 'Email')} <span className="text-rose-600">*</span>
              </label>
              <input
                id="uEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@hospital.local"
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            <div>
              <label htmlFor="uPhone" className="block text-xs font-semibold text-slate-700">
                {t('เบอร์ติดต่อ', 'Phone Number')}
              </label>
              <input
                id="uPhone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081-xxx-xxxx"
                className={`mt-1.5 ${INPUT_CLASS} py-2`}
              />
            </div>

            {role === 'judge' && (
              <div>
                <label htmlFor="uSpecialty" className="block text-xs font-semibold text-slate-700">
                  {t('ความเชี่ยวชาญ (สำหรับกรรมการ)', 'Specialty (Judge)')}
                </label>
                <input
                  id="uSpecialty"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder={t('เช่น Clinical CQI & Patient Safety', 'e.g., Clinical CQI & Patient Safety')}
                  className={`mt-1.5 ${INPUT_CLASS} py-2`}
                />
              </div>
            )}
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
                {editing ? t('บันทึกการแก้ไข', 'Save Changes') : t('สร้างบัญชีผู้ใช้', 'Create User')}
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
                <th className="px-4 py-3.5">{t('ชื่อผู้ใช้งาน', 'User Name')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('บทบาท (Role)', 'Role')}</th>
                <th className="px-4 py-3.5">{t('หน่วยงาน', 'Department')}</th>
                <th className="px-4 py-3.5">{t('อีเมล / โทรศัพท์', 'Email / Phone')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('จำนวนผลงาน', 'Projects')}</th>
                <th className="px-4 py-3.5 whitespace-nowrap">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  {t('จัดการ', 'Actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {filteredAccounts.map((acc) => {
                const ownedCount = projects.filter((p) => p.ownerUserId === acc.id).length;
                const isSelf = Boolean(currentUser && currentUser.id === acc.id);
                return (
                  <tr key={acc.id} className="transition-colors hover:bg-navy-50/60">
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-navy-950">{acc.name}</p>
                        {acc.employeeId && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                            {acc.employeeId}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {acc.username ?? acc.email.split('@')[0]} · {t('สร้างเมื่อ', 'Created')}{' '}
                        {formatThaiDateTime(acc.createdAt, lang)}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <select
                        value={acc.role}
                        disabled={isSelf}
                        aria-label={t(`เปลี่ยนบทบาทของ ${acc.name}`, `Change role for ${acc.name}`)}
                        onChange={(e) => handleRoleChange(acc, e.target.value as UserRole)}
                        className="rounded-lg border border-navy-200 bg-white px-2.5 py-1 text-xs font-bold text-navy-900 focus:border-navy-800 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        <option value="user">USER</option>
                        <option value="admin">ADMIN</option>
                        <option value="judge">JUDGE</option>
                      </select>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <p>{acc.department}</p>
                      {acc.specialty && (
                        <p className="mt-0.5 text-xs text-crimson-600">{acc.specialty}</p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p>{acc.email}</p>
                      <p className="font-mono tabular-nums">{acc.phone}</p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {t(`${ownedCount} โครงการ`, `${ownedCount} projects`)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium ${
                          acc.active
                            ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700'
                            : 'border-slate-200/80 bg-slate-100/70 text-slate-600'
                        }`}
                      >
                        {acc.active ? t('ใช้งานปกติ', 'Active') : t('ระงับการใช้งาน', 'Inactive')}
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
