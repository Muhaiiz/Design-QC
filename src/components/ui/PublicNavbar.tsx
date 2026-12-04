import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { BTN } from './uiTokens';

export type PublicNavKey = 'home' | 'dashboard' | 'status' | 'repository';

export function PublicNavbar({ active }: { active: PublicNavKey }) {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { t } = useLanguage();
  const { currentUser } = useQuality();

  const isWorkflowActive = active === 'home' && hash === '#workflow';
  const isRulesActive = active === 'home' && hash === '#rules';
  const isHomeActive = active === 'home' && !isWorkflowActive && !isRulesActive;

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin/dashboard'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard'
    : '/login';

  const navLinkClass = (isActive: boolean) =>
    `whitespace-nowrap shrink-0 transition-colors ${
      isActive ? 'font-semibold text-crimson-600' : 'hover:text-crimson-600'
    }`;

  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-t-crimson-600 border-b border-navy-200/70 bg-white/95 backdrop-blur-md">
      <div className="flex h-20 w-full items-center justify-between gap-6 px-4 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="flex shrink-0 items-center whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-600"
          aria-label="Bangkok Hospital Phuket · Quality Center"
        >
          <BrandLogo variant="navbar" />
        </Link>

        <nav
          aria-label={t('เมนูหน้าแนะนำระบบ', 'Main navigation')}
          className="hidden md:flex items-center gap-7 text-sm font-medium text-navy-800"
        >
          <Link to={active === 'home' ? '/#top' : '/'} className={navLinkClass(isHomeActive)}>
            {t('หน้าหลัก', 'Home')}
          </Link>

          <Link to="/#workflow" className={navLinkClass(isWorkflowActive)}>
            {t('ขั้นตอน PDCA', 'PDCA Workflow')}
          </Link>

          <Link to="/#rules" className={navLinkClass(isRulesActive)}>
            {t('มาตรฐานการพิจารณา', 'Standards')}
          </Link>

          <Link to="/status" className={navLinkClass(active === 'status')}>
            {t('เช็คสถานะผลงาน', 'Check Status')}
          </Link>

          <Link to="/repository" className={navLinkClass(active === 'repository')}>
            {t('คลังผลงานคุณภาพ', 'Repository')}
          </Link>

          <Link to="/dashboard" className={navLinkClass(active === 'dashboard')}>
            {t('แดชบอร์ด', 'Dashboard')}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => navigate(dashboardPath)}
            className={`${BTN.primary} justify-center text-center`}
          >
            <span>
              {currentUser
                ? t('ไปยังพื้นที่ทำงานของฉัน', 'My Workspace')
                : t('เข้าสู่ระบบ', 'Sign In')}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
