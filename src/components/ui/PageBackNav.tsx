import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuality } from '../../context/QualityContext';
import { getBackDestination } from '../../utils/workflowEngine';
import { BTN } from './uiTokens';

interface PageBackNavProps {
  customTo?: string;
  customLabel?: string;
  className?: string;
}

interface BreadcrumbCrumb {
  label: string;
  to?: string;
}

function getUserBreadcrumbs(
  pathname: string,
  t: (th: string, en: string) => string,
): BreadcrumbCrumb[] | null {
  const dash: BreadcrumbCrumb = {
    label: t('แดชบอร์ด', 'Dashboard'),
    to: '/user/dashboard',
  };
  const projects: BreadcrumbCrumb = {
    label: t('โครงการ', 'Projects'),
    to: '/user/projects',
  };

  if (pathname === '/user/projects') {
    return [dash, { label: t('โครงการ', 'Projects') }];
  }
  if (pathname === '/user/submit') {
    return [dash, { label: t('ส่งแผนงาน / บทคัดย่อ', 'Submit Plan') }];
  }
  if (pathname === '/user/contest') {
    return [dash, { label: t('ส่งผลงานเข้าประกวด', 'Submit to Contest') }];
  }
  if (pathname === '/user/contest/status') {
    return [
      dash,
      { label: t('ส่งผลงานเข้าประกวด', 'Submit to Contest'), to: '/user/contest' },
      { label: t('ติดตามสถานะ', 'Track Status') },
    ];
  }
  if (pathname === '/user/history') {
    return [dash, { label: t('ประวัติผลงานทั้งหมด', 'Project History') }];
  }
  if (/^\/user\/history\/[^/]+$/.test(pathname)) {
    return [
      dash,
      { label: t('ประวัติผลงานทั้งหมด', 'Project History'), to: '/user/history' },
      { label: t('ประวัติโครงการ', 'History Detail') },
    ];
  }
  if (/^\/user\/projects\/[^/]+\/edit$/.test(pathname)) {
    return [dash, projects, { label: t('แก้ไขแผนงาน', 'Edit Plan') }];
  }
  if (/^\/user\/projects\/[^/]+\/full-submission$/.test(pathname)) {
    return [dash, projects, { label: t('ส่งผลงานฉบับเต็ม', 'Full Submission') }];
  }
  if (/^\/user\/projects\/[^/]+\/final-submission$/.test(pathname)) {
    return [dash, projects, { label: t('ยืนยันไฟล์ฉบับสุดท้าย', 'Final Submission') }];
  }
  if (/^\/user\/projects\/[^/]+\/contest$/.test(pathname)) {
    return [dash, projects, { label: t('ส่งผลงานเข้าประกวด', 'Submit to Contest') }];
  }
  if (/^\/user\/projects\/[^/]+$/.test(pathname)) {
    return [dash, projects, { label: t('รายละเอียดโครงการ', 'Project Detail') }];
  }
  return null;
}

function getWorkingTeamBreadcrumbs(
  pathname: string,
  t: (th: string, en: string) => string,
): BreadcrumbCrumb[] | null {
  const dash: BreadcrumbCrumb = {
    label: t('แดชบอร์ด', 'Dashboard'),
    to: '/judge/dashboard',
  };
  const tasks: BreadcrumbCrumb = {
    label: t('งานที่ได้รับมอบหมาย', 'Assigned Tasks'),
    to: '/judge/tasks',
  };

  if (pathname === '/judge/tasks' || pathname === '/judge/abstracts' || pathname === '/judge/full-reviews') {
    return [dash, { label: t('งานที่ได้รับมอบหมาย', 'Assigned Tasks') }];
  }
  if (pathname === '/judge/history') {
    return [dash, { label: t('ประวัติการตรวจ', 'Inspection History') }];
  }
  if (/^\/judge\/abstracts\/[^/]+$/.test(pathname)) {
    return [dash, tasks, { label: t('ตรวจ PLAN', 'Review PLAN') }];
  }
  if (/^\/judge\/full-reviews\/[^/]+$/.test(pathname)) {
    return [dash, tasks, { label: t('ตรวจ STUDY', 'Review STUDY') }];
  }
  if (/^\/judge\/projects\/[^/]+$/.test(pathname)) {
    return [dash, tasks, { label: t('รายละเอียดโครงการ', 'Project Detail') }];
  }
  return null;
}

