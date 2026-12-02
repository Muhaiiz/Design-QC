import { AlertCircle, CheckCircle2, Plus, Search, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { HOSPITAL_DEPARTMENTS } from '../utils/workflowEngine';

export function AdminWorkingTeamPage() {
  const { t } = useLanguage();
  const { projects, accounts, createAccount, updateAccount, toggleAccountActive } = useQuality();

  const [memberSearch, setMemberSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addMode, setAddMode] = useState<'existing' | 'new'>('existing');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState<string>(HOSPITAL_DEPARTMENTS[0]);
  const [specialty, setSpecialty] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const workingTeamMembers = accounts.filter((a) => a.role === 'judge');
  const availableUsers = accounts.filter((a) => a.role === 'user' && a.active);
  const filteredMembers = workingTeamMembers.filter((m) => {
    if (deptFilter !== 'all' && m.department !== deptFilter) return false;
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.department.toLowerCase().includes(q) ||
      (m.specialty ?? '').toLowerCase().includes(q)
    );
  });

  const resetForm = () => {
    setSelectedUserId('');
    setName('');
    setDepartment(HOSPITAL_DEPARTMENTS[0]);
    setSpecialty('');
    setEmail('');
    setPhone('');
  };

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (addMode === 'existing') {
      const targetUser = availableUsers.find((u) => u.id === selectedUserId);
      if (!targetUser) {
        setNotice({
          type: 'err',
          text: t('กรุณาเลือกผู้ใช้ที่ต้องการเพิ่มเป็น Working Team', 'Please select a user.'),
        });
        return;
      }
      const res = updateAccount({
        ...targetUser,
        role: 'judge',
        specialty: specialty.trim() || targetUser.specialty,
      });
      if (!res.ok) {
        setNotice({
          type: 'err',
          text: res.error || t('เพิ่มสมาชิก Working Team ไม่สำเร็จ', 'Failed to add member.'),
        });
        return;
      }
      setNotice({
        type: 'ok',
        text: t(
          `ตั้งค่า ${targetUser.name} เป็น Working Team เรียบร้อยแล้ว`,
          `Promoted ${targetUser.name} to Working Team.`,
        ),
      });
      resetForm();
      setShowAddForm(false);
      return;
    }

    const res = createAccount({
      name: name.trim(),
      role: 'judge',
      department,
      email: email.trim(),
      phone: phone.trim(),
      specialty: specialty.trim() || undefined,
    });
    if (!res.ok) {
      setNotice({
        type: 'err',
        text: res.error || t('เพิ่มสมาชิก Working Team ไม่สำเร็จ', 'Failed to add member.'),
      });
      return;
    }
    setNotice({
      type: 'ok',
      text: t(
        `เพิ่ม ${name.trim()} เข้าสู่ Working Team เรียบร้อยแล้ว`,
        `Added ${name.trim()} to Working Team.`,
      ),
    });
    resetForm();
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin) · Working Team', 'Admin · Working Team')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t(
              `รายชื่อ Working Team (${workingTeamMembers.length} คน)`,
              `Working Team Roster (${workingTeamMembers.length})`,
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ดูรายชื่อสมาชิกผู้ตรวจผลงาน ภาระงานที่รับผิดชอบ และจัดการสถานะความพร้อมของ Working Team',
              'View Working Team reviewers, assigned project workloads, and availability status.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setShowAddForm((prev) => !prev);
          }}
          className={showAddForm ? BTN.secondary : BTN.primary}
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t('ปิดฟอร์ม', 'Close')}</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('เพิ่มกรรมการ / Working Team', 'Add Working Team')}</span>
            </>
          )}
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

      {showAddForm && (
        <form onSubmit={handleAddMember} className={`${CARD_CLASS} space-y-4 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-navy-950">
              {t('เพิ่มกรรมการ / สมาชิก Working Team', 'Add Working Team Member')}
            </h2>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setAddMode('existing')}
                className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  addMode === 'existing'
                    ? 'bg-navy-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-navy-950'
                }`}
              >
                {t('เลือกจากผู้ใช้ในระบบ', 'From Existing Users')}
              </button>
              <button
                type="button"
                onClick={() => setAddMode('new')}
                className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  addMode === 'new'
                    ? 'bg-navy-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-navy-950'
                }`}
              >
                {t('สร้างบัญชีใหม่', 'Create New Account')}
              </button>
            </div>
          </div>

          {addMode === 'existing' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wt-existing" className="block text-xs font-semibold text-slate-700">
                  {t('เลือกผู้ใช้ในระบบ *', 'Select Existing User *')}
                </label>
                <select
                  id="wt-existing"
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className={`mt-1.5 block h-[42px] w-full ${SELECT_CLASS}`}
                >
                  <option value="">
                    {availableUsers.length === 0
                      ? t('-- ไม่มีบัญชี User ที่พร้อมตั้งค่า --', '-- No active users available --')
                      : t('-- เลือกรายชื่อผู้ใช้ --', '-- Select a user --')}
                  </option>
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.department}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="wt-existing-specialty"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {t('ความเชี่ยวชาญ (เพิ่มเติม)', 'Specialty (optional)')}
                </label>
                <input
                  id="wt-existing-specialty"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder={t('เช่น Patient Safety / SHA', 'e.g. Patient Safety / SHA')}
                  className={`mt-1.5 h-[42px] ${INPUT_CLASS}`}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="wt-name" className="block text-xs font-semibold text-slate-700">
                  {t('ชื่อ - นามสกุล *', 'Full Name *')}
                </label>
                <input
                  id="wt-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('เช่น นพ.สมชาย ใจดี', 'e.g. Dr. Somchai Jaidee')}
                  className={`mt-1.5 h-[42px] ${INPUT_CLASS}`}
                />
              </div>

              <div>
                <label htmlFor="wt-dept" className="block text-xs font-semibold text-slate-700">
                  {t('หน่วยงาน *', 'Department *')}
                </label>
                <select
                  id="wt-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={`mt-1.5 block h-[42px] w-full ${SELECT_CLASS}`}
                >
                  {HOSPITAL_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="wt-specialty" className="block text-xs font-semibold text-slate-700">
                  {t('ความเชี่ยวชาญ', 'Specialty')}
                </label>
                <input
                  id="wt-specialty"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder={t('เช่น Patient Safety / SHA', 'e.g. Patient Safety / SHA')}
                  className={`mt-1.5 h-[42px] ${INPUT_CLASS}`}
                />
              </div>

              <div>
                <label htmlFor="wt-email" className="block text-xs font-semibold text-slate-700">
                  {t('อีเมล *', 'Email *')}
                </label>
                <input
                  id="wt-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@hospital.go.th"
                  className={`mt-1.5 h-[42px] ${INPUT_CLASS}`}
                />
              </div>

              <div>
                <label htmlFor="wt-phone" className="block text-xs font-semibold text-slate-700">
                  {t('เบอร์ติดต่อ', 'Phone')}
                </label>
                <input
                  id="wt-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08x-xxx-xxxx"
                  className={`mt-1.5 h-[42px] ${INPUT_CLASS}`}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddForm(false);
              }}
              className={BTN.secondary}
            >
              {t('ยกเลิก', 'Cancel')}
            </button>
            <button type="submit" className={BTN.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('บันทึกสมาชิก', 'Save Member')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Department Filter */}
      <div className={`${CARD_CLASS} grid grid-cols-1 gap-3 p-4 sm:grid-cols-3`}>
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder={t(
              'ค้นหาสมาชิก Working Team (ชื่อ, หน่วยงาน, ความเชี่ยวชาญ)...',
              'Search Working Team members...',
            )}
            className={`${INPUT_CLASS} pl-10`}
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className={`h-[42px] w-full ${SELECT_CLASS}`}
        >
          <option value="all">{t('ทุกหน่วยงาน', 'All Departments')}</option>
          {HOSPITAL_DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-navy-100 text-left text-sm">
            <thead className="bg-navy-950 text-xs font-semibold text-white">
              <tr>
                <th className="px-4 py-3">{t('ชื่อ - นามสกุล', 'Name')}</th>
                <th className="px-4 py-3">{t('หน่วยงาน', 'Department')}</th>
                <th className="px-4 py-3">{t('ความเชี่ยวชาญ', 'Specialty')}</th>
                <th className="px-4 py-3 text-center">{t('งานที่รับผิดชอบ', 'Assigned')}</th>
                <th className="px-4 py-3 text-center">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3 text-right">{t('จัดการ', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    {t('ไม่พบสมาชิกที่ตรงกับเงื่อนไขการค้นหา', 'No matching Working Team members.')}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const assignedCount = projects.filter(
                    (p) =>
                      p.assignedWorkingTeamIds?.includes(member.id) ||
                      p.assignedJudgeId === member.id,
                  ).length;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-navy-950">{member.name}</td>
                      <td className="px-4 py-3.5 text-slate-600">{member.department}</td>
                      <td className="px-4 py-3.5 text-slate-600">{member.specialty || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold tabular-nums">
                        {assignedCount}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            member.active
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          {member.active ? t('พร้อมตรวจ', 'Active') : t('ระงับชั่วคราว', 'Inactive')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleAccountActive(member.id)}
                          className={BTN.secondarySm}
                        >
                          {member.active ? t('ระงับชั่วคราว', 'Disable') : t('เปิดใช้งาน', 'Enable')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
