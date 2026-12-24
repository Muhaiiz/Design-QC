import {
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileEdit,
  Plus,
  Search,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import { computeEvaluationSummary, formatThaiDateTime } from '../utils/workflowEngine';

export function UserContestSubmitPage() {
  const { id: routeProjectId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects, evaluationConfig, submitProjectToContest } = useQuality();

  const [venues] = useState<ContestVenue[]>(() => loadContestVenues());
  const [allSubmissions, setAllSubmissions] = useState<ContestSubmission[]>(() =>
    loadContestSubmissions(),
  );

  const [search, setSearch] = useState('');
  const [venueScopeFilter, setVenueScopeFilter] = useState<'all' | VenueScope>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VenueStatus>('all');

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

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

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

  const eligibleProjects = useMemo(() => {
    return myProjects.filter((p) => {
      if (p.status !== 'Closed') return false;
      const summary = p.evaluationSummary ?? computeEvaluationSummary(p, evaluationConfig);
      return Boolean(summary?.contestEligible);
    });
  }, [myProjects, evaluationConfig]);

  const eligibleProjectIds = useMemo(
    () => new Set(eligibleProjects.map((p) => p.id)),
    [eligibleProjects],
  );

  const openVenues = useMemo(
    () => venues.filter((v) => v.status === 'open'),
    [venues],
  );

  const kpi = useMemo(() => {
    const inProgress = mySubmissions.filter((s) => s.submissionStatus === 'draft').length;
    const waitingResults = mySubmissions.filter(
      (s) => s.submissionStatus !== 'draft' && s.resultStatus === 'pending',
    ).length;
    const awarded = mySubmissions.filter((s) => s.resultStatus === 'awarded').length;
    return {
      openCount: openVenues.length,
      openInternalCount: openVenues.filter((v) => v.scope === 'internal').length,
      openExternalCount: openVenues.filter((v) => v.scope === 'external').length,
      inProgress,
      waitingResults,
      awarded,
    };
  }, [openVenues, mySubmissions]);

  const activeDrafts = useMemo(
    () => mySubmissions.filter((s) => s.submissionStatus === 'draft'),
    [mySubmissions],
  );

  const sortVenuesByPriority = (list: ContestVenue[]) => {
    const statusOrder: Record<VenueStatus, number> = { open: 0, upcoming: 1, closed: 2 };
    return [...list].sort((a, b) => {
      const statusDiff = statusOrder[a.status] - statusOrder[b.status];
      if (statusDiff !== 0) return statusDiff;
      const dA = getDaysRemaining(a.closeDate) ?? 9999;
      const dB = getDaysRemaining(b.closeDate) ?? 9999;
      return dA - dB;
    });
  };

  const sortedAllVenues = useMemo(
    () => sortVenuesByPriority(venues),
    [venues],
  );

  const visibleVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedAllVenues.filter((v) => {
      if (venueScopeFilter !== 'all' && v.scope !== venueScopeFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.organizer.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [sortedAllVenues, venueScopeFilter, statusFilter, search]);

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
    const isDraft = existingSub?.submissionStatus === 'draft';
    const isAlreadySubmitted = Boolean(existingSub && existingSub.submissionStatus !== 'draft');
    const canApply = venue.status === 'open';
    const isInternal = venue.scope === 'internal';

    const handlePrimaryAction = () => {
      if (isDraft && existingSub) {
        handleResumeDraft(existingSub);
        return;
      }
      if (isAlreadySubmitted && existingSub) {
        if (venue.scope === 'external') {
          setExternalModalContext({ existing: existingSub });
        } else {
          setViewSubmission(existingSub);
        }
        return;
      }
      handleOpenVenueForm(venue);
    };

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
            {isDraft && <SubmissionStatusBadge status="draft" />}
            {isAlreadySubmitted && existingSub && (
              <ResultStatusBadge
                status={existingSub.resultStatus}
                awardTitle={existingSub.awardTitle}
              />
            )}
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
              {isInternal ? t('ภายใน รพ.', 'Internal') : t('ภายนอก รพ.', 'External')}
            </span>
            <span className="text-slate-300">·</span>
            <span className="truncate">{venue.organizer}</span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">
              {t('ปิดรับ', 'Closes')} {formatContestDate(venue.closeDate, lang)}
            </span>
            {venue.announceDate && (
              <>
                <span className="text-slate-300">·</span>
                <span className="whitespace-nowrap">
                  {t('ประกาศผล', 'Announces')} {formatContestDate(venue.announceDate, lang)}
                </span>
              </>
            )}
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap font-medium text-slate-600">
              {t(
                `กรอก ${venue.templateFields.length} หัวข้อ · แนบ ${venue.templateDocs.length} ไฟล์`,
                `${venue.templateFields.length} fields · ${venue.templateDocs.length} files`,
              )}
            </span>
          </div>

          {venue.conditions && (
            <p className="truncate text-[11px] text-slate-500">
              <span className="font-semibold text-slate-600">
                {t('เงื่อนไข:', 'Eligibility:')}
              </span>{' '}
              {venue.conditions}
            </p>
          )}
        </div>

        {/* Right: Clean Actions (Primary left, subtle Details on far right) */}
        <div
          className="flex shrink-0 items-center justify-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            disabled={!canApply && !isDraft && !isAlreadySubmitted}
            onClick={handlePrimaryAction}
            className={`${
              isDraft
                ? BTN.primarySm
                : isAlreadySubmitted
                  ? isInternal
                    ? BTN.secondarySm
                    : BTN.emeraldSm
                  : canApply
                    ? BTN.primarySm
                    : BTN.secondarySm
            } sm:min-w-[88px] justify-center`}
          >
            {isDraft
              ? t('กรอกต่อ', 'Resume')
              : isAlreadySubmitted
                ? isInternal
                  ? t('ส่งแล้ว', 'Submitted')
                  : t('อัปเดตผล', 'Update')
                : canApply
                  ? t('ส่ง', 'Submit')
                  : venue.status === 'upcoming'
                    ? t('เร็วๆ นี้', 'Soon')
                    : t('ปิดรับแล้ว', 'Closed')}
          </button>

          <button
            type="button"
            onClick={() => setDetailVenue(venue)}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900"
          >
            {t('รายละเอียด', 'Details')}
          </button>
        </div>
      </div>
    );
  };

  const renderDraftResumeBanner = () => {
    if (activeDrafts.length === 0) return null;

    return (
      <div className="flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <FileEdit className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="min-w-0 text-xs">
            <p className="font-bold text-amber-950">
              {t(
                `คุณมีแบบร่างที่กรอกค้างไว้ (${activeDrafts.length} รายการ)`,
                `You have ${activeDrafts.length} draft(s) in progress`,
              )}
            </p>
            <p className="mt-0.5 truncate text-amber-900">
              <span className="font-mono font-bold">{activeDrafts[0].projectCode}</span> ·{' '}
              {activeDrafts[0].projectTitle} — {activeDrafts[0].venueTitle}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {activeDrafts.length > 1 && (
            <button
              type="button"
              onClick={() => navigate('/user/contest/status?filter=draft')}
              className={BTN.secondarySm}
            >
              {t('ดูทั้งหมด', 'View All')}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleResumeDraft(activeDrafts[0])}
            className={BTN.primarySm}
          >
            {t('กรอกต่อ', 'Resume Draft')}
          </button>
        </div>
      </div>
    );
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-5">
      <PageBackTop />

      {/* Clean Executive Header */}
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
          onClick={() => navigate('/user/contest/status')}
          className={BTN.violet}
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('ติดตามสถานะ', 'Track Status')}</span>
          <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
            {mySubmissions.length}
          </span>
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

      {/* Row 1: 4 Separate Rounded KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('open');
            setVenueScopeFilter('all');
          }}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('เวทีที่เปิดรับสมัคร', 'Open Venues')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-navy-950 tabular-nums">
              {kpi.openCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {t(
                `ภายใน ${kpi.openInternalCount} · ภายนอก ${kpi.openExternalCount}`,
                `Internal ${kpi.openInternalCount} · External ${kpi.openExternalCount}`,
              )}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <Trophy className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/user/contest/status?filter=draft')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ร่างที่กรอกค้างไว้', 'Saved Drafts')}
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
          onClick={() => navigate('/user/contest/status?filter=pending')}
          className={`${CARD_CLASS} flex cursor-pointer items-center justify-between p-4 text-left transition-colors hover:border-navy-300`}
        >
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ส่งแล้ว / รอประกาศผล', 'Awaiting Results')}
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
          onClick={() => navigate('/user/contest/status?filter=awarded')}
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

      {renderDraftResumeBanner()}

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

      {/* Row 2: Unified Soft-Tinted Main Container */}
      <div className="space-y-3.5 rounded-2xl border border-navy-200/80 bg-slate-100/70 p-4 sm:p-5">
        {/* Single Clean Toolbar: Search + Scope Filter + Status Filter + Add External Button */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                'ค้นหาชื่อเวทีประกวด หรือหน่วยงานผู้จัด...',
                'Search contest venues or organizers...',
              )}
              className={`${INPUT_CLASS} h-10 bg-white py-0 pl-10 pr-3.5 text-xs sm:text-sm`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <div className="relative">
              <select
                value={venueScopeFilter}
                onChange={(e) => setVenueScopeFilter(e.target.value as 'all' | VenueScope)}
                aria-label={t('ประเภทเวที', 'Venue Scope')}
                className={`${SELECT_CLASS} h-10 cursor-pointer appearance-none bg-white py-0 pl-3.5 pr-9 text-xs font-semibold sm:text-sm`}
              >
                <option value="all">{t('ทั้งหมด', 'All')}</option>
                <option value="internal">{t('ภายใน', 'Internal')}</option>
                <option value="external">{t('ภายนอก', 'External')}</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                aria-label={t('สถานะรับสมัคร', 'Venue Status')}
                className={`${SELECT_CLASS} h-10 cursor-pointer appearance-none bg-white py-0 pl-3.5 pr-9 text-xs font-medium sm:text-sm`}
              >
                <option value="all">{t('ทุกสถานะ', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับแล้ว', 'Closed')}</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={() => setExternalModalContext({ existing: null })}
              title={t(
                'บันทึกการส่งประกวดเวทีภายนอกที่ไม่มีในรายการ',
                'Record an unlisted external contest submission',
              )}
              className={`${BTN.secondary} h-10 py-0 text-xs sm:text-sm`}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t('ส่งเวทีเอง', 'Add External')}</span>
            </button>
          </div>
        </div>

        {visibleVenues.length === 0 ? (
          <div className="rounded-xl border border-navy-200/70 bg-white p-10 text-center text-sm text-slate-500">
            {t('ไม่พบเวทีประกวดที่ตรงกับการค้นหา', 'No contest venues match your filter.')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleVenues.map((venue) => renderVenueRowCard(venue))}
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
          eligibleProjectIds={eligibleProjectIds}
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
            navigate('/user/contest/status');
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
            navigate('/user/contest/status');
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