function getAdminBreadcrumbs(
  pathname: string,
  t: (th: string, en: string) => string,
): BreadcrumbCrumb[] | null {
  const dash: BreadcrumbCrumb = {
    label: t('หน้าหลัก', 'Home'),
    to: '/admin/home',
  };
  const projects: BreadcrumbCrumb = {
    label: t('จัดการโครงการ', 'Manage Projects'),
    to: '/admin/projects',
  };

  if (pathname === '/admin/dashboard') {
    return [dash, { label: t('แดชบอร์ด', 'Dashboard') }];
  }
  if (pathname === '/admin/projects') {
    return [dash, { label: t('จัดการโครงการ', 'Manage Projects') }];
  }
  if (/^\/admin\/projects\/[^/]+$/.test(pathname)) {
    return [dash, projects, { label: t('รายละเอียดโครงการ', 'Project Detail') }];
  }
  if (
    pathname === '/admin/document-review' ||
    pathname === '/admin/abstract-review' ||
    pathname === '/admin/full-review'
  ) {
    return [dash, { label: t('ตรวจสอบเอกสาร', 'Document Review') }];
  }
  if (/^\/admin\/document-review\/[^/]+$/.test(pathname)) {
    return [
      dash,
      { label: t('ตรวจสอบเอกสาร', 'Document Review'), to: '/admin/document-review' },
      { label: t('พิจารณาเอกสาร', 'Review Detail') },
    ];
  }
  if (pathname === '/admin/contests') {
    return [dash, { label: t('จัดการเวทีประกวด', 'Manage Contests') }];
  }
  if (pathname === '/admin/contests/new') {
    return [
      dash,
      { label: t('จัดการเวทีประกวด', 'Manage Contests'), to: '/admin/contests' },
      { label: t('เพิ่มเวทีประกวดใหม่', 'Add Contest Venue') },
    ];
  }
  if (/^\/admin\/contests\/[^/]+\/edit$/.test(pathname)) {
    return [
      dash,
      { label: t('จัดการเวทีประกวด', 'Manage Contests'), to: '/admin/contests' },
      { label: t('แก้ไขเวทีประกวด', 'Edit Contest Venue') },
    ];
  }
  if (pathname === '/admin/working-team') {
    return [dash, { label: t('จัดการ Working Team', 'Manage Working Team') }];
  }
  if (pathname === '/admin/history') {
    return [dash, { label: t('ประวัติผลงานทั้งหมด', 'All Project History') }];
  }
  if (pathname === '/admin/settings' || pathname === '/admin/users') {
    return [dash, { label: t('ตั้งค่าระบบ', 'System Settings') }];
  }
  if (pathname === '/admin/export') {
    return [dash, { label: 'Export Excel / CSV' }];
  }
  return null;
}

export function PageBackTop({ customTo, customLabel, className = '' }: PageBackNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser } = useQuality();

  const userCrumbs =
    currentUser?.role === 'user' ? getUserBreadcrumbs(location.pathname, t) : null;
  const workingTeamCrumbs =
    currentUser?.role === 'judge' ? getWorkingTeamBreadcrumbs(location.pathname, t) : null;
  const adminCrumbs =
    currentUser?.role === 'admin' ? getAdminBreadcrumbs(location.pathname, t) : null;

  const profileCrumbs: BreadcrumbCrumb[] | null =
    location.pathname === '/profile' && currentUser
      ? [
          {
            label:
              currentUser.role === 'admin'
                ? t('หน้าหลัก', 'Home')
                : t('แดชบอร์ด', 'Dashboard'),
            to:
              currentUser.role === 'admin'
                ? '/admin/home'
                : currentUser.role === 'judge'
                  ? '/judge/dashboard'
                  : '/user/dashboard',
          },
          { label: t('โปรไฟล์และการตั้งค่า', 'Profile & Settings') },
        ]
      : null;

  const crumbs = userCrumbs ?? workingTeamCrumbs ?? adminCrumbs ?? profileCrumbs;
  if (crumbs && crumbs.length > 0) {
    return (
      <nav
        aria-label="Breadcrumb"
        className={`mb-2 flex flex-wrap items-center gap-2 text-sm ${className}`}
      >
        {crumbs.map((crumb, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-2">
              {idx > 0 && (
                <span className="text-slate-300 select-none" aria-hidden="true">
                  /
                </span>
              )}
              {crumb.to && !isLast ? (
                <button
                  type="button"
                  onClick={() => navigate(crumb.to!)}
                  data-testid={idx === 0 ? 'page-back-top' : undefined}
                  className="cursor-pointer font-medium text-slate-500 transition-colors hover:text-navy-900"
                >
                  {crumb.label}
                </button>
              ) : (
                <span className="font-semibold text-navy-900">{crumb.label}</span>
              )}
            </span>
          );
        })}
      </nav>
    );
  }

  const destination = currentUser
    ? getBackDestination(currentUser.role, location.pathname, lang)
    : {
        to: '/',
        label: t('หน้าข้อมูลแนะนำระบบ', 'Home'),
        buttonText: t('ย้อนกลับไปหน้าข้อมูลแนะนำระบบ', 'Back to Home'),
      };

  const targetTo = customTo ?? destination.to;
  const buttonText = customLabel ?? destination.buttonText;

  return (
    <div className={`mb-2 ${className}`}>
      <button
        type="button"
        onClick={() => navigate(targetTo)}
        data-testid="page-back-top"
        className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg py-1 pr-2 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900"
      >
        <ArrowLeft
          className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        <span>{buttonText}</span>
      </button>
    </div>
  );
}

export function PageBackBottom(_props: PageBackNavProps) {
  return null;
}
