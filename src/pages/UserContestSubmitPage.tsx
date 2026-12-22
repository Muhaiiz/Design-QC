import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  Globe,
  LayoutDashboard,
  Plus,
  Search,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DeadlineChip,
  ResultStatusBadge,
  ScopeBadge,
  SubmissionStatusBadge,
  VenueStatusBadge,
} from '../components/contest/ContestStatusBadges';
import { UserContestFormModal } from '../components/contest/UserContestFormModal';
import { UserExternalVenueModal } from '../components/contest/UserExternalVenueModal';
import { UserVenueDetailModal } from '../components/contest/UserVenueDetailModal';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  formatContestDate,
  getDaysRemaining,
  loadContestSubmissions,
  loadContestVenues,
  saveContestSubmissions,
  type ContestSubmission,
  type ContestVenue,
  type VenueScope,
  type VenueStatus,
} from '../utils/contestVenues';
import { formatThaiDateTime } from '../utils/workflowEngine';

type UserContestTab = 'overview' | 'internal' | 'external' | 'submissions';

export function UserContestSubmitPage() {
  const { id: routeProjectId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects, submitProjectToContest } = useQuality();

  const [venues] = useState<ContestVenue[]>(() => loadContestVenues());
  const [allSubmissions, setAllSubmissions] = useState<ContestSubmission[]>(() =>
    loadContestSubmissions(),
  );

  const [activeTab, setActiveTab] = useState<UserContestTab>(
    routeProjectId ? 'internal' : 'overview',
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VenueStatus>('all');
  const [subScopeFilter, setSubScopeFilter] = useState<'all' | VenueScope>('all');

  // Modals
  const [detailVenue, setDetailVenue] = useState<ContestVenue | null>(null);
  const [formContext, setFormContext] = useState<{
    venue: ContestVenue;
    existing?: ContestSubmission | null;
  } | null>(null);
  const [externalModalContext, setExternalModalContext] = useState<{
    existing?: ContestSubmission | null;
  } | null>(null);
  const [viewSubmission, setViewSubmission] = useState<ContestSubmission | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const myProjects = useMemo(() => {
    if (!currentUser) return [];
    return projects
      .filter((p) => p.ownerUserId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }, [projects, currentUser]);

  const routeProject = useMemo(
    () => (routeProjectId ? projects.find((p) => p.id === routeProjectId) ?? null : null),
    [routeProjectId, projects],
  );

  const mySubmissions = useMemo(() => {
    if (!currentUser) return [];
    return allSubmissions
      .filter((s) => s.submitterId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.submittedAt ?? b.updatedAt).getTime() -
          new Date(a.submittedAt ?? a.updatedAt).getTime(),
      );
  }, [allSubmissions, currentUser]);

  const persistSubmissions = (next: ContestSubmission[]) => {
    setAllSubmissions(next);
    saveContestSubmissions(next);
  };

  const upsertSubmission = (record: ContestSubmission, message: string) => {
    const exists = allSubmissions.some((s) => s.id === record.id);
    const next = exists
      ? allSubmissions.map((s) => (s.id === record.id ? record : s))
      : [record, ...allSubmissions];
    persistSubmissions(next);

    // Sync with QualityContext if project is eligible Closed and user confirmed submission
    if (record.submissionStatus !== 'draft') {
      const targetProject = projects.find((p) => p.id === record.projectId);
      if (targetProject && targetProject.status === 'Closed' && !targetProject.contestEntry?.submitted) {
        submitProjectToContest(record.projectId, `[${record.venueTitle}]`);
      }
    }

    setNotice(message);
  };

  // Dashboard Metrics (Requirement 1)
  const kpi = useMemo(() => {
    const openVenues = venues.filter((v) => v.status === 'open').length;
    const inProgress = mySubmissions.filter((s) => s.submissionStatus === 'draft').length;
    const waitingResults = mySubmissions.filter(
      (s) => s.submissionStatus !== 'draft' && s.resultStatus === 'pending',
    ).length;
    const awarded = mySubmissions.filter((s) => s.resultStatus === 'awarded').length;
    return {
      totalVenues: venues.length,
      openVenues,
      inProgress,
      waitingResults,
      awarded,
    };
  }, [venues, mySubmissions]);

  const openVenues = useMemo(
    () => venues.filter((v) => v.status === 'open'),
    [venues],
  );

  const urgentDeadlines = useMemo(() => {
    return openVenues
      .filter((v) => {
        const d = getDaysRemaining(v.closeDate);
        return d !== null && d >= 0 && d <= 30;
      })
      .sort((a, b) => (getDaysRemaining(a.closeDate) ?? 999) - (getDaysRemaining(b.closeDate) ?? 999));
  }, [openVenues]);

  const activeDrafts = useMemo(
    () => mySubmissions.filter((s) => s.submissionStatus === 'draft'),
    [mySubmissions],
  );

  const internalVenues = useMemo(
    () => venues.filter((v) => v.scope === 'internal'),
    [venues],
  );

  const externalVenues = useMemo(
    () => venues.filter((v) => v.scope === 'external'),
    [venues],
  );

  const mySelfAddedExternalSubmissions = useMemo(
    () => mySubmissions.filter((s) => s.isUserExternalVenue),
    [mySubmissions],
  );

  const filterVenueList = (list: ContestVenue[]) => {
    const q = search.trim().toLowerCase();
    return list.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.organizer.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  };

  const visibleInternalVenues = useMemo(
    () => filterVenueList(internalVenues),
    [internalVenues, search, statusFilter],
  );

  const visibleExternalVenues = useMemo(
    () => filterVenueList(externalVenues),
    [externalVenues, search, statusFilter],
  );

  const visibleSubmissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mySubmissions.filter((s) => {
      if (subScopeFilter !== 'all' && s.venueScope !== subScopeFilter) return false;
      if (!q) return true;
      return (
        s.projectTitle.toLowerCase().includes(q) ||
        s.projectCode.toLowerCase().includes(q) ||
        s.venueTitle.toLowerCase().includes(q) ||
        s.venueOrganizer.toLowerCase().includes(q)
      );
    });
  }, [mySubmissions, subScopeFilter, search]);

  const handleOpenVenueForm = (venue: ContestVenue) => {
    setDetailVenue(null);
    const existingDraft = mySubmissions.find(
      (s) => s.venueId === venue.id && s.submissionStatus === 'draft',
    );
    setFormContext({ venue, existing: existingDraft ?? null });
  };

  const handleResumeDraft = (sub: ContestSubmission) => {
    if (sub.isUserExternalVenue) {
      setExternalModalContext({ existing: sub });
      return;
    }
    const venue = venues.find((v) => v.id === sub.venueId);
    if (venue) {
      setFormContext({ venue, existing: sub });
    } else {
      setExternalModalContext({ existing: sub });
    }
  };

  const renderVenueCard = (venue: ContestVenue) => {
    const existingSub = mySubmissions.find((s) => s.venueId === venue.id);
    const canApply = venue.status === 'open';

    return (
      <div
        key={venue.id}
        className={`${CARD_CLASS} flex flex-col justify-between p-5 transition-colors hover:border-navy-300`}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <ScopeBadge scope={venue.scope} />
              <VenueStatusBadge status={venue.status} />
            </div>
            <div className="flex items-center gap-1.5">
              {canApply && <DeadlineChip closeDate={venue.closeDate} />}
              {existingSub && (
                <SubmissionStatusBadge status={existingSub.submissionStatus} />
              )}
            </div>
          </div>

          <p className="mt-2.5 truncate text-xs text-slate-500">{venue.organizer}</p>
          <h3 className="mt-0.5 text-base font-bold text-navy-950">{venue.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {venue.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>
                {t('ปิดรับ', 'Closes')}{' '}
                <strong className="font-semibold text-navy-900">
                  {formatContestDate(venue.closeDate, lang)}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>
                {t(
                  `Template ${venue.templateFields.length} ช่อง · เอกสาร ${venue.templateDocs.length} ฉบับ`,
                  `${venue.templateFields.length} fields · ${venue.templateDocs.length} docs`,
                )}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={() => setDetailVenue(venue)}
            className={BTN.secondarySm}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('ดูรายละเอียด', 'View Details')}</span>
          </button>

          <button
            type="button"
            disabled={!canApply}
            onClick={() => handleOpenVenueForm(venue)}
            className={canApply ? BTN.primarySm : BTN.secondarySm}
          >
            <span>
              {existingSub?.submissionStatus === 'draft'
                ? t('กรอกแบบฟอร์มต่อ', 'Continue Draft')
                : canApply
                  ? t('เลือกส่งผลงาน', 'Submit Work')
                  : venue.status === 'upcoming'
                    ? t('เร็วๆ นี้', 'Upcoming')
                    : t('ปิดรับแล้ว', 'Closed')}
            </span>
            {canApply && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>
    );
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace')} · {currentUser.department}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('ส่งผลงานเข้าประกวด (Contest Submission)', 'Contest Submission')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'เลือกเวทีประกวดภายในและภายนอกโรงพยาบาล เตรียมเอกสารตาม Template บันทึกร่าง และติดตามผลการตัดสิน',
              'Browse internal & external contests, complete venue templates, attach documents, and track results.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExternalModalContext({ existing: null })}
          className={BTN.violet}
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มเวทีประกวดภายนอกเอง', 'Add External Contest')}</span>
        </button>
      </div>

      {/* Pre-selected Project Banner (if accessed via /user/projects/:id/contest) */}
      {routeProject && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-200 bg-navy-50/60 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="rounded bg-navy-900 px-2 py-0.5 font-mono font-bold text-white">
              {routeProject.projectCode}
            </span>
            <p className="truncate font-semibold text-navy-950">
              {t('กำลังเลือกเวทีประกวดสำหรับโครงการ:', 'Selecting contest venue for:')}{' '}
              {routeProject.title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/user/projects/${routeProject.id}`)}
            className={BTN.secondarySm}
          >
            {t('ดูโครงการ', 'View Project')}
          </button>
        </div>
      )}

      {/* 4 KPI Dashboard Cards (Section 1) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('internal')}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('เวทีประกวดทั้งหมด', 'Total Venues')}
            </p>
            <p className="font-mono text-xl font-bold text-navy-950 tabular-nums">
              {kpi.totalVenues}
            </p>
            <p className="text-[11px] text-emerald-700">
              {t(`เปิดรับ ${kpi.openVenues} เวที`, `${kpi.openVenues} open now`)}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <FileEdit className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('กำลังดำเนินการส่ง', 'In Progress')}
            </p>
            <p className="font-mono text-xl font-bold text-amber-700 tabular-nums">
              {kpi.inProgress}
            </p>
            <p className="text-[11px] text-slate-500">{t('ฉบับร่างที่บันทึกไว้', 'Saved drafts')}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('รอประกาศผล', 'Awaiting Results')}
            </p>
            <p className="font-mono text-xl font-bold text-sky-700 tabular-nums">
              {kpi.waitingResults}
            </p>
            <p className="text-[11px] text-slate-500">{t('ส่งผลงานเรียบร้อยแล้ว', 'Submitted works')}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Award className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ผลงานที่ได้รับรางวัล', 'Awarded')}
            </p>
            <p className="font-mono text-xl font-bold text-emerald-700 tabular-nums">
              {kpi.awarded}
            </p>
            <p className="text-[11px] text-slate-500">{t('บันทึกผลแล้ว', 'Recorded wins')}</p>
          </div>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            {t('ปิด', 'Dismiss')}
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-navy-200/70">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'overview'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          <span>{t('ภาพรวม', 'Overview')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('internal')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'internal'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>
            {t(
              `เวทีประกวดภายใน (${internalVenues.length})`,
              `Internal Contest (${internalVenues.length})`,
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('external')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'external'
              ? 'border-crimson-600 text-crimson-700'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span>
            {t(
              `เวทีประกวดภายนอก (${externalVenues.length})`,
              `External Contest (${externalVenues.length})`,
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'submissions'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>
            {t(
              `ผลงานที่ส่งประกวดแล้ว (${mySubmissions.length})`,
              `My Submissions (${mySubmissions.length})`,
            )}
          </span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW DASHBOARD */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Upcoming Deadlines */}
            <div className={`${CARD_CLASS} p-5 lg:col-span-7`}>
              <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-navy-950">
                    {t('รายการประกวดที่ใกล้ถึงกำหนดส่ง', 'Upcoming Deadlines')}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-crimson-600">
                  {t(`${urgentDeadlines.length} เวที`, `${urgentDeadlines.length} venues`)}
                </span>
              </div>

              {urgentDeadlines.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  {t('ยังไม่มีเวทีที่ใกล้ปิดรับสมัครใน 30 วันนี้', 'No deadlines within the next 30 days.')}
                </p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {urgentDeadlines.map((venue) => (
                    <div
                      key={venue.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ScopeBadge scope={venue.scope} />
                          <DeadlineChip closeDate={venue.closeDate} />
                        </div>
                        <p className="truncate text-sm font-bold text-navy-950">{venue.title}</p>
                        <p className="text-xs text-slate-500">
                          {t('ปิดรับ', 'Closes')} {formatContestDate(venue.closeDate, lang)} ·{' '}
                          {venue.organizer}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailVenue(venue)}
                          className={BTN.secondarySm}
                        >
                          {t('รายละเอียด', 'Details')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenVenueForm(venue)}
                          className={BTN.primarySm}
                        >
                          {t('ส่งผลงาน', 'Submit')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* In-Progress Drafts */}
            <div className={`${CARD_CLASS} p-5 lg:col-span-5`}>
              <div className="flex items-center justify-between gap-2 border-b border-navy-100 pb-3">
                <div className="flex items-center gap-2">
                  <FileEdit className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-navy-950">
                    {t('ผลงานที่กำลังดำเนินการส่ง', 'Submissions In Progress')}
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-amber-700">
                  {activeDrafts.length}
                </span>
              </div>

              {activeDrafts.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-slate-500">
                    {t('ไม่มีแบบร่างที่ค้างอยู่', 'No drafts in progress.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('internal')}
                    className={`${BTN.secondarySm} mt-3`}
                  >
                    {t('เลือกเวทีเริ่มส่งผลงาน', 'Browse Open Venues')}
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {activeDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <ScopeBadge scope={draft.venueScope} />
                        <SubmissionStatusBadge status="draft" />
                      </div>
                      <p className="mt-2 truncate text-xs font-bold text-navy-950">
                        {draft.projectCode} · {draft.projectTitle}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-600">
                        {draft.venueTitle}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          {t('อัปเดต', 'Updated')} {formatThaiDateTime(draft.updatedAt, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleResumeDraft(draft)}
                          className={BTN.primarySm}
                        >
                          <span>{t('ดำเนินการต่อ', 'Continue')}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Open Venues Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-950">
                {t(
                  `เวทีประกวดที่เปิดรับสมัคร (${openVenues.length})`,
                  `Open Contest Venues (${openVenues.length})`,
                )}
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('internal')}
                className="text-xs font-semibold text-navy-700 hover:text-navy-950 cursor-pointer"
              >
                {t('ดูทั้งหมด →', 'View all →')}
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {openVenues.map((venue) => renderVenueCard(venue))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERNAL CONTEST VENUES */}
      {activeTab === 'internal' && (
        <div className="space-y-4">
          <div className={`${CARD_CLASS} flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between`}>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Building2 className="h-4 w-4 text-navy-700" />
              <span>
                {t(
                  'เวทีประกวดภายในโรงพยาบาล จัดการกำหนดการและ Template โดยผู้ดูแลระบบ',
                  'Internal hospital contests with templates managed by Admin.',
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                className={`${SELECT_CLASS} py-2 text-xs`}
              >
                <option value="all">{t('ทุกสถานะ', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับแล้ว', 'Closed')}</option>
              </select>
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ค้นหาเวทีภายใน...', 'Search internal venues...')}
                  className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
                />
              </div>
            </div>
          </div>

          {visibleInternalVenues.length === 0 ? (
            <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
              {t('ไม่พบเวทีประกวดภายในที่ตรงกับการค้นหา', 'No internal venues match your filter.')}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleInternalVenues.map((venue) => renderVenueCard(venue))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EXTERNAL CONTEST VENUES (Requirement 4 — Distinct UX) */}
      {activeTab === 'external' && (
        <div className="space-y-5">
          {/* Distinct External Contest Guidance Banner */}
          <div className="rounded-2xl border border-crimson-200 bg-crimson-50/60 p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-crimson-600 text-white">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-navy-950">
                    {t(
                      'แนวทางการส่งผลงานเวทีประกวดภายนอก (External Contest)',
                      'External Contest Submission Workflow',
                    )}
                  </h2>
                  <p className="max-w-2xl text-xs leading-relaxed text-slate-700">
                    {t(
                      'สำหรับเวทีประกวดภายนอกโรงพยาบาล ผู้ส่งผลงานต้องดำเนินการสมัครและส่งเอกสารผ่านเว็บไซต์หรือช่องทางของผู้จัดเอง จากนั้นกลับมาบันทึกข้อมูล แนบหลักฐานการส่ง และอัปเดตผลรางวัลในระบบ BPK — หากไม่พบเวทีในรายการ สามารถเพิ่มเวทีภายนอกด้วยตนเองได้ทันทีโดยไม่ต้องรอ Admin',
                      'Submit directly on the external organizer website, then record your entry, proof, and results in BPK. You can also add any unlisted external contest yourself.',
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setExternalModalContext({ existing: null })}
                className={`${BTN.primary} shrink-0`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t('เพิ่มเวทีภายนอกด้วยตนเอง', 'Add External Contest')}</span>
              </button>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-navy-950">
              {t('เวทีประกวดภายนอกที่แนะนำในระบบ', 'Recommended External Venues')}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                className={`${SELECT_CLASS} py-2 text-xs`}
              >
                <option value="all">{t('ทุกสถานะ', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับแล้ว', 'Closed')}</option>
              </select>
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ค้นหาเวทีภายนอก...', 'Search external venues...')}
                  className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
                />
              </div>
            </div>
          </div>

          {visibleExternalVenues.length === 0 ? (
            <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-500`}>
              {t('ไม่พบเวทีประกวดภายนอกที่ตรงกับการค้นหา', 'No external venues match your search.')}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleExternalVenues.map((venue) => renderVenueCard(venue))}
            </div>
          )}

          {/* User's Self-Added External Entries */}
          {mySelfAddedExternalSubmissions.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-navy-950">
                {t(
                  `เวทีประกวดภายนอกที่คุณเพิ่มด้วยตนเอง (${mySelfAddedExternalSubmissions.length})`,
                  `Your Self-Added External Contests (${mySelfAddedExternalSubmissions.length})`,
                )}
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {mySelfAddedExternalSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className={`${CARD_CLASS} flex flex-col justify-between border-crimson-200/70 p-5`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <ScopeBadge scope="external" />
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {t('เพิ่มด้วยตนเอง', 'Self-Added')}
                          </span>
                        </div>
                        <ResultStatusBadge
                          status={sub.resultStatus}
                          awardTitle={sub.awardTitle}
                        />
                      </div>
                      <h4 className="mt-2.5 text-base font-bold text-navy-950">
                        {sub.venueTitle}
                      </h4>
                      <p className="text-xs text-slate-500">{sub.venueOrganizer}</p>
                      <p className="mt-2 text-xs text-navy-900">
                        <span className="text-slate-500">{t('โครงการ:', 'Project:')}</span>{' '}
                        <strong>{sub.projectCode}</strong> · {sub.projectTitle}
                      </p>
                      {sub.awardTitle && (
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          {sub.awardTitle}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      {sub.venueWebsiteUrl ? (
                        <a
                          href={sub.venueWebsiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          <span>{t('เว็บไซต์เวที', 'Portal')}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {sub.externalReferenceCode || '-'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setExternalModalContext({ existing: sub })}
                        className={BTN.secondarySm}
                      >
                        <span>{t('จัดการ / อัปเดตผล', 'Manage & Update Result')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY SUBMISSIONS TRACKING (Requirement 3.4) */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          <div className={`${CARD_CLASS} flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between`}>
            <div className="inline-flex items-center gap-1 self-start rounded-xl border border-navy-200/80 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setSubScopeFilter('all')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  subScopeFilter === 'all'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                }`}
              >
                {t(`ทั้งหมด (${mySubmissions.length})`, `All (${mySubmissions.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setSubScopeFilter('internal')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  subScopeFilter === 'internal'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                }`}
              >
                {t('ภายใน', 'Internal')}
              </button>
              <button
                type="button"
                onClick={() => setSubScopeFilter('external')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  subScopeFilter === 'external'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                }`}
              >
                {t('ภายนอก', 'External')}
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('ค้นหาโครงการ หรือชื่อเวที...', 'Search project or venue...')}
                className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
              />
            </div>
          </div>

          <div className={`${CARD_CLASS} overflow-hidden`}>
            {visibleSubmissions.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-500">
                  {t('ยังไม่มีรายการผลงานที่ส่งประกวด', 'No contest submissions yet.')}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('internal')}
                    className={BTN.primarySm}
                  >
                    {t('เลือกเวทีประกวดภายใน', 'Browse Internal Venues')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExternalModalContext({ existing: null })}
                    className={BTN.secondarySm}
                  >
                    {t('เพิ่มเวทีประกวดภายนอกเอง', 'Add External Contest')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-navy-100 bg-navy-50/60 text-[11px] font-bold uppercase tracking-wide text-navy-700">
                      <th className="px-4 py-3">{t('ชื่อโครงการ', 'Project')}</th>
                      <th className="px-4 py-3">{t('ชื่อเวทีประกวด', 'Contest Venue')}</th>
                      <th className="px-4 py-3">{t('วันที่ส่ง', 'Submitted')}</th>
                      <th className="px-4 py-3">{t('วันประกาศผล', 'Announcement')}</th>
                      <th className="px-4 py-3">{t('สถานะการส่ง', 'Status')}</th>
                      <th className="px-4 py-3">{t('ผลการประกวด', 'Result')}</th>
                      <th className="px-4 py-3 text-right">{t('จัดการ', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleSubmissions.map((sub) => (
                      <tr key={sub.id} className="transition-colors hover:bg-navy-50/30">
                        <td className="px-4 py-3.5">
                          <span className="rounded bg-navy-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-navy-800">
                            {sub.projectCode}
                          </span>
                          <p className="mt-1 max-w-xs truncate font-bold text-navy-950">
                            {sub.projectTitle}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <ScopeBadge scope={sub.venueScope} />
                            {sub.isUserExternalVenue && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {t('เพิ่มเอง', 'Self')}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 max-w-[220px] truncate font-semibold text-navy-900">
                            {sub.venueTitle}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {sub.submittedAt
                            ? formatThaiDateTime(sub.submittedAt, lang)
                            : t('ยังไม่ส่ง (ร่าง)', 'Draft')}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-navy-900">
                          {formatContestDate(sub.venueAnnounceDate, lang)}
                        </td>
                        <td className="px-4 py-3.5">
                          <SubmissionStatusBadge status={sub.submissionStatus} />
                        </td>
                        <td className="px-4 py-3.5">
                          <ResultStatusBadge
                            status={sub.resultStatus}
                            awardTitle={sub.awardTitle}
                          />
                          {sub.awardTitle && (
                            <p className="mt-0.5 max-w-[180px] truncate text-[11px] font-medium text-emerald-700">
                              {sub.awardTitle}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {sub.submissionStatus === 'draft' ? (
                            <button
                              type="button"
                              onClick={() => handleResumeDraft(sub)}
                              className={BTN.primarySm}
                            >
                              <span>{t('กรอกต่อ', 'Resume')}</span>
                            </button>
                          ) : sub.venueScope === 'external' ? (
                            <button
                              type="button"
                              onClick={() => setExternalModalContext({ existing: sub })}
                              className={BTN.secondarySm}
                            >
                              <span>{t('จัดการ / อัปเดตผล', 'Update Result')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setViewSubmission(sub)}
                              className={BTN.secondarySm}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>{t('ดูรายละเอียด', 'View')}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 1: Venue Details (3.2) */}
      {detailVenue && (
        <UserVenueDetailModal
          venue={detailVenue}
          onClose={() => setDetailVenue(null)}
          onSelectForSubmission={handleOpenVenueForm}
        />
      )}

      {/* Modal 2: Dynamic Template Submission Form (3.3) */}
      {formContext && (
        <UserContestFormModal
          venue={formContext.venue}
          existingSubmission={formContext.existing}
          userProjects={myProjects}
          defaultProjectId={routeProjectId}
          currentUser={currentUser}
          onClose={() => setFormContext(null)}
          onSaveDraft={(draft) => {
            upsertSubmission(
              draft,
              t(`บันทึกร่างสำหรับเวที "${draft.venueTitle}" เรียบร้อยแล้ว`, 'Draft saved.'),
            );
            setFormContext(null);
          }}
          onConfirmSubmit={(submitted) => {
            upsertSubmission(
              submitted,
              t(
                `ยืนยันส่งผลงานเข้าประกวดเวที "${submitted.venueTitle}" เรียบร้อยแล้ว`,
                'Contest submission confirmed.',
              ),
            );
            setFormContext(null);
            setActiveTab('submissions');
          }}
        />
      )}

      {/* Modal 3: User Self-Added External Contest (4) */}
      {externalModalContext && (
        <UserExternalVenueModal
          existingSubmission={externalModalContext.existing}
          userProjects={myProjects}
          defaultProjectId={routeProjectId}
          currentUser={currentUser}
          onClose={() => setExternalModalContext(null)}
          onSave={(record) => {
            upsertSubmission(
              record,
              externalModalContext.existing
                ? t(`อัปเดตข้อมูลเวทีภายนอก "${record.venueTitle}" เรียบร้อยแล้ว`, 'External contest updated.')
                : t(`บันทึกการส่งประกวดเวทีภายนอก "${record.venueTitle}" เรียบร้อยแล้ว`, 'External contest saved.'),
            );
            setExternalModalContext(null);
            setActiveTab('submissions');
          }}
        />
      )}

      {/* Modal 4: Read-only Internal Submission View */}
      {viewSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-navy-100 px-6 py-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ScopeBadge scope={viewSubmission.venueScope} />
                  <SubmissionStatusBadge status={viewSubmission.submissionStatus} />
                  <ResultStatusBadge
                    status={viewSubmission.resultStatus}
                    awardTitle={viewSubmission.awardTitle}
                  />
                </div>
                <h2 className="text-lg font-bold text-navy-950">
                  {viewSubmission.projectCode} · {viewSubmission.projectTitle}
                </h2>
                <p className="text-xs text-slate-500">{viewSubmission.venueTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewSubmission(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-navy-100 bg-slate-50/70 p-3.5">
                <div>
                  <p className="text-[11px] text-slate-500">{t('วันที่ส่งผลงาน', 'Submitted At')}</p>
                  <p className="mt-0.5 font-bold text-navy-950">
                    {viewSubmission.submittedAt
                      ? formatThaiDateTime(viewSubmission.submittedAt, lang)
                      : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">{t('วันประกาศผล', 'Announcement Date')}</p>
                  <p className="mt-0.5 font-bold text-navy-950">
                    {formatContestDate(viewSubmission.venueAnnounceDate, lang)}
                  </p>
                </div>
              </div>

              {viewSubmission.awardTitle && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="font-bold text-emerald-900">{viewSubmission.awardTitle}</p>
                  {viewSubmission.resultNote && (
                    <p className="mt-1 text-emerald-800">{viewSubmission.resultNote}</p>
                  )}
                </div>
              )}

              {Object.keys(viewSubmission.fieldValues).length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-navy-900">
                    {t('ข้อมูลที่ส่งตาม Template', 'Submitted Form Data')}
                  </p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {Object.entries(viewSubmission.fieldValues).map(([k, v]) => {
                      const venueObj = venues.find((vn) => vn.id === viewSubmission.venueId);
                      const label =
                        venueObj?.templateFields.find((f) => f.id === k)?.label ?? k;
                      return (
                        <div key={k} className="px-4 py-2.5">
                          <p className="font-semibold text-slate-500">{label}</p>
                          <p className="mt-0.5 whitespace-pre-line text-navy-950">{v || '-'}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {viewSubmission.attachments.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-navy-900">
                    {t('เอกสารแนบ', 'Uploaded Documents')}
                  </p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {viewSubmission.attachments.map((att) => (
                      <div key={att.id} className="flex items-center justify-between px-4 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-950">{att.docName}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {att.fileName} · {att.fileSizeLabel}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-navy-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setViewSubmission(null)}
                className={BTN.secondary}
              >
                {t('ปิด', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
