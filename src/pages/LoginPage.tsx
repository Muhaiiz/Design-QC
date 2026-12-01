import {
  ArrowLeft,
  ArrowRight,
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
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { BTN } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { UserAccount, UserRole } from '../types/quality';

export function LoginPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { accounts, loginAsAccount, loginWithCredentials, registerUserAccount, resetDemoData } =
    useQuality();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole>('user');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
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

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = registerUserAccount({
      name: regName,
      username: regUsername,
      password: regPassword,
    });
    if (!res.ok || !res.data) {
      setErrorMsg(res.error || 'ไม่สามารถสมัครสมาชิกได้');
      return;
    }
    navigate('/user/dashboard');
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

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F9FC] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Top Utility Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => navigate('/')} className={BTN.secondary}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('ย้อนกลับหน้าหลัก', 'Back to Home')}</span>
          </button>

          <button type="button" onClick={handleReset} className={BTN.secondary}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {resetDone
                ? t('รีเซ็ตข้อมูลตัวอย่างแล้ว', 'Demo data reset')
                : t('รีเซ็ตข้อมูลตัวอย่าง (12 โครงการ)', 'Reset Demo Data (12 Projects)')}
            </span>
          </button>
        </div>

        {/* Main Split Login Card */}
        <div className="overflow-hidden rounded-3xl border border-navy-200/70 bg-white shadow-[0_24px_60px_-24px_rgba(9,24,48,0.25)]">
          <div className="grid min-h-[540px] grid-cols-1 lg:grid-cols-12">
            {/* Left Deep Navy Panel */}
            <div className="flex flex-col items-center justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-[#132E59] p-8 text-center text-white sm:p-10 lg:col-span-6 lg:p-12">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-navy-100">
                <span className="h-1.5 w-1.5 rounded-full bg-crimson-500" aria-hidden="true" />
                <span>Bangkok Hospital Phuket · Quality Center</span>
              </div>

              <div className="my-7 flex w-full max-w-sm items-center justify-center">
                {!imgFailed ? (
                  <div className="w-full overflow-hidden rounded-2xl bg-white p-4 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)]">
                    <img
                      src="/src/assets/images/login_illustration_navy_red.jpg"
                      alt={t(
                        'ภาพประกอบระบบเข้าสู่ระบบศูนย์พัฒนาคุณภาพ',
                        'Quality Center Login Illustration',
                      )}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex h-56 w-full flex-col items-center justify-center rounded-2xl bg-white/10 p-6 text-center backdrop-blur-xs">
                    <ShieldCheck className="h-12 w-12 text-crimson-400" aria-hidden="true" />
                    <p className="mt-2 text-base font-bold text-white">Quality Center</p>
                    <p className="text-xs text-navy-100/80">Bangkok Hospital Phuket</p>
                  </div>
                )}
              </div>

              <h2 className="text-lg font-bold text-white sm:text-xl">
                {t('ระบบบริหารจัดการผลงานพัฒนาคุณภาพ', 'Quality Improvement Portal')}
              </h2>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-navy-100/75">
                {t(
                  'ติดตามความคืบหน้าและให้คำแนะนำตามวงจร PDCA 4 ขั้นตอน',
                  '4-step PDCA project tracking and coaching system',
                )}
              </p>
            </div>

            {/* Right Minimal White Form Panel */}
            <div className="flex flex-col justify-center bg-white p-8 text-navy-950 sm:p-12 lg:col-span-6 lg:p-14">
              <div className="mx-auto w-full max-w-sm">
                <div className="mb-8">
                  <BrandLogo variant="navbar" />
                </div>
                {authMode === 'login' ? (
                  <>
                    <h1 className="text-3xl font-bold tracking-tight text-navy-950">Welcome!</h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                      {t('กรอกข้อมูลเพื่อเข้าสู่ระบบ', 'Sign in to continue to your workspace')}
                    </p>

                    <form onSubmit={handleCredentialSubmit} className="mt-8 space-y-4">
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500"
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
                          className="block min-h-[50px] w-full rounded-full border border-navy-200 bg-navy-50/35 pl-12 pr-5 py-3 text-sm font-medium text-navy-950 placeholder:text-slate-400 transition-all focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none"
                        />
                      </div>

                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500"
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
                          className="block min-h-[50px] w-full rounded-full border border-navy-200 bg-navy-50/35 pl-12 pr-12 py-3 text-sm font-medium text-navy-950 placeholder:text-slate-400 transition-all focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword
                              ? t('ซ่อนรหัสผ่าน', 'Hide password')
                              : t('แสดงรหัสผ่าน', 'Show password')
                          }
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-navy-100 hover:text-navy-900"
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

                      {showForgotNotice && (
                        <div className="rounded-2xl border border-navy-200 bg-navy-50/70 px-4 py-3 text-xs leading-relaxed text-navy-900">
                          <p className="font-semibold text-navy-950">
                            {t('การขอรีเซ็ตรหัสผ่าน', 'Password Reset')}
                          </p>
                          <p className="mt-0.5 text-slate-600">
                            {t(
                              'กรุณาติดต่อผู้ดูแลระบบศูนย์พัฒนาคุณภาพ (Quality Center) โทร. 1100 หรืออีเมล quality.admin@hospital.go.th เพื่อดำเนินการรีเซ็ตรหัสผ่าน',
                              'Please contact the Quality Center Admin at ext. 1100 or quality.admin@hospital.go.th to reset your password.',
                            )}
                          </p>
                        </div>
                      )}

                      {errorMsg && (
                        <p
                          role="alert"
                          className="rounded-2xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-800"
                        >
                          {translateLoginError(errorMsg)}
                        </p>
                      )}

                      <div className="pt-2">
                        <button
                          type="submit"
                          className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.985]"
                        >
                          <span>{t('เข้าสู่ระบบ', 'Sign In')}</span>
                        </button>
                      </div>

                      <p className="pt-2 text-center text-xs text-slate-500">
                        {t('ยังไม่มีบัญชี?', "Don't have an account?")}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            setErrorMsg('');
                            setShowForgotNotice(false);
                          }}
                          className="cursor-pointer font-bold text-[#1D5BB8] underline-offset-2 transition-colors hover:text-[#14438A] hover:underline"
                        >
                          {t('สมัครสมาชิก', 'Sign up')}
                        </button>
                      </p>
                    </form>
                  </>
                ) : (
                  <>
                    <h1 className="text-3xl font-bold tracking-tight text-navy-950">
                      {t('สมัครสมาชิก', 'Create Account')}
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                      {t(
                        'กรอกชื่อ, Username และ Password (ข้อมูลอื่นเพิ่มภายหลังได้)',
                        'Enter your name, username, and password',
                      )}
                    </p>

                    <form onSubmit={handleRegisterSubmit} className="mt-7 space-y-4">
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder={t('ชื่อ-นามสกุล (เช่น พว.สมหญิง ใจดี)', 'Full Name')}
                          required
                          className="block min-h-[50px] w-full rounded-full border border-navy-200 bg-navy-50/35 pl-12 pr-5 py-3 text-sm font-medium text-navy-950 placeholder:text-slate-400 focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none"
                        />
                      </div>

                      <div className="relative">
                        <UserCheck
                          className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="Username"
                          required
                          className="block min-h-[50px] w-full rounded-full border border-navy-200 bg-navy-50/35 pl-12 pr-5 py-3 text-sm font-medium text-navy-950 placeholder:text-slate-400 focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none"
                        />
                      </div>

                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500"
                          aria-hidden="true"
                        />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder={t('Password (อย่างน้อย 4 ตัวอักษร)', 'Password (min 4 chars)')}
                          required
                          className="block min-h-[50px] w-full rounded-full border border-navy-200 bg-navy-50/35 pl-12 pr-12 py-3 text-sm font-medium text-navy-950 placeholder:text-slate-400 focus:border-navy-800 focus:bg-white focus:ring-4 focus:ring-navy-900/10 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-navy-100 hover:text-navy-900"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {errorMsg && (
                        <p
                          role="alert"
                          className="rounded-2xl border border-crimson-200 bg-crimson-50 px-4 py-2.5 text-xs font-medium text-crimson-800"
                        >
                          {errorMsg}
                        </p>
                      )}

                      <div className="pt-1">
                        <button
                          type="submit"
                          className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.985]"
                        >
                          {t('ยืนยันสมัครสมาชิก', 'Create Account')}
                        </button>
                      </div>

                      <p className="pt-1 text-center text-xs text-slate-500">
                        {t('มีบัญชีอยู่แล้ว?', 'Already have an account?')}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('login');
                            setErrorMsg('');
                          }}
                          className="cursor-pointer font-bold text-[#1D5BB8] underline-offset-2 transition-colors hover:text-[#14438A] hover:underline"
                        >
                          {t('เข้าสู่ระบบ', 'Sign in')}
                        </button>
                      </p>
                    </form>
                  </>
                )}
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
            <span>{showDemoAccounts ? t('ซ่อนเพิ่มเติม', 'Hide More') : t('เพิ่มเติม', 'More')}</span>
            {showDemoAccounts ? (
              <ChevronUp className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Separate Demo Accounts Card Below */}
        {showDemoAccounts && (
          <div className="mx-auto mt-4 max-w-2xl overflow-hidden rounded-2xl border border-navy-200/80 bg-white p-5 shadow-xs sm:p-6">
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

            {/* Segmented Role Tabs */}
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
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-all duration-150 ${
                      active
                        ? 'bg-white text-navy-950 shadow-2xs ring-1 ring-navy-200/80'
                        : 'text-slate-600 hover:text-navy-950'
                    }`}
                  >
                    <span className={active ? 'text-crimson-600' : 'text-navy-500'}>
                      {item.icon}
                    </span>
                    <span>{item.subtitle}</span>
                    {lang === 'th' && (
                      <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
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
                        className={BTN.primarySm}
                      >
                        <span>{t('เข้าใช้งาน', 'Sign In')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
