import { LogIn, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';

export type PublicSectionKey =
  | 'home'
  | 'pdca'
  | 'awards'
  | 'status'
  | 'repository'
  | 'dashboard';

export type PublicNavKey = PublicSectionKey;

interface PublicNavbarProps {
  active?: PublicNavKey;
  onNavigateSection?: (section: PublicSectionKey) => void;
}

export function PublicNavbar({ active = 'home', onNavigateSection }: PublicNavbarProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const { currentUser } = useQuality();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin/home'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard'
    : '/login';

  const navItems: Array<{ id: PublicSectionKey; label: string }> = [
    { id: 'home', label: t('หน้าหลัก', 'Home') },
    { id: 'pdca', label: t('ขั้นตอน PDCA', 'PDCA Steps') },
    { id: 'status', label: t('เช็คสถานะผลงาน', 'Track Status') },
    { id: 'repository', label: t('คลังผลงานคุณภาพ', 'Repository') },
    { id: 'dashboard', label: t('แดชบอร์ด', 'Dashboard') },
    { id: 'awards', label: t('รางวัลที่ได้รับ', 'Awards') },
  ];

  const handleSelect = (section: PublicSectionKey) => {
    setMobileOpen(false);
    if (pathname === '/' && onNavigateSection) {
      onNavigateSection(section);
      return;
    }
    navigate(section === 'home' ? '/' : `/#${section}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_2px_16px_-8px_rgba(9,24,48,0.12)] backdrop-blur-md">
      <div className="mx-auto flex h-[76px] w-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={(e) => {
            if (pathname === '/' && onNavigateSection) {
              e.preventDefault();
              onNavigateSection('home');
            }
          }}
          className="flex shrink-0 items-center whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
          aria-label="Bangkok Hospital Phuket · BPK Innovation Conceptual"
        >
          <BrandLogo variant="navbar" />
        </Link>

        {/* Center Clean Single-Page Navigation (matches reference bar) */}
        <nav
          aria-label={t('เมนูนำทางหลัก', 'Main navigation')}
          className="hidden items-center gap-6 lg:flex xl:gap-8"
        >
          {navItems.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group relative cursor-pointer whitespace-nowrap py-2 text-[14.5px] tracking-tight transition-colors ${
                  isActive
                    ? 'font-bold text-[#C8102E]'
                    : 'font-semibold text-[#334155] hover:text-[#C8102E]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-[#C8102E] transition-all duration-200 ${
                    isActive
                      ? 'scale-x-100 opacity-100'
                      : 'scale-x-0 opacity-0 group-hover:scale-x-75 group-hover:opacity-45'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2.5">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => navigate(dashboardPath)}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#C8102E] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(200,16,46,0.55)] transition-all duration-150 hover:bg-[#A60D25] active:scale-[0.98]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>
              {currentUser
                ? t('พื้นที่ทำงาน', 'Workspace')
                : t('เข้าสู่ระบบ', 'Sign In')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={t('เปิดเมนูนำทาง', 'Toggle navigation menu')}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 transition-colors hover:bg-slate-50 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 shadow-lg lg:hidden">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {navItems.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`cursor-pointer rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-crimson-50 text-[#C8102E] ring-1 ring-crimson-200/80'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-navy-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
