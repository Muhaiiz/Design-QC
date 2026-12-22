import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  LayoutGrid,
  List,
  ListChecks,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdminSubmissionDetailModal } from '../components/contest/AdminSubmissionDetailModal';
import { AdminVenueFormModal } from '../components/contest/AdminVenueFormModal';
import {
  DeadlineChip,
  ResultStatusBadge,
  ScopeBadge,
  SubmissionStatusBadge,
  VenueStatusBadge,
} from '../components/contest/ContestStatusBadges';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import {
  formatContestDate,
  loadContestSubmissions,
  loadContestVenues,
  saveContestSubmissions,
  saveContestVenues,
  TEMPLATE_FIELD_TYPE_LABELS,
  type ContestSubmission,
  type ContestVenue,
  type VenueScope,
  type VenueStatus,
} from '../utils/contestVenues';
import { formatThaiDateTime } from '../utils/workflowEngine';

type AdminTab = 'venues' | 'submissions';
type ViewMode = 'table' | 'card';

export function AdminContestVenuesPage() {
  const { lang, t } = useLanguage();

  const [venues, setVenues] = useState<ContestVenue[]>(() => loadContestVenues());
  const [submissions, setSubmissions] = useState<ContestSubmission[]>(() =>
    loadContestSubmissions(),
  );

  const [activeTab, setActiveTab] = useState<AdminTab>('venues');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Venue filters
  const [scopeFilter, setScopeFilter] = useState<'all' | VenueScope>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VenueStatus>('all');
  const [venueSearch, setVenueSearch] = useState('');

  // Submission 2-level navigation & batch announcement state
  const [activeSubVenueId, setActiveSubVenueId] = useState<string | null>(null);
  const [subVenueSearch, setSubVenueSearch] = useState('');
  const [subSearch, setSubSearch] = useState('');
  const [subScopeFilter, setSubScopeFilter] = useState<'all' | VenueScope>('all');
  const [subQuickFilter, setSubQuickFilter] = useState<
    'all' | 'awaiting' | 'shortlisted' | 'awarded' | 'not_selected' | 'draft'
  >('all');
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);
  const [batchAwardOpen, setBatchAwardOpen] = useState(false);
  const [batchAwardTitle, setBatchAwardTitle] = useState('');
  const [batchAwardNote, setBatchAwardNote] = useState('');
  const [confirmMarkRestOpen, setConfirmMarkRestOpen] = useState(false);

  // Modals
  const [editingVenue, setEditingVenue] = useState<{
    venue: ContestVenue | null;
    tab: 'info' | 'template';
  } | null>(null);
  const [previewVenue, setPreviewVenue] = useState<ContestVenue | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<ContestSubmission | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const persistVenues = (next: ContestVenue[]) => {
    setVenues(next);
    saveContestVenues(next);
  };

  const persistSubmissions = (next: ContestSubmission[]) => {
    setSubmissions(next);
    saveContestSubmissions(next);
  };

  const submissionCountByVenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of submissions) {
      map.set(s.venueId, (map.get(s.venueId) ?? 0) + 1);
    }
    return map;
  }, [submissions]);

  const kpiStats = useMemo(() => {
    const openVenues = venues.filter((v) => v.status === 'open').length;
    const activeSubs = submissions.filter((s) => s.submissionStatus !== 'draft').length;
    const awardedSubs = submissions.filter((s) => s.resultStatus === 'awarded').length;
    return {
      totalVenues: venues.length,
      openVenues,
      activeSubs,
      awardedSubs,
    };
  }, [venues, submissions]);

  const filteredVenues = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    return venues.filter((v) => {
      if (scopeFilter !== 'all' && v.scope !== scopeFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.organizer.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [venues, scopeFilter, statusFilter, venueSearch]);

  const submissionVenueCards = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        title: string;
        organizer: string;
        scope: VenueScope;
        announceDate?: string;
        isUserExternalVenue: boolean;
        total: number;
        awaiting: number;
        shortlisted: number;
        awarded: number;
        notSelected: number;
        draft: number;
      }
    >();

    for (const v of venues) {
      map.set(v.id, {
        id: v.id,
        title: v.title,
        organizer: v.organizer,
        scope: v.scope,
        announceDate: v.announceDate,
        isUserExternalVenue: false,
        total: 0,
        awaiting: 0,
        shortlisted: 0,
        awarded: 0,
        notSelected: 0,
        draft: 0,
      });
    }

    for (const s of submissions) {
      let item = map.get(s.venueId);
      if (!item) {
        item = {
          id: s.venueId,
          title: s.venueTitle,
          organizer: s.venueOrganizer,
          scope: s.venueScope,
          announceDate: s.venueAnnounceDate,
          isUserExternalVenue: Boolean(s.isUserExternalVenue),
          total: 0,
          awaiting: 0,
          shortlisted: 0,
          awarded: 0,
          notSelected: 0,
          draft: 0,
        };
        map.set(s.venueId, item);
      }
      item.total += 1;
      if (s.submissionStatus === 'draft') {
        item.draft += 1;
      } else if (s.resultStatus === 'awarded') {
        item.awarded += 1;
      } else if (s.resultStatus === 'shortlisted') {
        item.shortlisted += 1;
      } else if (s.resultStatus === 'not_selected') {
        item.notSelected += 1;
      } else {
        item.awaiting += 1;
      }
    }

    const q = subVenueSearch.trim().toLowerCase();
    return Array.from(map.values()).filter((item) => {
      if (subScopeFilter !== 'all' && item.scope !== subScopeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.organizer.toLowerCase().includes(q)
      );
    });
  }, [venues, submissions, subScopeFilter, subVenueSearch]);

  const activeVenueInfo = useMemo(() => {
    if (!activeSubVenueId) return null;
    const foundVenue = venues.find((v) => v.id === activeSubVenueId);
    if (foundVenue) {
      return {
        id: foundVenue.id,
        title: foundVenue.title,
        organizer: foundVenue.organizer,
        scope: foundVenue.scope,
        announceDate: foundVenue.announceDate,
        isUserExternalVenue: false,
      };
    }
    const subSample = submissions.find((s) => s.venueId === activeSubVenueId);
    if (!subSample) return null;
    return {
      id: subSample.venueId,
      title: subSample.venueTitle,
      organizer: subSample.venueOrganizer,
      scope: subSample.venueScope,
      announceDate: subSample.venueAnnounceDate,
      isUserExternalVenue: Boolean(subSample.isUserExternalVenue),
    };
  }, [activeSubVenueId, venues, submissions]);

  const activeVenueSubmissions = useMemo(() => {
    if (!activeSubVenueId) return [];
    return submissions
      .filter((s) => s.venueId === activeSubVenueId)
      .sort(
        (a, b) =>
          new Date(b.submittedAt ?? b.updatedAt).getTime() -
          new Date(a.submittedAt ?? a.updatedAt).getTime(),
      );
  }, [submissions, activeSubVenueId]);

  const subStatusCounts = useMemo(() => {
    return {
      all: activeVenueSubmissions.length,
      awaiting: activeVenueSubmissions.filter(
        (s) => s.submissionStatus !== 'draft' && s.resultStatus === 'pending',
      ).length,
      shortlisted: activeVenueSubmissions.filter((s) => s.resultStatus === 'shortlisted').length,
      awarded: activeVenueSubmissions.filter((s) => s.resultStatus === 'awarded').length,
      notSelected: activeVenueSubmissions.filter((s) => s.resultStatus === 'not_selected').length,
      draft: activeVenueSubmissions.filter((s) => s.submissionStatus === 'draft').length,
    };
  }, [activeVenueSubmissions]);

  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return activeVenueSubmissions.filter((s) => {
      if (subQuickFilter === 'awaiting') {
        if (s.submissionStatus === 'draft' || s.resultStatus !== 'pending') return false;
      } else if (subQuickFilter === 'draft') {
        if (s.submissionStatus !== 'draft') return false;
      } else if (subQuickFilter !== 'all') {
        if (s.resultStatus !== subQuickFilter) return false;
      }
      if (!q) return true;
      return (
        s.projectTitle.toLowerCase().includes(q) ||
        s.projectCode.toLowerCase().includes(q) ||
        s.submitterName.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [activeVenueSubmissions, subSearch, subQuickFilter]);

  const enterVenueSubmissions = (venueId: string) => {
    setActiveSubVenueId(venueId);
    setSubSearch('');
    setSubQuickFilter('all');
    setSelectedSubIds([]);
    setConfirmMarkRestOpen(false);
  };

  const toggleSelectSub = (id: string) => {
    setSelectedSubIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allVisibleSelected =
    filteredSubmissions.length > 0 &&
    filteredSubmissions.every((s) => selectedSubIds.includes(s.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredSubmissions.map((s) => s.id));
      setSelectedSubIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedSubIds, ...filteredSubmissions.map((s) => s.id)]);
      setSelectedSubIds(Array.from(merged));
    }
  };

  const handleBatchSetResult = (
    targetIds: string[],
    resultStatus: 'shortlisted' | 'awarded' | 'not_selected',
    awardTitle?: string,
    resultNote?: string,
  ) => {
    if (targetIds.length === 0) return;
    const idSet = new Set(targetIds);
    const now = new Date().toISOString();
    const next = submissions.map((s) => {
      if (!idSet.has(s.id)) return s;
      return {
        ...s,
        submissionStatus: s.submissionStatus === 'draft' ? 'submitted' : s.submissionStatus,
        resultStatus,
        awardTitle: resultStatus === 'awarded' ? awardTitle?.trim() || undefined : undefined,
        resultNote: resultNote?.trim() || s.resultNote,
        updatedAt: now,
      };
    });
    persistSubmissions(next);
    setSelectedSubIds([]);
    setBatchAwardOpen(false);
    setBatchAwardTitle('');
    setBatchAwardNote('');
    setConfirmMarkRestOpen(false);

    const statusLabel =
      resultStatus === 'awarded'
        ? t('ได้รับรางวัล', 'Awarded')
        : resultStatus === 'shortlisted'
          ? t('ผ่านคัดเลือก', 'Shortlisted')
          : t('ไม่ผ่านคัดเลือก', 'Not Selected');
    setNotice(
      t(
        `อัปเดตผล ${targetIds.length} โครงการเป็น "${statusLabel}" เรียบร้อยแล้ว`,
        `Updated ${targetIds.length} project(s) to "${statusLabel}".`,
      ),
    );
  };

  const handleMarkRemainingNotSelected = () => {
    const remainingIds = activeVenueSubmissions
      .filter((s) => s.submissionStatus !== 'draft' && s.resultStatus === 'pending')
      .map((s) => s.id);
    handleBatchSetResult(remainingIds, 'not_selected');
  };

  const handleSaveVenue = (saved: ContestVenue) => {
    const exists = venues.some((v) => v.id === saved.id);
    const next = exists
      ? venues.map((v) => (v.id === saved.id ? saved : v))
      : [saved, ...venues];
    persistVenues(next);
    setEditingVenue(null);
    setNotice(
      exists
        ? t(`อัปเดตเวที "${saved.title}" และ Template เรียบร้อยแล้ว`, `Updated "${saved.title}".`)
        : t(`สร้างเวทีประกวด "${saved.title}" เรียบร้อยแล้ว`, `Created "${saved.title}".`),
    );
  };

  const handleDeleteVenue = (id: string) => {
    const target = venues.find((v) => v.id === id);
    persistVenues(venues.filter((v) => v.id !== id));
    setConfirmDeleteId(null);
    if (target) {
      setNotice(t(`ลบเวที "${target.title}" เรียบร้อยแล้ว`, `Deleted "${target.title}".`));
    }
  };

  const handleUpdateSubmission = (updated: ContestSubmission) => {
    const next = submissions.map((s) => (s.id === updated.id ? updated : s));
    persistSubmissions(next);
    setSelectedSubmission(null);
    setNotice(
      t(
        `บันทึกสถานะและผลการประกวดของโครงการ ${updated.projectCode} เรียบร้อยแล้ว`,
        `Updated result for ${updated.projectCode}.`,
      ),
    );
  };

  const internalCount = venues.filter((v) => v.scope === 'internal').length;
  const externalCount = venues.filter((v) => v.scope === 'external').length;

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Administrator')} ·{' '}
            {t('ระบบบริหารจัดการการส่งผลงานเข้าประกวด', 'Contest Submission Management')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('จัดการเวทีประกวดผลงานนวัตกรรม', 'Manage Contest Venues')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'บริหารจัดการเวทีประกวดภายในและภายนอก กำหนด Template แบบฟอร์มเฉพาะแต่ละเวที และติดตามผลการตัดสิน',
              'Manage internal & external venues, customize per-venue submission templates, and track results.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingVenue({ venue: null, tab: 'info' })}
          className={BTN.primary}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มเวทีประกวดใหม่', 'Add Contest Venue')}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className={`${CARD_CLASS} flex items-center gap-3.5 p-4`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('เวทีประกวดทั้งหมด', 'Total Venues')}
            </p>
            <p className="font-mono text-xl font-bold text-navy-950 tabular-nums">
              {kpiStats.totalVenues}
            </p>
          </div>
        </div>

        <div className={`${CARD_CLASS} flex items-center gap-3.5 p-4`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('เวทีที่เปิดรับสมัคร', 'Open Venues')}
            </p>
            <p className="font-mono text-xl font-bold text-emerald-700 tabular-nums">
              {kpiStats.openVenues}
            </p>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('submissions')}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Send className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ผลงานที่ส่งเข้าร่วม', 'Submitted Works')}
            </p>
            <p className="font-mono text-xl font-bold text-sky-700 tabular-nums">
              {kpiStats.activeSubs}
            </p>
          </div>
        </div>

        <div
          onClick={() => {
            setActiveSubVenueId(null);
            setActiveTab('submissions');
          }}
          className={`${CARD_CLASS} flex cursor-pointer items-center gap-3.5 p-4 transition-colors hover:border-navy-300`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-crimson-50 text-crimson-600">
            <Award className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t('ผลงานที่ได้รับรางวัล', 'Awarded Works')}
            </p>
            <p className="font-mono text-xl font-bold text-crimson-600 tabular-nums">
              {kpiStats.awardedSubs}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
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

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-200/70">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('venues')}
            className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === 'venues'
                ? 'border-navy-900 text-navy-950'
                : 'border-transparent text-slate-500 hover:text-navy-900'
            }`}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            <span>{t(`รายการเวทีประกวด (${venues.length})`, `Contest Venues (${venues.length})`)}</span>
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
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>
              {t(
                `ติดตามผลการส่งประกวด (${submissions.length})`,
                `Submissions & Results (${submissions.length})`,
              )}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: VENUES MANAGEMENT */}
      {activeTab === 'venues' && (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className={`${CARD_CLASS} flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center lg:justify-between`}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-navy-200/80 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setScopeFilter('all')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scopeFilter === 'all'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  {t(`ทั้งหมด (${venues.length})`, `All (${venues.length})`)}
                </button>
                <button
                  type="button"
                  onClick={() => setScopeFilter('internal')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scopeFilter === 'internal'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{t(`ภายใน (${internalCount})`, `Internal (${internalCount})`)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScopeFilter('external')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scopeFilter === 'external'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{t(`ภายนอก (${externalCount})`, `External (${externalCount})`)}</span>
                </button>
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | VenueStatus)}
                className={`${SELECT_CLASS} py-2 text-xs`}
              >
                <option value="all">{t('ทุกสถานะเวที', 'All Statuses')}</option>
                <option value="open">{t('เปิดรับสมัคร', 'Open')}</option>
                <option value="upcoming">{t('เร็วๆ นี้', 'Upcoming')}</option>
                <option value="closed">{t('ปิดรับสมัคร', 'Closed')}</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={venueSearch}
                  onChange={(e) => setVenueSearch(e.target.value)}
                  placeholder={t('ค้นหาชื่อเวที หรือผู้จัด...', 'Search venue or organizer...')}
                  className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
                />
              </div>

              <div className="inline-flex items-center rounded-xl border border-navy-200/80 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
                    viewMode === 'table'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-500 hover:text-navy-900'
                  }`}
                  title={t('มุมมองตาราง', 'Table View')}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('card')}
                  className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
                    viewMode === 'card'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-500 hover:text-navy-900'
                  }`}
                  title={t('มุมมองการ์ด', 'Card View')}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Venues Table or Card View */}
          {filteredVenues.length === 0 ? (
            <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
              {t('ไม่พบเวทีประกวดที่ตรงกับเงื่อนไขการค้นหา', 'No contest venues match your filter.')}
            </div>
          ) : viewMode === 'table' ? (
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-navy-100 bg-navy-50/60 text-[11px] font-bold uppercase tracking-wide text-navy-700">
                      <th className="px-4 py-3">{t('ชื่อเวทีประกวด / หน่วยงานผู้จัด', 'Contest Venue & Organizer')}</th>
                      <th className="px-4 py-3">{t('ประเภท', 'Scope')}</th>
                      <th className="px-4 py-3">{t('ช่วงรับสมัคร', 'Registration Window')}</th>
                      <th className="px-4 py-3 text-center">{t('Template', 'Template')}</th>
                      <th className="px-4 py-3 text-center">{t('ผลงานเข้าร่วม', 'Entries')}</th>
                      <th className="px-4 py-3">{t('สถานะ', 'Status')}</th>
                      <th className="px-4 py-3 text-right">{t('จัดการ', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredVenues.map((venue) => {
                      const entryCount = submissionCountByVenue.get(venue.id) ?? 0;
                      return (
                        <tr key={venue.id} className="transition-colors hover:bg-navy-50/30">
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-navy-950">{venue.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{venue.organizer}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <ScopeBadge scope={venue.scope} />
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-navy-900">
                              {formatContestDate(venue.openDate, lang)} –{' '}
                              {formatContestDate(venue.closeDate, lang)}
                            </p>
                            <div className="mt-1">
                              {venue.status === 'open' && <DeadlineChip closeDate={venue.closeDate} />}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => setEditingVenue({ venue, tab: 'template' })}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:bg-navy-100"
                            >
                              <ListChecks className="h-3 w-3" />
                              <span>
                                {venue.templateFields.length} / {venue.templateDocs.length}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                enterVenueSubmissions(venue.id);
                                setActiveTab('submissions');
                              }}
                              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-navy-900 hover:bg-navy-100"
                            >
                              {entryCount}
                            </button>
                          </td>
                          <td className="px-4 py-3.5">
                            <VenueStatusBadge status={venue.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewVenue(venue)}
                                className={BTN.secondarySm}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>{t('รายละเอียด', 'View')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingVenue({ venue, tab: 'info' })}
                                className={BTN.secondarySm}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>{t('แก้ไข', 'Edit')}</span>
                              </button>
                              {confirmDeleteId === venue.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteVenue(venue.id)}
                                  className={BTN.dangerSm}
                                >
                                  {t('ยืนยันลบ', 'Confirm')}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(venue.id)}
                                  className={BTN.dangerSm}
                                  aria-label={`Delete ${venue.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredVenues.map((venue) => {
                const entryCount = submissionCountByVenue.get(venue.id) ?? 0;
                return (
                  <div
                    key={venue.id}
                    className={`${CARD_CLASS} flex flex-col justify-between p-5 transition-colors hover:border-navy-300`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <ScopeBadge scope={venue.scope} />
                          <span className="truncate text-xs text-slate-500">{venue.organizer}</span>
                        </div>
                        <VenueStatusBadge status={venue.status} />
                      </div>

                      <h2 className="mt-3 text-base font-bold text-navy-950">{venue.title}</h2>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {venue.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {formatContestDate(venue.openDate, lang)} –{' '}
                            {formatContestDate(venue.closeDate, lang)}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {t(
                              `Template ${venue.templateFields.length} ช่อง · ${venue.templateDocs.length} เอกสาร`,
                              `${venue.templateFields.length} fields · ${venue.templateDocs.length} docs`,
                            )}
                          </span>
                        </span>
                        <span className="font-semibold text-navy-900">
                          {t(`เข้าร่วม ${entryCount} ผลงาน`, `${entryCount} entries`)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => setEditingVenue({ venue, tab: 'template' })}
                        className={BTN.ghost}
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        <span>{t('จัดการ Template', 'Template')}</span>
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewVenue(venue)}
                          className={BTN.secondarySm}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t('รายละเอียด', 'View')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingVenue({ venue, tab: 'info' })}
                          className={BTN.secondarySm}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>{t('แก้ไข', 'Edit')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SUBMISSIONS & RESULTS TRACKING (Level 1: Venues -> Level 2: Projects & Batch Announce) */}
      {activeTab === 'submissions' && (
        activeSubVenueId && activeVenueInfo ? (
          /* LEVEL 2: PROJECTS INSIDE SELECTED VENUE */
          <div className="space-y-4">
            {/* Venue Drill-Down Header */}
            <div className={`${CARD_CLASS} p-5`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubVenueId(null);
                      setSelectedSubIds([]);
                      setConfirmMarkRestOpen(false);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-navy-700 hover:text-navy-950"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('กลับไปรายการเวทีประกวด', 'Back to Contest Venues')}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <ScopeBadge scope={activeVenueInfo.scope} />
                    {activeVenueInfo.isUserExternalVenue && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {t('User เพิ่มเอง', 'User-added')}
                      </span>
                    )}
                    <h2 className="text-lg font-bold text-navy-950">{activeVenueInfo.title}</h2>
                  </div>
                  <p className="text-xs text-slate-500">
                    {activeVenueInfo.organizer}
                    {activeVenueInfo.announceDate
                      ? ` · ${t('วันประกาศผล', 'Announces')} ${formatContestDate(activeVenueInfo.announceDate, lang)}`
                      : ''}
                  </p>
                </div>

                {/* One-Click Mark Remaining Pending as Not Selected */}
                {subStatusCounts.awaiting > 0 && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {confirmMarkRestOpen ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-crimson-200 bg-crimson-50 px-3.5 py-2 text-xs">
                        <span className="font-semibold text-crimson-900">
                          {t(
                            `ยืนยันปรับที่เหลือ ${subStatusCounts.awaiting} โครงการเป็น "ไม่ผ่านคัดเลือก"?`,
                            `Mark remaining ${subStatusCounts.awaiting} as Not Selected?`,
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={handleMarkRemainingNotSelected}
                          className="cursor-pointer rounded-lg bg-crimson-600 px-3 py-1 font-semibold text-white hover:bg-crimson-700"
                        >
                          {t('ยืนยัน', 'Confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmMarkRestOpen(false)}
                          className="cursor-pointer rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                        >
                          {t('ยกเลิก', 'Cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmMarkRestOpen(true)}
                        className={BTN.dangerSoft}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {t(
                            `ปรับที่เหลือ (${subStatusCounts.awaiting}) เป็นไม่ผ่านคัดเลือก`,
                            `Mark Remaining (${subStatusCounts.awaiting}) Not Selected`,
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Batch Selection Bar (Appears when checkboxes selected) */}
            {selectedSubIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy-900 bg-navy-900 px-5 py-3 text-white shadow-md">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-bold">
                    {t(
                      `เลือกแล้ว ${selectedSubIds.length} โครงการ`,
                      `${selectedSubIds.length} selected`,
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubIds([])}
                    className="cursor-pointer text-white/75 underline hover:text-white"
                  >
                    {t('ล้างการเลือก', 'Clear')}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBatchAwardOpen(true)}
                    className={BTN.emeraldSm}
                  >
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ประกาศได้รับรางวัล', 'Announce Award')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchSetResult(selectedSubIds, 'shortlisted')}
                    className={BTN.primarySm}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ผ่านคัดเลือก', 'Shortlist')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchSetResult(selectedSubIds, 'not_selected')}
                    className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-crimson-600"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ไม่ผ่านคัดเลือก', 'Not Selected')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Projects List Card */}
            <div className={`${CARD_CLASS} overflow-hidden`}>
              {/* Filter Tabs + Search */}
              <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: t('ทั้งหมด', 'All'), count: subStatusCounts.all },
                      {
                        id: 'awaiting',
                        label: t('รอประกาศผล', 'Awaiting'),
                        count: subStatusCounts.awaiting,
                      },
                      {
                        id: 'shortlisted',
                        label: t('ผ่านคัดเลือก', 'Shortlisted'),
                        count: subStatusCounts.shortlisted,
                      },
                      {
                        id: 'awarded',
                        label: t('ได้รับรางวัล', 'Awarded'),
                        count: subStatusCounts.awarded,
                      },
                      {
                        id: 'not_selected',
                        label: t('ไม่ผ่านคัดเลือก', 'Not Selected'),
                        count: subStatusCounts.notSelected,
                      },
                      { id: 'draft', label: t('ฉบับร่าง', 'Draft'), count: subStatusCounts.draft },
                    ] as const
                  ).map((pill) => {
                    const active = subQuickFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setSubQuickFilter(pill.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-navy-900 text-white'
                            : 'bg-slate-100/80 text-slate-600 hover:bg-navy-50 hover:text-navy-950'
                        }`}
                      >
                        <span>{pill.label}</span>
                        <span
                          className={`font-mono text-[10px] ${
                            active ? 'text-white/80' : 'text-slate-400'
                          }`}
                        >
                          {pill.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder={t('ค้นหารหัส ชื่อโครงการ ผู้ส่ง...', 'Search code, project, name...')}
                    className={`${INPUT_CLASS} py-1.5 pl-8.5 text-xs`}
                  />
                </div>
              </div>

              {/* Select All Header Bar */}
              {filteredSubmissions.length > 0 && (
                <div className="flex items-center justify-between border-b border-navy-100 bg-navy-50/50 px-5 py-2.5 text-xs">
                  <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-navy-800">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      className="h-4 w-4 rounded border-navy-300 text-navy-900"
                    />
                    <span>
                      {t(
                        `เลือกทั้งหมดในหน้านี้ (${filteredSubmissions.length} โครงการ)`,
                        `Select all (${filteredSubmissions.length})`,
                      )}
                    </span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t(
                      'ติ๊กเลือกโครงการเพื่อประกาศรางวัลพร้อมกัน หรือกด "บันทึกผล" รายโครงการ',
                      'Select projects to batch announce, or review individually.',
                    )}
                  </span>
                </div>
              )}

              {/* Project Rows */}
              {filteredSubmissions.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  {t('ยังไม่มีโครงการที่ส่งเข้าร่วมในเวทีนี้ตามเงื่อนไขที่เลือก', 'No projects found in this venue.')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredSubmissions.map((sub) => {
                    const isChecked = selectedSubIds.includes(sub.id);
                    return (
                      <div
                        key={sub.id}
                        className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                          isChecked ? 'bg-navy-50/60' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectSub(sub.id)}
                            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-navy-300 text-navy-900"
                            aria-label={`Select ${sub.projectTitle}`}
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="shrink-0 whitespace-nowrap rounded bg-navy-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy-800">
                                {sub.projectCode}
                              </span>
                              <p className="min-w-0 truncate text-sm font-bold text-navy-950">
                                {sub.projectTitle}
                              </p>
                            </div>
                            <p className="text-xs text-slate-500">
                              <span className="font-medium text-slate-700">
                                {sub.submitterName}
                              </span>{' '}
                              · {sub.department} ·{' '}
                              {sub.submittedAt
                                ? `${t('ส่งเมื่อ', 'Submitted')} ${formatThaiDateTime(sub.submittedAt, lang)}`
                                : t('ฉบับร่าง', 'Draft')}
                            </p>
                            {sub.awardTitle && (
                              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{sub.awardTitle}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-2.5 pl-7 sm:justify-end sm:pl-0">
                          {sub.submissionStatus === 'draft' ? (
                            <SubmissionStatusBadge status="draft" />
                          ) : (
                            <ResultStatusBadge
                              status={sub.resultStatus}
                              awardTitle={sub.awardTitle}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedSubmission(sub)}
                            className={BTN.secondarySm}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('รายละเอียด / บันทึกผล', 'Inspect & Record')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* LEVEL 1: CONTEST VENUES OVERVIEW LIST */
          <div className="space-y-4">
            {/* Filter & Search Bar */}
            <div className={`${CARD_CLASS} flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between`}>
              <div className="inline-flex items-center gap-1 self-start rounded-xl border border-navy-200/80 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('all')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    subScopeFilter === 'all'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  {t('ทั้งหมด', 'All')}
                </button>
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('internal')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    subScopeFilter === 'internal'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{t('ภายใน', 'Internal')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubScopeFilter('external')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    subScopeFilter === 'external'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{t('ภายนอก', 'External')}</span>
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={subVenueSearch}
                  onChange={(e) => setSubVenueSearch(e.target.value)}
                  placeholder={t('ค้นหาเวทีประกวด...', 'Search contest venue...')}
                  className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
                />
              </div>
            </div>

            {/* Venue Cards Grid */}
            {submissionVenueCards.length === 0 ? (
              <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
                {t('ไม่พบเวทีประกวดที่ตรงกับการค้นหา', 'No contest venues match your search.')}
              </div>
            ) : (
              <div className={`${CARD_CLASS} divide-y divide-slate-100 overflow-hidden`}>
                {submissionVenueCards.map((vc) => (
                  <div
                    key={vc.id}
                    onClick={() => enterVenueSubmissions(vc.id)}
                    className="group flex cursor-pointer flex-col gap-3 px-5 py-4 transition-colors hover:bg-navy-50/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ScopeBadge scope={vc.scope} />
                        {vc.isUserExternalVenue && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {t('User เพิ่มเอง', 'User-added')}
                          </span>
                        )}
                        <h3 className="min-w-0 truncate text-sm font-bold text-navy-950 group-hover:text-navy-700">
                          {vc.title}
                        </h3>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {vc.organizer}
                        {vc.announceDate
                          ? ` · ${t('ประกาศผล', 'Announces')} ${formatContestDate(vc.announceDate, lang)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="font-semibold text-navy-950">
                          {t(`${vc.total} โครงการ`, `${vc.total} works`)}
                        </span>
                        {vc.awaiting > 0 && (
                          <span className="font-semibold text-amber-700">
                            {t(`รอประกาศ ${vc.awaiting}`, `${vc.awaiting} pending`)}
                          </span>
                        )}
                        {vc.awarded > 0 && (
                          <span className="font-semibold text-emerald-700">
                            {t(`ได้รางวัล ${vc.awarded}`, `${vc.awarded} awarded`)}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors group-hover:border-navy-900 group-hover:bg-navy-900 group-hover:text-white">
                        <span>{t('จัดการ', 'Open')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}

      {/* Batch Award Title Modal */}
      {batchAwardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-navy-950">
                  {t(
                    `ประกาศได้รับรางวัล (${selectedSubIds.length} โครงการ)`,
                    `Announce Award (${selectedSubIds.length})`,
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBatchAwardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBatchSetResult(
                  selectedSubIds,
                  'awarded',
                  batchAwardTitle,
                  batchAwardNote,
                );
              }}
              className="space-y-4 p-5"
            >
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('ชื่อรางวัลที่ได้รับ *', 'Award Title *')}
                </label>
                <input
                  type="text"
                  value={batchAwardTitle}
                  onChange={(e) => setBatchAwardTitle(e.target.value)}
                  placeholder={t('เช่น รางวัลชนะเลิศอันดับ 1 / รางวัลชมเชย', 'e.g. First Prize / Honorable Mention')}
                  className={`${INPUT_CLASS} mt-1.5 text-xs`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หมายเหตุเพิ่มเติม (ไม่บังคับ)', 'Remarks (Optional)')}
                </label>
                <textarea
                  rows={2}
                  value={batchAwardNote}
                  onChange={(e) => setBatchAwardNote(e.target.value)}
                  placeholder={t('ระบุรายละเอียดหรือคำชมเชยจากคณะกรรมการ...', 'Optional committee notes...')}
                  className={`${INPUT_CLASS} mt-1.5 resize-y text-xs`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBatchAwardOpen(false)}
                  className={BTN.secondary}
                >
                  {t('ยกเลิก', 'Cancel')}
                </button>
                <button type="submit" className={BTN.emerald}>
                  <span>{t('ยืนยันประกาศรางวัล', 'Confirm Award')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Venue Detail Preview Modal */}
      {previewVenue && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-navy-100 px-6 py-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ScopeBadge scope={previewVenue.scope} />
                  <VenueStatusBadge status={previewVenue.status} />
                </div>
                <h2 className="text-lg font-bold text-navy-950">{previewVenue.title}</h2>
                <p className="text-xs text-slate-500">{previewVenue.organizer}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVenue(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
              <div>
                <p className="font-bold text-navy-900">{t('รายละเอียดเวที', 'Description')}</p>
                <p className="mt-1 leading-relaxed text-slate-600">{previewVenue.description}</p>
              </div>
              {previewVenue.conditions && (
                <div>
                  <p className="font-bold text-navy-900">{t('เงื่อนไขการสมัคร', 'Conditions')}</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600">
                    {previewVenue.conditions}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-navy-100 bg-slate-50/70 p-3.5">
                <div>
                  <p className="text-[11px] text-slate-500">{t('เปิดรับสมัคร', 'Opens')}</p>
                  <p className="mt-0.5 font-bold text-navy-950">
                    {formatContestDate(previewVenue.openDate, lang)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">{t('ปิดรับสมัคร', 'Closes')}</p>
                  <p className="mt-0.5 font-bold text-crimson-700">
                    {formatContestDate(previewVenue.closeDate, lang)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">{t('ประกาศผล', 'Announces')}</p>
                  <p className="mt-0.5 font-bold text-navy-950">
                    {formatContestDate(previewVenue.announceDate, lang)}
                  </p>
                </div>
              </div>

              {previewVenue.websiteUrl && (
                <div>
                  <p className="font-bold text-navy-900">{t('ช่องทางการสมัคร', 'Portal URL')}</p>
                  <a
                    href={previewVenue.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-blue-600 hover:underline"
                  >
                    <span>{previewVenue.websiteUrl}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              <div className="space-y-2">
                <p className="font-bold text-navy-900">
                  {t(
                    `โครงสร้าง Template (${previewVenue.templateFields.length} ช่อง · ${previewVenue.templateDocs.length} เอกสาร)`,
                    `Template Structure (${previewVenue.templateFields.length} fields · ${previewVenue.templateDocs.length} docs)`,
                  )}
                </p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {previewVenue.templateFields.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 px-3.5 py-2">
                      <span className="font-medium text-navy-950">
                        {f.label}
                        {f.required && <span className="ml-1 text-crimson-600">*</span>}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {TEMPLATE_FIELD_TYPE_LABELS[f.type].th}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-navy-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setPreviewVenue(null)}
                className={BTN.secondary}
              >
                {t('ปิด', 'Close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = previewVenue;
                  setPreviewVenue(null);
                  setEditingVenue({ venue: target, tab: 'template' });
                }}
                className={BTN.ghost}
              >
                <ListChecks className="h-4 w-4" />
                <span>{t('แก้ไข Template', 'Edit Template')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = previewVenue;
                  setPreviewVenue(null);
                  setEditingVenue({ venue: target, tab: 'info' });
                }}
                className={BTN.primary}
              >
                <Edit3 className="h-4 w-4" />
                <span>{t('แก้ไขข้อมูลเวที', 'Edit Venue')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Venue + Template Modal */}
      {editingVenue && (
        <AdminVenueFormModal
          venue={editingVenue.venue}
          initialTab={editingVenue.tab}
          onClose={() => setEditingVenue(null)}
          onSave={handleSaveVenue}
        />
      )}

      {/* Submission Detail & Result Modal */}
      {selectedSubmission && (
        <AdminSubmissionDetailModal
          submission={selectedSubmission}
          venue={venues.find((v) => v.id === selectedSubmission.venueId)}
          onClose={() => setSelectedSubmission(null)}
          onUpdate={handleUpdateSubmission}
        />
      )}
    </div>
  );
}
