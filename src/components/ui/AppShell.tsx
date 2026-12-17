import {
  Award,
  Bell,
  CalendarClock,
  CalendarPlus,
  CheckCheck,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import type { AppNotification, UserRole } from '../../types/quality';
import { downloadAppointmentIcs } from '../../utils/icsGenerator';
import { DEMO_MAIL_CHANNEL, isNotificationForUser } from '../../utils/notificationEvents';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  computeEvaluationSummary,
  formatThaiDateTime,
  isProjectAssignedToJudge,
} from '../../utils/workflowEngine';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { BTN } from './uiTokens';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badgeCount?: number;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { lang, t } = useLanguage();
  const {
    currentUser,
    projects,
    evaluationConfig,
    notifications,
    logout,
    markNotificationRead,
    markAllNotificationsRead,
  } = useQuality();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bellOpen, setBellOpen] = useState(false);

  if (!currentUser) {
    return <>{children}</>;
  }

  const role: UserRole = currentUser.role;

  const myNotifications = notifications.filter((n) =>
    isNotificationForUser(n, currentUser.id, role),
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const userProjects = projects.filter((p) => p.ownerUserId === currentUser.id);
  const contestEligiblePendingCount = userProjects.filter((p) => {
    if (p.status !== 'Closed' || p.contestEntry?.submitted) return false;
    const summary = p.evaluationSummary ?? computeEvaluationSummary(p, evaluationConfig);
    return Boolean(summary?.contestEligible);
  }).length;
  const pendingAdminAbs = projects.filter((p) => p.status === 'Pending Admin Abstract').length;
  const pendingAdminFinal = projects.filter((p) => p.status === 'Pending Admin Final Review').length;
  const pendingJudgeAbs = projects.filter(
    (p) => canJudgeReviewAbstract(p) && isProjectAssignedToJudge(p, currentUser.id),
  ).length;
  const pendingJudgeFull = projects.filter(
    (p) =>
      (canJudgeReviewFull(p) || canJudgeReviewFinalChange(p)) &&
      isProjectAssignedToJudge(p, currentUser.id),
  ).length;

  const navItems: NavItem[] =
    role === 'user'
      ? [
        {
          to: '/user/dashboard',
          label: t('แดชบอร์ด', 'Dashboard'),
          icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
        },
        {
          to: '/user/projects',
          label: t('โครงการ', 'Projects'),
          icon: <FolderKanban className="h-4 w-4 shrink-0" />,
          badgeCount: userProjects.length,
        },
        {
          to: '/user/submit',
          label: t('ส่งแผนงาน / บทคัดย่อ', 'Submit Plan'),
          icon: <FilePlus2 className="h-4 w-4 shrink-0" />,
        },
        {
          to: '/user/contest',
          label: t('ส่งผลงานเข้าประกวด', 'Submit to Contest'),
          icon: <Trophy className="h-4 w-4 shrink-0" />,
          badgeCount: contestEligiblePendingCount,
        },
        {
          to: '/user/history',
          label: t('ประวัติผลงานทั้งหมด', 'Project History'),
          icon: <History className="h-4 w-4 shrink-0" />,
        },
      ]
      : role === 'admin'
        ? [
          {
            to: '/admin/home',
            label: t('หน้าหลัก', 'Home'),
            icon: <Home className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/admin/dashboard',
            label: t('แดชบอร์ด', 'Dashboard'),
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/admin/projects',
            label: t('จัดการโครงการ', 'Manage Projects'),
            icon: <FolderKanban className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/admin/document-review',
            label: t('ตรวจสอบเอกสาร', 'Document Review'),
            icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
            badgeCount: pendingAdminAbs + pendingAdminFinal,
          },
          {
            to: '/admin/contests',
            label: t('จัดการเวทีประกวด', 'Manage Contests'),
            icon: <Trophy className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/admin/history',
            label: t('ประวัติผลงานทั้งหมด', 'All Project History'),
            icon: <History className="h-4 w-4 shrink-0" />,
          },
        ]
        : [
          {
            to: '/judge/dashboard',
            label: t('แดชบอร์ด', 'Dashboard'),
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/judge/tasks',
            label: t('งานที่ได้รับมอบหมาย', 'Assigned Tasks'),
            icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
            badgeCount: pendingJudgeAbs + pendingJudgeFull,
          },
          {
            to: '/judge/history',
            label: t('ประวัติการตรวจ', 'Inspection History'),
            icon: <History className="h-4 w-4 shrink-0" />,
          },
        ];

  const handleSwitchAccount = () => {
    logout();
    navigate('/login');
  };

  const handleOpenNotification = (ntf: AppNotification) => {
    markNotificationRead(ntf.id);
    setBellOpen(false);
    const targetProject = projects.find((p) => p.id === ntf.projectId);
    if (!targetProject) return;

    if (role === 'admin') {
      navigate(`/admin/projects/${targetProject.id}`);
      return;
    }
    if (role === 'judge') {
      if (targetProject.status === 'Pending Judge Abstract') {
        navigate(`/judge/abstracts/${targetProject.id}`);
      } else if (
        targetProject.status === 'Pending Judge Detailed Review' ||
        targetProject.status === 'Judge Reviewing' ||
        targetProject.status === 'Pending Judge Final Change Review'
      ) {
        navigate(`/judge/full-reviews/${targetProject.id}`);
      } else {
        navigate('/judge/history');
      }
      return;
    }
    navigate(`/user/projects/${targetProject.id}`);
  };

  const handleDownloadIcsFromNotification = (ntf: AppNotification) => {
    const targetProject = projects.find((p) => p.id === ntf.projectId);
    if (targetProject?.finalAppointment) {
      downloadAppointmentIcs(targetProject, targetProject.finalAppointment);
    }
  };

  const dashboardPath =
    role === 'admin'
      ? '/admin/home'
      : role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard';

  const handleToggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setSidebarOpen((prev) => !prev);
    } else {
      setDrawerOpen((prev) => !prev);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white text-navy-950">
      <nav aria-label={t('เมนูหลักตามบทบาท', 'Role navigation menu')} className="space-y-1.5 p-3.5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-sm transition-all duration-150 ${isActive
                ? 'bg-navy-900 font-semibold text-white shadow-[0_2px_8px_rgba(9,24,48,0.22)]'
                : 'font-medium text-navy-900 hover:bg-navy-50 hover:text-navy-950'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <span className={isActive ? 'text-white' : 'text-navy-600'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${isActive ? 'text-white' : 'text-crimson-600'
                      }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
        <NavLink
          to="/profile"
          onClick={() => setDrawerOpen(false)}
          className={({ isActive }) =>
            `flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-sm transition-all duration-150 ${isActive
              ? 'bg-navy-900 font-semibold text-white shadow-[0_2px_8px_rgba(9,24,48,0.22)]'
              : 'font-medium text-navy-900 hover:bg-navy-50 hover:text-navy-950'
            }`
          }
        >
          {({ isActive }) => (
            <span className="flex items-center gap-3 min-w-0">
              <User
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-navy-600'}`}
                aria-hidden="true"
              />
              <span className="truncate">{t('โปรไฟล์', 'Profile')}</span>
            </span>
          )}
        </NavLink>
      </nav>

      <div className="space-y-2 border-t border-navy-200/70 bg-white p-3">
        {role === 'admin' && (
          <NavLink
            to="/admin/settings"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-navy-900 font-semibold text-white shadow-[0_2px_8px_rgba(9,24,48,0.22)]'
                  : 'font-medium text-navy-900 hover:bg-navy-50 hover:text-navy-950'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Settings
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-navy-600'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{t('ตั้งค่าระบบ', 'System Settings')}</span>
              </>
            )}
          </NavLink>
        )}
        <button
          type="button"
          onClick={handleSwitchAccount}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-crimson-200 bg-crimson-50/70 px-4 py-2 text-xs font-semibold text-crimson-700 transition-all duration-150 hover:border-crimson-600 hover:bg-crimson-600 hover:text-white active:scale-[0.985] whitespace-nowrap cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('ออกจากระบบ', 'Sign Out')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-navy-200/80 border-t-[3px] border-t-crimson-600 bg-white/95 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={handleToggleSidebar}
            aria-label={t('เปิด/ปิดเมนูนำทาง', 'Toggle navigation menu')}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-navy-800 transition-colors hover:bg-slate-100 hover:text-navy-950"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              navigate(dashboardPath);
            }}
            className="cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-600"
            aria-label={t('กลับสู่แดชบอร์ดหลัก Quality Center', 'Return to Quality Center main dashboard')}
          >
            <BrandLogo variant="sidebar" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <LanguageSwitcher />
          {/* Simulated Gmail / Outlook Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-label={t('เปิดการแจ้งเตือน Gmail / Outlook', 'Open notifications')}
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-navy-800 transition-colors hover:bg-slate-100 hover:text-navy-950"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-crimson-600 px-1 font-mono text-[10px] font-bold text-white shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setBellOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-40 mt-2 w-[340px] sm:w-[400px] overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
                    <div className="flex items-center justify-between gap-2 border-b border-navy-100 bg-navy-950 px-4 py-3 text-white">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-bold">
                          <Mail className="h-3.5 w-3.5 text-crimson-300" aria-hidden="true" />
                          <span>{t('แจ้งเตือนระบบ (Gmail / Outlook)', 'Mail Notifications')}</span>
                        </p>
                        <p className="truncate text-[10px] text-navy-200">{DEMO_MAIL_CHANNEL}</p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          <CheckCheck className="h-3 w-3" aria-hidden="true" />
                          <span>{t('อ่านแล้วทั้งหมด', 'Mark all read')}</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 divide-y divide-navy-100 overflow-y-auto">
                      {myNotifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-500">
                          {t('ยังไม่มีรายการแจ้งเตือนสำหรับบัญชีนี้', 'No notifications yet.')}
                        </p>
                      ) : (
                        myNotifications.slice(0, 20).map((ntf) => (
                          <div
                            key={ntf.id}
                            className={`p-3.5 transition-colors ${ntf.read ? 'bg-white' : 'bg-crimson-50/35'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenNotification(ntf)}
                                className="min-w-0 flex-1 cursor-pointer text-left"
                              >
                                <div className="flex items-center gap-1.5">
                                  {!ntf.read && (
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-crimson-600" />
                                  )}
                                  <span className="rounded bg-navy-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-navy-900">
                                    {ntf.projectCode}
                                  </span>
                                  <span className="truncate text-xs font-bold text-navy-950">
                                    {ntf.title}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                  {ntf.message}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                                  {formatThaiDateTime(ntf.createdAt, lang)} · {currentUser.email}
                                </p>
                              </button>

                              {ntf.hasIcs && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadIcsFromNotification(ntf)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-crimson-200 bg-white px-2 py-1 text-[11px] font-bold text-crimson-700 hover:bg-crimson-50"
                                >
                                  <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                                  <span>.ics</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <NavLink
              to="/profile"
              onClick={() => setDrawerOpen(false)}
              className="group inline-flex items-center gap-2 rounded-full bg-slate-100/80 py-1 pl-1 pr-3 text-xs font-medium text-navy-900 transition-colors hover:bg-slate-200/70 active:bg-navy-900 active:text-white"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-navy-700 shadow-2xs transition-colors group-active:bg-white/15 group-active:text-white">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="hidden max-w-[140px] truncate sm:inline">{currentUser.name}</span>
            </NavLink>
          </div>
        </header>

        <div className="flex min-w-0 flex-1">
          {sidebarOpen && (
            <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-navy-200/80 lg:bg-white">
              <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
                {sidebarContent}
              </div>
            </aside>
          )}

          {drawerOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-navy-950/60 backdrop-blur-[2px]"
                onClick={() => setDrawerOpen(false)}
                aria-hidden="true"
              />
              <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-navy-200/80 bg-white shadow-2xl">
                <div className="flex h-16 items-center justify-between border-b border-navy-200/80 border-t-[3px] border-t-crimson-600 px-4">
                  <BrandLogo variant="sidebar" />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label={t('ปิดเมนู', 'Close menu')}
                    className="rounded-lg border border-navy-200 bg-white p-1.5 text-navy-800 transition-colors hover:bg-navy-50 hover:text-navy-950 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
              </aside>
            </div>
          )}

          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl">{children}</div>
          </main>
        </div>
      </div>
    );
}
