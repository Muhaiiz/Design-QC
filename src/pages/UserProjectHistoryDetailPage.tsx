import { Eye, History } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge, StepTextLabel } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { UserRole } from '../types/quality';
import { formatThaiDateTime } from '../utils/workflowEngine';

function getRoleBadge(role: UserRole, t: (th: string, en: string) => string) {
  switch (role) {
    case 'admin':
      return {
        label: 'Admin',
        className: 'bg-amber-50 text-amber-800 ring-amber-200/80',
      };
    case 'judge':
      return {
        label: 'Working Team',
        className: 'bg-indigo-50 text-indigo-800 ring-indigo-200/80',
      };
    default:
      return {
        label: t('ผู้ส่งผลงาน', 'User'),
        className: 'bg-sky-50 text-sky-800 ring-sky-200/80',
      };
  }
}

export function UserProjectHistoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects } = useQuality();
  const { lang, t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="space-y-6">
        <PageBackTop
          customTo="/user/history"
          customLabel={t('ย้อนกลับไปประวัติผลงานทั้งหมด', 'Back to Project History')}
        />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลประวัติโครงการที่ระบุ', 'Project history not found.')}
        </div>
        <PageBackBottom
          customTo="/user/history"
          customLabel={t('ย้อนกลับไปประวัติผลงานทั้งหมด', 'Back to Project History')}
        />
      </div>
    );
  }

  const orderedHistory = [...project.history].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <div className="space-y-6">
      <PageBackTop
        customTo="/user/history"
        customLabel={t('ย้อนกลับไปประวัติผลงานทั้งหมด', 'Back to Project History')}
      />

      {/* Project Header Card */}
      <div className={`${CARD_CLASS} p-6`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-xs font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                {project.projectCode}
              </span>
              <StepTextLabel step={project.currentStep} />
              <StatusBadge status={project.status} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-navy-950">{project.title}</h1>
            <p className="text-xs text-slate-500 tabular-nums">
              {project.category} · {project.department} · {t('อัปเดตล่าสุด', 'Updated')}{' '}
              {formatThaiDateTime(project.updatedAt, lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/user/projects/${project.id}`)}
            className={BTN.secondary}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>{t('เปิดหน้าโครงการ', 'Open Project')}</span>
          </button>
        </div>
      </div>

      {/* Chronological Timeline */}
      <section className={`${CARD_CLASS} p-6`}>
        <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-crimson-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-950">
              {t(
                `ลำดับเหตุการณ์ของโครงการ (${orderedHistory.length} รายการ)`,
                `Project Timeline (${orderedHistory.length})`,
              )}
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {t('เรียงจากล่าสุดไปเก่าสุด', 'Latest first')}
          </span>
        </div>

        {orderedHistory.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            {t('ยังไม่มีประวัติการดำเนินการ', 'No activity history yet.')}
          </p>
        ) : (
          <ol className="relative ml-2 mt-5 space-y-5 border-l-2 border-navy-100 pl-5">
            {orderedHistory.map((ev, evIdx) => {
              const roleMeta = getRoleBadge(ev.actorRole, t);
              return (
                <li key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                      evIdx === 0 ? 'bg-blue-600' : 'bg-navy-300'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-sm font-semibold text-navy-950">{ev.action}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${roleMeta.className}`}
                        >
                          {roleMeta.label}
                        </span>
                        <span>{ev.actorName}</span>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                      {formatThaiDateTime(ev.createdAt, lang)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={() => navigate('/user/history')}
          className={BTN.secondary}
        >
          <span>{t('ย้อนกลับ', 'Back')}</span>
        </button>
      </div>

      <PageBackBottom
        customTo="/user/history"
        customLabel={t('ย้อนกลับไปประวัติผลงานทั้งหมด', 'Back to Project History')}
      />
    </div>
  );
}
