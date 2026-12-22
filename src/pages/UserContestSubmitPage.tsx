import {
  AlertCircle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileEdit,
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

    if (record.submissionStatus !== 'draft') {
      const targetProject = projects.find((p) => p.id === record.projectId);
      if (
        targetProject &&
        targetProject.status === 'Closed' &&
        !targetProject.contestEntry?.submitted
      ) {
        submitProjectToContest(record.projectId, `[${record.venueTitle}]`);
      }
    }

    setNotice(message);
  };

  const kpi = useMemo(() => {
    const inProgress = mySubmissions.filter((s) => s.submissionStatus === 'draft').length;
    const waitingResults = mySubmissions.filter(
      (s) => s.submissionStatus !== 'draft' && s.resultStatus === 'pending',
    ).length;
    const awarded = mySubmissions.filter((s) => s.resultStatus === 'awarded').length;
    return {
      totalVenues: venues.length,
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
      .sort(
        (a, b) => (getDaysRemaining(a.closeDate) ?? 999) - (getDaysRemaining(b.closeDate) ?? 999),
      );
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

  const renderVenueRowCard = (venue: ContestVenue) => {
    const existingSub = mySubmissions.find((s) => s.venueId === venue.id);
    const canApply = venue.status === 'open';
    const isInternal = venue.scope === 'internal';

    return (
      <div
        key={venue.id}
        onClick={() => setDetailVenue(venue)}
        className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-navy-200/70 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(9,24,48,0.03)] transition-all hover:border-navy-400 hover:shadow-[0_4px_12px_-4px_rgba(9,24,48,0.1)] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* Left: Title + Status + Clean Metadata */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-bold text-navy-950 transition-colors group-hover:text-navy-700">
              {venue.title}
            </h3>
            <VenueStatusBadge status={venue.status} />
            {canApply && <DeadlineChip closeDate={venue.closeDate} />}
            {existingSub && <SubmissionStatusBadge status={existingSub.submissionStatus} />}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span
              className={`inline-flex items-center gap-1 font-semibold ${isInternal ? 'text-navy-700' : 'text-crimson-600'
                }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${isInternal ? 'bg-navy-600' : 'bg-crimson-500'
                  }`}
              />
              {isInternal ? t('ภายใน', 'Internal') : t('ภายนอก', 'External')}
            </span>
            <span className="text-slate-300">·</span>
            <span className="truncate">{venue.organizer}</span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">
              {t('ปิดรับ', 'Closes')} {formatContestDate(venue.closeDate, lang)}
            </span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">
              {t(
                `Template ${venue.templateFields.length}/${venue.templateDocs.length}`,
                `Template ${venue.templateFields.length}/${venue.templateDocs.length}`,
              )}
            </span>
          </div>
        </div>

        {/* Right: Clean Actions */}
        <div
          className="flex shrink-0 items-center justify-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setDetailVenue(venue)}
            className={BTN.secondarySm}
          >
            {t('รายละเอียด', 'Details')}
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={() => handleOpenVenueForm(venue)}
            className={canApply ? BTN.primarySm : BTN.secondarySm}
          >
            {existingSub?.submissionStatus === 'draft'
              ? t('กรอกต่อ', 'Continue')
              : canApply
                ? t('ส่งผลงาน', 'Submit')
                : venue.status === 'upcoming'
                  ? t('เร็วๆ นี้', 'Soon')
                  : t('ปิดรับแล้ว', 'Closed')}
          </button>
        </div>
      </div>
    );
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-5">
      <PageBackTop />

      {/* Clean Executive Header (Matches Admin) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-crimson-600">
            {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace')} · {currentUser.department}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('ส่งผลงานเข้าประกวด', 'Contest Submission')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t(
              'เลือกเวทีประกวดภายในและภายนอกโรงพยาบาล กรอกข้อมูลตาม Template และติดตามผลการตัดสิน',
              'Browse internal & external contests, complete templates, and track results.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExternalModalContext({ existing: null })}
          className={BTN.primary}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มเวทีประกวดภายนอกเอง', 'Add External Contest')}</span>
        </button>
      </div>

      {/* Pre-selected Project Banner */}
      {routeProject && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-200 bg-navy-50/60 px-4 py-3 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded bg-navy-900 px-2 py-0.5 font-mono font-bold text-white">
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

      {/* Row 1: 4 Separate Rounded KPI Cards (Exact Admin Style) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('internal')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('เวทีประกวดทั้งหมด', 'Total Venues')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-navy-950 tabular-nums">
              {kpi.totalVenues}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <Trophy className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('กำลังดำเนินการส่ง', 'In Progress')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {kpi.inProgress}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <FileEdit className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('รอประกาศผล', 'Awaiting Results')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-navy-900 tabular-nums">
              {kpi.waitingResults}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Clock className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ผลงานที่ได้รับรางวัล', 'Awarded')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {kpi.awarded}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Award className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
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
            className="cursor-pointer font-semibold text-emerald-800 hover:underline"
          >
            {t('ปิด', 'Dismiss')}
          </button>
        </div>
      )}

      {/* Row 2: Sleek Unified Segmented Control (Matches Admin) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-navy-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgba(9,24,48,0.03)] lg:grid-cols-4">
        {(
          [
            {
              id: 'overview',
              label: t('ภาพรวม', 'Overview'),
              icon: LayoutDashboard,
              count: null,
            },
            {
              id: 'internal',
              label: t('เวทีภายใน', 'Internal'),
              icon: Building2,
              count: internalVenues.length,
            },
            {
              id: 'external',
              label: t('เวทีภายนอก', 'External'),
              icon: Globe,
              count: externalVenues.length,
            },
            {
              id: 'submissions',
              label: t('ผลงานที่ส่งแล้ว', 'My Submissions'),
              icon: Send,
              count: mySubmissions.length,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${active
                ? 'bg-navy-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-navy-50/70 hover:text-navy-950'
                }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Row 3: Spacious Soft-Tinted Container Holding Clean White Cards (Matches Admin) */}
      <div className="space-y-4 rounded-2xl border border-navy-200/80 bg-slate-100/70 p-4 sm:p-5">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Upcoming Deadlines */}
              <div className="rounded-xl border border-navy-200/70 bg-white p-4 lg:col-span-7">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('ใกล้ถึงกำหนดส่ง', 'Upcoming Deadlines')}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-bold text-crimson-600">
                    {urgentDeadlines.length}
                  </span>
                </div>

                {urgentDeadlines.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    {t('ไม่มีเวทีที่ใกล้ปิดรับสมัครใน 30 วันนี้', 'No deadlines within 30 days.')}
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-slate-100">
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
                          <p className="truncate text-xs text-slate-500">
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

              {/* Active Drafts */}
              <div className="rounded-xl border border-navy-200/70 bg-white p-4 lg:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <FileEdit className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-navy-950">
                      {t('กำลังดำเนินการส่ง (ฉบับร่าง)', 'Drafts In Progress')}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-700">
                    {activeDrafts.length}
                  </span>
                </div>

                {activeDrafts.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    {t('ไม่มีแบบร่างที่ค้างอยู่', 'No drafts in progress.')}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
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
                            {formatThaiDateTime(draft.updatedAt, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleResumeDraft(draft)}
                            className={BTN.primarySm}
                          >
                            {t('กรอกต่อ', 'Continue')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Open Venues List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    `เวทีประกวดที่เปิดรับสมัคร (${openVenues.length})`,
                    `Open Contest Venues (${openVenues.length})`,
                  )}
                </h2>
              </div>
              <div className="space-y-2.5">
                {openVenues.map((venue) => renderVenueRowCard(venue))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INTERNAL CONTESTS */}
        {activeTab === 'internal' && (
          <div className="space-y-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                className={`${SELECT_CLASS} self-start py-1.5 text-xs`}
              >
                <option value="all">{t('ทุกสถานะเวที', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับสมัคร', 'Closed')}</option>
              </select>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ค้นหาเวทีภายใน...', 'Search internal venues...')}
                  className={`${INPUT_CLASS} py-1.5 pl-8.5 text-xs`}
                />
              </div>
            </div>

            {visibleInternalVenues.length === 0 ? (
              <div className="rounded-xl border border-navy-200/70 bg-white p-10 text-center text-sm text-slate-500">
                {t('ไม่พบเวทีประกวดภายในที่ตรงกับการค้นหา', 'No internal venues match your filter.')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleInternalVenues.map((venue) => renderVenueRowCard(venue))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: EXTERNAL CONTESTS */}
        {activeTab === 'external' && (
          <div className="space-y-4">
            {/* Distinct External Contest Callout */}
            <div className="flex flex-col gap-3 rounded-xl border border-crimson-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-crimson-50 text-crimson-600">
                  <Globe className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-navy-950">
                    {t('การส่งประกวดเวทีภายนอก (External Contest)', 'External Contest Workflow')}
                  </p>
                  <p className="text-xs text-slate-600">
                    {t(
                      'สมัครผ่านเว็บไซต์ของผู้จัดภายนอก แล้วกลับมาบันทึกข้อมูล แนบหลักฐานการส่ง และอัปเดตผลรางวัลในระบบ BPK — หากไม่มีเวทีในรายการสามารถเพิ่มเองได้ทันที',
                      'Submit on the external portal, then record your entry, proof, and results in BPK. You can also add unlisted external contests yourself.',
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExternalModalContext({ existing: null })}
                className={`${BTN.secondarySm} shrink-0`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('เพิ่มเวทีภายนอกเอง', 'Add External')}</span>
              </button>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                className={`${SELECT_CLASS} self-start py-1.5 text-xs`}
              >
                <option value="all">{t('ทุกสถานะเวที', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับสมัคร', 'Closed')}</option>
              </select>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ค้นหาเวทีภายนอก...', 'Search external venues...')}
                  className={`${INPUT_CLASS} py-1.5 pl-8.5 text-xs`}
                />
              </div>
            </div>

            {visibleExternalVenues.length === 0 ? (
              <div className="rounded-xl border border-navy-200/70 bg-white p-10 text-center text-sm text-slate-500">
                {t('ไม่พบเวทีประกวดภายนอกที่ตรงกับการค้นหา', 'No external venues match your filter.')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleExternalVenues.map((venue) => renderVenueRowCard(venue))}
              </div>
            )}

            {/* Self-Added External Entries */}
            {mySelfAddedExternalSubmissions.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <p className="px-1 text-xs font-bold text-navy-900">
                  {t(
                    `เวทีภายนอกที่คุณเพิ่มด้วยตนเอง (${mySelfAddedExternalSubmissions.length})`,
                    `Your Self-Added External Contests (${mySelfAddedExternalSubmissions.length})`,
                  )}
                </p>
                {mySelfAddedExternalSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-col gap-3 rounded-xl border border-navy-200/70 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate text-sm font-bold text-navy-950">
                          {sub.venueTitle}
                        </h4>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {t('เพิ่มเอง', 'Self-Added')}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {sub.venueOrganizer} ·{' '}
                        <strong className="text-navy-900">{sub.projectCode}</strong> {sub.projectTitle}
                      </p>
                      {sub.awardTitle && (
                        <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <Award className="h-3.5 w-3.5" />
                          <span>{sub.awardTitle}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <ResultStatusBadge
                        status={sub.resultStatus}
                        awardTitle={sub.awardTitle}
                      />
                      {sub.venueWebsiteUrl && (
                        <a
                          href={sub.venueWebsiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
                          title={t('เปิดเว็บไซต์เวที', 'Open Portal')}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setExternalModalContext({ existing: sub })}
                        className={BTN.secondarySm}
                      >
                        {t('อัปเดตผล', 'Update')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MY SUBMISSIONS (Clean Wide White Row Cards — Matches Admin) */}
        {activeTab === 'submissions' && (
          <div className="space-y-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-center gap-1 self-start rounded-xl border border-navy-200/70 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('all')}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${subScopeFilter === 'all'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                    }`}
                >
                  {t(`ทั้งหมด (${mySubmissions.length})`, `All (${mySubmissions.length})`)}
                </button>
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('internal')}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${subScopeFilter === 'internal'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                    }`}
                >
                  {t('ภายใน', 'Internal')}
                </button>
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('external')}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${subScopeFilter === 'external'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-950'
                    }`}
                >
                  {t('ภายนอก', 'External')}
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ค้นหาโครงการ หรือชื่อเวที...', 'Search project or venue...')}
                  className={`${INPUT_CLASS} py-1.5 pl-8.5 text-xs`}
                />
              </div>
            </div>

            {visibleSubmissions.length === 0 ? (
              <div className="rounded-xl border border-navy-200/70 bg-white p-10 text-center">
                <p className="text-sm text-slate-500">
                  {t('ยังไม่มีรายการผลงานที่ส่งประกวด', 'No contest submissions yet.')}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('internal')}
                    className={BTN.primarySm}
                  >
                    {t('เลือกเวทีภายใน', 'Browse Internal')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExternalModalContext({ existing: null })}
                    className={BTN.secondarySm}
                  >
                    {t('เพิ่มเวทีภายนอกเอง', 'Add External')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleSubmissions.map((sub) => {
                  const isInternal = sub.venueScope === 'internal';
                  return (
                    <div
                      key={sub.id}
                      className="flex flex-col gap-3 rounded-xl border border-navy-200/70 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(9,24,48,0.03)] transition-colors hover:border-navy-300 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="shrink-0 whitespace-nowrap rounded bg-navy-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy-800">
                            {sub.projectCode}
                          </span>
                          <p className="min-w-0 truncate text-sm font-bold text-navy-950">
                            {sub.projectTitle}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${isInternal ? 'text-navy-700' : 'text-crimson-600'
                              }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${isInternal ? 'bg-navy-600' : 'bg-crimson-500'
                                }`}
                            />
                            {isInternal ? t('ภายใน', 'Internal') : t('ภายนอก', 'External')}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="truncate font-medium text-navy-900">
                            {sub.venueTitle}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="whitespace-nowrap">
                            {sub.submittedAt
                              ? `${t('ส่งเมื่อ', 'Sent')} ${formatThaiDateTime(sub.submittedAt, lang)}`
                              : t('ฉบับร่าง', 'Draft')}
                          </span>
                          {sub.venueAnnounceDate && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="whitespace-nowrap">
                                {t('ประกาศผล', 'Announces')}{' '}
                                {formatContestDate(sub.venueAnnounceDate, lang)}
                              </span>
                            </>
                          )}
                        </div>

                        {sub.awardTitle && (
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{sub.awardTitle}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                        {sub.submissionStatus === 'draft' ? (
                          <SubmissionStatusBadge status="draft" />
                        ) : (
                          <ResultStatusBadge
                            status={sub.resultStatus}
                            awardTitle={sub.awardTitle}
                          />
                        )}

                        {sub.submissionStatus === 'draft' ? (
                          <button
                            type="button"
                            onClick={() => handleResumeDraft(sub)}
                            className={BTN.primarySm}
                          >
                            {t('กรอกต่อ', 'Resume')}
                          </button>
                        ) : sub.venueScope === 'external' ? (
                          <button
                            type="button"
                            onClick={() => setExternalModalContext({ existing: sub })}
                            className={BTN.secondarySm}
                          >
                            {t('อัปเดตผล', 'Update')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setViewSubmission(sub)}
                            className={BTN.secondarySm}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('รายละเอียด', 'Details')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal 1: Venue Details */}
      {detailVenue && (
        <UserVenueDetailModal
          venue={detailVenue}
          onClose={() => setDetailVenue(null)}
          onSelectForSubmission={handleOpenVenueForm}
        />
      )}

      {/* Modal 2: Dynamic Template Submission Form */}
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

      {/* Modal 3: User Self-Added External Contest */}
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
                ? t(
                  `อัปเดตข้อมูลเวทีภายนอก "${record.venueTitle}" เรียบร้อยแล้ว`,
                  'External contest updated.',
                )
                : t(
                  `บันทึกการส่งประกวดเวทีภายนอก "${record.venueTitle}" เรียบร้อยแล้ว`,
                  'External contest saved.',
                ),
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
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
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
