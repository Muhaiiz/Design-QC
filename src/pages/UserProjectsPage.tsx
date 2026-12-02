import {
  Calendar,
  Eye,
  FileEdit,
  FilePlus2,
  FolderKanban,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { PdcaStep, QualityProject } from '../types/quality';
import {
  PROJECT_CATEGORIES,
  canUserEditAbstract,
  canUserSubmitFinal,
  canUserSubmitFull,
  formatThaiDate,
  formatThaiDateTime,
} from '../utils/workflowEngine';

export function UserProjectsPage() {
  const navigate = useNavigate();
  const { currentUser, projects } = useQuality();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stepFilter, setStepFilter] = useState<'all' | PdcaStep>('all');

  const myProjects = useMemo(
    () => (currentUser ? projects.filter((p) => p.ownerUserId === currentUser.id) : []),
    [projects, currentUser],
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myProjects.filter((p) => {
      if (stepFilter !== 'all' && p.currentStep !== stepFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [myProjects, stepFilter, categoryFilter, searchQuery]);

  const getPrimaryAction = (project: QualityProject) => {
    if (canUserEditAbstract(project)) {
      return {
        label:
          project.status === 'Draft'
            ? t('แก้ไข / ส่งแผนงาน', 'Edit / Submit Plan')
            : t('แก้ไขตามข้อเสนอแนะ', 'Revise per Feedback'),
        icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/edit`),
      };
    }
    if (canUserSubmitFull(project)) {
      return {
        label: t('ส่งผลงานฉบับเต็ม (PDF/PPT → Judge)', 'Submit Full Work (PDF/PPT → Judge)'),
        icon: <Upload className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/full-submission`),
      };
    }
    if (canUserSubmitFinal(project)) {
      return {
        label:
          project.status === 'Final Revision Required'
            ? t('แก้ไขเอกสารฉบับสุดท้าย (Step 4)', 'Revise Final File (Step 4)')
            : t('ยืนยันไฟล์เดิม / แก้ไขไฟล์ (CLOSED)', 'Confirm / Edit Final File (CLOSED)'),
        icon: <Send className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: () => navigate(`/user/projects/${project.id}/final-submission`),
      };
    }
    return null;
  };

  const hasActiveFilter =
    stepFilter !== 'all' || categoryFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      <PageBackTop />
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace (User)')} ·{' '}
            {currentUser?.department}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('โครงการของฉัน', 'My Projects')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'ติดตามความคืบหน้า PDCA รายโครงการ ตรวจสอบนัดหมาย ข้อเสนอแนะ และส่งเอกสารต่อได้ทันที',
              'Track PDCA progress, review schedules and feedback, and continue project submissions.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/user/submit')}
          className={BTN.primary}
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>{t('ส่งบทคัดย่อโครงการใหม่', 'Submit New Project Abstract')}</span>
        </button>
      </div>

      {/* Filters & Step Tabs */}
      <div className={`${CARD_CLASS} space-y-3 p-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ค้นหารหัสโครงการ ชื่อโครงการ หรือหน่วยงาน...',
                'Search project code, title, or department...',
              )}
              className={`${INPUT_CLASS} h-[42px] pl-10`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t('กรองตามประเภทผลงาน', 'Filter by category')}
            className={`${SELECT_CLASS} h-[42px]`}
          >
            <option value="all">{t('ทุกประเภทผลงาน', 'All Categories')}</option>
            {PROJECT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setStepFilter('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-navy-50 hover:text-navy-950"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ล้างตัวกรอง', 'Clear')}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-navy-100 pt-3">
          {(['all', 1, 2, 3, 4] as const).map((stepValue) => {
            const active = stepFilter === stepValue;
            const count =
              stepValue === 'all'
                ? myProjects.length
                : myProjects.filter((p) => p.currentStep === stepValue).length;
            return (
              <button
                key={String(stepValue)}
                type="button"
                onClick={() => setStepFilter(stepValue)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-2xs'
                    : 'bg-navy-50/70 text-navy-800 hover:bg-navy-100'
                }`}
              >
                {stepValue === 'all' ? t('ทั้งหมด', 'All') : `Step ${stepValue}`} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Project Cards List */}
      {filteredProjects.length === 0 ? (
        <div className={`${CARD_CLASS} px-6 py-12 text-center`}>
          <FolderKanban className="mx-auto h-9 w-9 text-navy-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-navy-950">
            {myProjects.length === 0
              ? t('คุณยังไม่มีโครงการในระบบ', 'You have no projects yet')
              : t('ไม่พบโครงการที่ตรงกับเงื่อนไข', 'No projects match your filter')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {myProjects.length === 0
              ? t(
                  'เริ่มต้นส่งบทคัดย่อโครงการพัฒนาคุณภาพแรกของคุณได้เลย',
                  'Start by submitting your first quality improvement abstract.',
                )
              : t('ลองเปลี่ยนคำค้นหาหรือตัวกรองขั้นตอน PDCA', 'Try adjusting your search or filter.')}
          </p>
          {myProjects.length === 0 && (
            <button
              type="button"
              onClick={() => navigate('/user/submit')}
              className={`${BTN.primary} mt-4`}
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('ส่งบทคัดย่อโครงการใหม่', 'Submit New Project Abstract')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => {
            const action = getPrimaryAction(project);
            const nextAppointment = project.finalAppointment ?? project.planAppointment;

            return (
              <article
                key={project.id}
                className={`${CARD_CLASS} p-5 transition-colors hover:border-navy-300`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70 tabular-nums">
                        {project.projectCode}
                      </span>
                      <StatusBadge status={project.status} />
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/user/projects/${project.id}`)}
                      className="mt-2 block cursor-pointer text-left text-base font-bold text-navy-950 hover:text-crimson-600 hover:underline"
                    >
                      {project.title}
                    </button>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>{project.category} · {project.department}</span>
                      <span className="tabular-nums">
                        · {t('อัปเดตล่าสุด', 'Updated')} {formatThaiDateTime(project.updatedAt, lang)}
                      </span>
                      {nextAppointment && (
                        <span className="inline-flex items-center gap-1 font-medium text-navy-800 tabular-nums">
                          · <Calendar className="h-3 w-3 text-crimson-600" aria-hidden="true" />
                          {formatThaiDate(nextAppointment.date, lang)} {nextAppointment.timeSlot}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {action && (
                      <button
                        type="button"
                        onClick={action.onClick}
                        className={BTN.actionBlueSm}
                      >
                        {action.icon}
                        <span>{action.label}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/user/projects/${project.id}`)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ดูรายละเอียด', 'View Details')}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
