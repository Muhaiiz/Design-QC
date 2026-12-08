import { CheckCircle2, Globe, RotateCcw, Save, UserCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { HOSPITAL_DEPARTMENTS } from '../utils/workflowEngine';

export function ProfilePage() {
  const { t } = useLanguage();
  const { currentUser, updateAccount, resetDemoData } = useQuality();

  const [employeeId, setEmployeeId] = useState(currentUser?.employeeId ?? '');
  const [name, setName] = useState(currentUser?.name ?? '');
  const [department, setDepartment] = useState(currentUser?.department ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [specialty, setSpecialty] = useState(currentUser?.specialty ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setEmployeeId(currentUser.employeeId ?? '');
    setName(currentUser.name);
    setDepartment(currentUser.department);
    setEmail(currentUser.email);
    setPhone(currentUser.phone);
    setSpecialty(currentUser.specialty ?? '');
  }, [currentUser]);

  if (!currentUser) return null;

  const dashboardPath =
    currentUser.role === 'admin'
      ? '/admin/home'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard';

  const roleLabel =
    currentUser.role === 'admin'
      ? t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')
      : currentUser.role === 'judge'
        ? 'Working Team'
        : t('ผู้ส่งผลงาน (User)', 'Submitter (User)');

  const departmentOptions =
    department && !HOSPITAL_DEPARTMENTS.includes(department)
      ? [department, ...HOSPITAL_DEPARTMENTS]
      : HOSPITAL_DEPARTMENTS;

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedNotice(false);

    if (!name.trim()) {
      setErrorMsg(t('กรุณาระบุชื่อ-นามสกุล', 'Please enter your full name.'));
      return;
    }

    const res = updateAccount({
      ...currentUser,
      employeeId: employeeId.trim() || undefined,
      name: name.trim(),
      department: department.trim() || currentUser.department,
      email: email.trim(),
      phone: phone.trim(),
      ...(currentUser.role === 'judge' ? { specialty: specialty.trim() } : {}),
    });

    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกข้อมูลได้', 'Unable to save profile.'));
      return;
    }

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleResetDemo = () => {
    resetDemoData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <PageBackTop />
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-navy-950">
          {t('โปรไฟล์และการตั้งค่า', 'Profile & Settings')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'จัดการข้อมูลส่วนตัว ภาษาของระบบ และข้อมูลทดสอบ (Demo)',
            'Manage your personal details, language preference, and demo data.',
          )}
        </p>
      </div>

      {/* Profile Summary & Edit Form */}
      <form onSubmit={handleSaveProfile} className={`${CARD_CLASS} p-6 sm:p-8 space-y-6`}>
        <div className="flex flex-wrap items-center gap-4 border-b border-navy-100 pb-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-white">
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-crimson-600">{roleLabel}</p>
            <h2 className="truncate text-lg font-bold text-navy-950">{currentUser.name}</h2>
            <p className="truncate text-xs text-slate-500">
              {currentUser.employeeId ? `${currentUser.employeeId} · ` : ''}
              {currentUser.username ? `@${currentUser.username} · ` : ''}
              {currentUser.department}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="profileEmpId" className="block text-sm font-medium text-slate-800">
              {t('รหัสประจำตัว', 'ID Code')}
            </label>
            <input
              id="profileEmpId"
              type="text"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder={t('เช่น 100001', 'e.g., 100001')}
              className={`mt-1.5 ${INPUT_CLASS} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="profileName" className="block text-sm font-medium text-slate-800">
              {t('ชื่อ - นามสกุล', 'Full Name')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="profileName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('โปรดระบุชื่อ - นามสกุล...', 'Please enter full name...')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          <div>
            <label htmlFor="profileDept" className="block text-sm font-medium text-slate-800">
              {t('หน่วยงาน / แผนก', 'Department')}
            </label>
            <select
              id="profileDept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={`mt-1.5 block h-[42px] w-full ${SELECT_CLASS}`}
            >
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profilePhone" className="block text-sm font-medium text-slate-800">
              {t('เบอร์ติดต่อ', 'Contact Phone')}
            </label>
            <input
              id="profilePhone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('โปรดระบุเบอร์ติดต่อ...', 'Please enter contact phone...')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          <div className={currentUser.role === 'judge' ? '' : 'sm:col-span-2'}>
            <label htmlFor="profileEmail" className="block text-sm font-medium text-slate-800">
              {t('อีเมล', 'Email')}
            </label>
            <input
              id="profileEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('โปรดระบุอีเมล...', 'Please enter email...')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          {currentUser.role === 'judge' && (
            <div>
              <label htmlFor="profileSpecialty" className="block text-sm font-medium text-slate-800">
                {t('ความเชี่ยวชาญ', 'Specialty')}
              </label>
              <input
                id="profileSpecialty"
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder={t('เช่น CQI, Lean, R2R', 'e.g., CQI, Lean, R2R')}
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </p>
        )}

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{t('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว', 'Profile updated successfully.')}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-navy-100 pt-4">
          <button type="submit" className={BTN.primary}>
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{t('บันทึกข้อมูล', 'Save Changes')}</span>
          </button>
        </div>
      </form>

      {/* System Settings: Language & Reset Demo */}
      <div className={`${CARD_CLASS} divide-y divide-navy-100`}>
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-navy-700">
              <Globe className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy-950">
                {t('ภาษาของระบบ (Language)', 'Display Language')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {t(
                  'สลับภาษาการแสดงผลระหว่างภาษาไทยและภาษาอังกฤษ',
                  'Switch the interface language between Thai and English.',
                )}
              </p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-navy-700">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy-950">
                {t('รีเซ็ตข้อมูล Demo', 'Reset Demo Data')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {t(
                  'คืนค่าข้อมูลโครงการและบัญชีผู้ใช้ทั้งหมดกลับเป็นค่าเริ่มต้น (12 โครงการ)',
                  'Restore all sample projects and accounts back to initial defaults (12 projects).',
                )}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setConfirmResetOpen(true)} className={BTN.secondary}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {resetNotice
                ? t('รีเซ็ตข้อมูลแล้ว (12 โครงการ)', 'Demo Reset (12 Projects)')
                : t('รีเซ็ตข้อมูล Demo', 'Reset Demo Data')}
            </span>
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmResetOpen}
        title={t('ยืนยันการรีเซ็ตข้อมูล Demo', 'Confirm Demo Data Reset')}
        description={t(
          'การรีเซ็ตจะคืนค่าข้อมูลโครงการและบัญชีผู้ใช้ทั้งหมดกลับเป็นค่าเริ่มต้น (12 โครงการ) ต้องการดำเนินการต่อหรือไม่?',
          'This will restore all sample projects and accounts back to initial defaults (12 projects). Continue?',
        )}
        confirmLabel={t('รีเซ็ตข้อมูล', 'Reset Data')}
        cancelLabel={t('ยกเลิก', 'Cancel')}
        tone="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          handleResetDemo();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
