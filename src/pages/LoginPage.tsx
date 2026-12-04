import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { BTN } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { UserAccount, UserRole } from '../types/quality';

export function LoginPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { accounts, loginAsAccount, loginWithCredentials, resetDemoData } =
    useQuality();

  const [selectedRole, setSelectedRole] = useState<UserRole>('user');
  const [spotlight, setSpotlight] = useState({ x: 50, y: 40, active: false });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const translateLoginError = (msg: string) => {
    if (lang === 'th') return msg;
    const map: Record<string, string> = {
      'ไม่สามารถเข้าสู่ระบบได้': 'Unable to sign in.',
      'ไม่พบบัญชีผู้ใช้งาน หรือบัญชีถูกระงับการใช้งาน': 'Account not found or has been suspended.',
      'กรุณากรอก Username และ Password ให้ครบถ้วน': 'Please enter both Username and Password.',
      'ไม่พบชื่อผู้ใช้งานนี้ในระบบ': 'Username or email not found.',
      'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ':
        'This account is suspended. Please contact an administrator.',
      'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง': 'Incorrect password. Please try again.',
    };
    return map[msg] ?? msg;
  };

  const activeAccountsForRole = accounts.filter((a) => a.role === selectedRole && a.active);

  const handlePanelMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const navigateByRole = (role: UserRole) => {
    navigate(
      role === 'admin'
        ? '/admin/dashboard'
        : role === 'judge'
          ? '/judge/dashboard'
          : '/user/dashboard',
    );
  };

  const handleCredentialSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = loginWithCredentials(username, password);
    if (!res.ok || !res.data) {
      setErrorMsg(res.error || 'ไม่สามารถเข้าสู่ระบบได้');
      return;
    }
    navigateByRole(res.data.role);
  };

  const handleQuickLogin = (accountId: string, role: UserRole) => {
    setErrorMsg('');
    const res = loginAsAccount(accountId);
    if (!res.ok) {
      setErrorMsg(res.error || 'ไม่สามารถเข้าสู่ระบบได้');
      return;
    }
    navigateByRole(role);
  };

  const handleFillCredentials = (account: UserAccount) => {
    setUsername(account.username ?? account.email.split('@')[0]);
    setPassword(account.password ?? '1234');
    setErrorMsg('');
  };

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
  };

  const inputClass =
    'block min-h-[48px] w-full rounded-2xl border border-navy-200/90 bg-navy-50/35 pl-11 pr-5 py-2.5 text-sm font-medium text-navy-950 placeholder:text-slate-400 transition-all duration-150 focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none';

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-[#F9FBFE] via-[#EEF3FA] to-[#F6F8FB] px-4 py-8 sm:px-6 lg:px-8">
      {/* Subtle Ambient Background Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 24, 0], y: [0, -18, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 h-96 w-96 rounded-full bg-navy-200/45 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -20, 0], y: [0, 22, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 -right-24 h-[420px] w-[420px] rounded-full bg-crimson-100/60 blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative z-10 mx-auto w-full max-w-5xl"
      >
        {/* Top Utility Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`${BTN.secondary} justify-center text-center`}
          >
            <span>{t('ย้อนกลับหน้าหลัก', 'Back to Home')}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <button type="button" onClick={handleReset} className={BTN.secondary}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {resetDone
                  ? t('รีเซ็ตข้อมูลตัวอย่างแล้ว', 'Demo data reset')
                  : t('รีเซ็ตข้อมูลตัวอย่าง', 'Reset Demo Data')}
              </span>
            </button>
          </div>
        </div>

        {/* Main Floating Split Login Card */}
        <div className="overflow-hidden rounded-3xl border border-navy-200/70 bg-white/95 shadow-[0_32px_80px_-20px_rgba(9,24,48,0.34),0_12px_28px_-12px_rgba(9,24,48,0.16)] ring-1 ring-white/70 backdrop-blur-md">
          <div className="grid min-h-[570px] grid-cols-1 lg:grid-cols-12">
            {/* Left Deep Navy Showcase Panel */}
            <div
              onMouseMove={handlePanelMouseMove}
              onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
              className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#091830] via-[#0F2547] to-[#173768] p-8 text-center text-white sm:p-10 lg:col-span-6 lg:p-12"
            >
              {/* Mouse-follow Interactive Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: spotlight.active ? 1 : 0,
                  background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,255,255,0.13), transparent 70%)`,
                }}
              />
              {/* Subtle Mesh Grid + Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
                  backgroundSize: '22px 22px',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-sky-400/15 blur-3xl"
              />

              <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-white/95 shadow-2xs backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <span>Bangkok Hospital Phuket · Quality Center</span>
              </div>

              {/* Floating Bangkok Hospital Phuket Photo Frame */}
              <div className="relative z-10 my-7 flex w-full flex-col items-center justify-center">
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="w-full max-w-[420px]"
                >
                  {!imgFailed ? (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/30 bg-navy-900 shadow-[0_28px_56px_-14px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
                      <img
                        src="/assets/bangkok-hospital-phuket.webp"
                        alt={t(
                          'โรงพยาบาลกรุงเทพภูเก็ต',
                          'Bangkok Hospital Phuket',
                        )}
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/10 p-6 text-center backdrop-blur-xs">
                      <ShieldCheck className="h-12 w-12 text-sky-300" aria-hidden="true" />
                      <p className="mt-2 text-base font-bold text-white">Quality Center</p>
                      <p className="text-xs text-navy-100/80">Bangkok Hospital Phuket</p>
                    </div>
                  )}
                </motion.div>
                {/* Soft Suspended Shadow Beneath Floating Photo */}
                <motion.div
                  aria-hidden="true"
                  animate={{ scaleX: [1, 0.92, 1], opacity: [0.55, 0.35, 0.55] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  className="mt-3 h-3 w-64 rounded-full bg-black/45 blur-md"
                />
              </div>

              <div className="relative z-10 max-w-sm">
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  {t('ระบบบริหารจัดการผลงานพัฒนาคุณภาพ', 'Quality Improvement Portal')}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-navy-100/75">
                  {t(
                    'ติดตามความคืบหน้าและให้คำแนะนำตามวงจร PDCA 4 ขั้นตอน',
                    '4-step PDCA project tracking and coaching system',
                  )}
                </p>
              </div>
            </div>

            {/* Right Auth Panel */}
            <div className="flex flex-col justify-center bg-gradient-to-b from-white via-white to-[#F7FAFE] p-7 text-navy-950 sm:p-10 lg:col-span-6 lg:p-12">
              <div className="mx-auto w-full max-w-sm">
                <div className="mb-7">
                  <BrandLogo variant="navbar" />
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                  {t('ยินดีต้อนรับ', 'Welcome!')}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {t('เข้าสู่ระบบเพื่อจัดการผลงานพัฒนาคุณภาพ', 'Sign in to continue to your workspace')}
                </p>

                <form onSubmit={handleCredentialSubmit} className="mt-6 space-y-4">
                  <div className="group relative">
                    <User
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400 transition-colors group-focus-within:text-navy-900"
                      aria-hidden="true"
                    />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={t('Username หรือ Email', 'Username or Email')}
                      autoComplete="username"
                      aria-label={t('Username หรือ Email', 'Username or Email')}
                      className={inputClass}
                    />
                  </div>

                  <div className="group relative">
                    <Lock
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400 transition-colors group-focus-within:text-navy-900"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      autoComplete="current-password"
                      aria-label="Password"
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? t('ซ่อนรหัสผ่าน', 'Hide password')
                          : t('แสดงรหัสผ่าน', 'Show password')
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-navy-100 hover:text-navy-900"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowForgotNotice((prev) => !prev)}
                      className="cursor-pointer text-xs font-medium text-navy-700 transition-colors hover:text-crimson-600 hover:underline"
                    >
                      {t('ลืมรหัสผ่าน?', 'Forgot password?')}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showForgotNotice && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden rounded-2xl border border-navy-200 bg-navy-50/70 px-4 py-3 text-xs leading-relaxed text-navy-900"
                      >
                        <p className="font-semibold text-navy-950">
                          {t('การขอรีเซ็ตรหัสผ่าน', 'Password Reset')}
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          {t(
                            'กรุณาติดต่อผู้ดูแลระบบศูนย์พัฒนาคุณภาพ (Quality Center) โทร. 1100 หรืออีเมล quality.admin@hospital.go.th เพื่อดำเนินการรีเซ็ตรหัสผ่าน',
                            'Please contact the Quality Center Admin at ext. 1100 or quality.admin@hospital.go.th to reset your password.',
                          )}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {errorMsg && (
                      <motion.p
                        key={errorMsg}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: [0, -5, 5, -3, 3, 0] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        role="alert"
                        className="rounded-2xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-800"
                      >
                        {translateLoginError(errorMsg)}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="pt-1">
                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      className="group relative inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-[#16366B] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-10px_rgba(9,24,48,0.55)] transition-all hover:shadow-[0_16px_28px_-10px_rgba(9,24,48,0.65)]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                      />
                      <span className="relative z-10 text-center">{t('เข้าสู่ระบบ', 'Sign In')}</span>
                    </motion.button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Toggle Button for Demo Accounts */}
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setShowDemoAccounts((prev) => !prev)}
            aria-expanded={showDemoAccounts}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-navy-200/80 bg-white px-4 py-2 text-xs font-semibold text-navy-800 shadow-2xs transition-all hover:border-navy-300 hover:bg-navy-50/70 hover:text-navy-950"
          >
            <span>
              {showDemoAccounts
                ? t('ซ่อนบัญชีทดลองใช้งาน', 'Hide Demo Accounts')
                : t('บัญชีตัวอย่างสำหรับทดลองใช้งาน', 'Demo Accounts')}
            </span>
            {showDemoAccounts ? (
              <ChevronUp className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Animated Demo Accounts Drawer */}
        <AnimatePresence>
          {showDemoAccounts && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mt-4 max-w-2xl overflow-hidden rounded-2xl border border-navy-200/80 bg-white p-5 shadow-xs sm:p-6"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-bold text-navy-950">
                    {t('บัญชีตัวอย่างสำหรับทดลองใช้งาน', 'Demo Accounts')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t(
                      'เลือกบทบาทเพื่อกรอกข้อมูลอัตโนมัติ หรือกดเข้าใช้งานได้ทันที',
                      'Select a role to autofill credentials or sign in immediately',
                    )}
                  </p>
                </div>
                <span className="w-fit rounded-full bg-navy-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-navy-700 ring-1 ring-navy-200/60">
                  {t(
                    `${activeAccountsForRole.length} บัญชี`,
                    `${activeAccountsForRole.length} ${activeAccountsForRole.length === 1 ? 'account' : 'accounts'}`,
                  )}
                </span>
              </div>

              {/* Segmented Role Tabs with Sliding Indicator */}
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-navy-50/80 p-1 ring-1 ring-navy-200/60">
                {[
                  {
                    role: 'user' as UserRole,
                    title: 'User',
                    subtitle: t('ผู้ส่งผลงาน', 'Submitter'),
                    icon: <Users className="h-3.5 w-3.5" aria-hidden="true" />,
                  },
                  {
                    role: 'admin' as UserRole,
                    title: 'Admin',
                    subtitle: t('ผู้ดูแลระบบ', 'Admin'),
                    icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
                  },
                  {
                    role: 'judge' as UserRole,
                    title: 'Working Team',
                    subtitle: t('ผู้ตรวจประเมิน', 'Working Team'),
                    icon: <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />,
                  },
                ].map((item) => {
                  const active = selectedRole === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(item.role);
                        setErrorMsg('');
                      }}
                      className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                        active ? 'text-navy-950' : 'text-slate-600 hover:text-navy-950'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="demoRoleTab"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-white shadow-2xs ring-1 ring-navy-200/80"
                        />
                      )}
                      <span className={`relative z-10 ${active ? 'text-crimson-600' : 'text-navy-500'}`}>
                        {item.icon}
                      </span>
                      <span className="relative z-10">{item.subtitle}</span>
                      {lang === 'th' && (
                        <span className="relative z-10 hidden text-[11px] font-medium text-slate-400 sm:inline">
                          ({item.title})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Account List */}
              <div className="mt-4 divide-y divide-navy-100 rounded-xl border border-navy-200/70 bg-white">
                {activeAccountsForRole.map((account) => {
                  const accountUsername = account.username ?? account.email.split('@')[0];
                  return (
                    <div
                      key={account.id}
                      className="flex flex-col gap-3 p-3.5 transition-colors hover:bg-navy-50/35 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-navy-950">{account.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {account.department}
                          {account.specialty ? ` · ${account.specialty}` : ''}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                          <span className="rounded bg-navy-50 px-2 py-0.5 text-navy-800 ring-1 ring-navy-200/70">
                            User: <strong className="text-navy-950">{accountUsername}</strong>
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleFillCredentials(account)}
                          className={BTN.secondarySm}
                        >
                          {t('กรอกอัตโนมัติ', 'Autofill')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickLogin(account.id, account.role)}
                          className={`${BTN.primarySm} justify-center text-center`}
                        >
                          <span>{t('เข้าใช้งาน', 'Sign In')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
