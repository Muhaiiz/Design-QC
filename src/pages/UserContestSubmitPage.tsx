import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Globe,
  Plus,
  Search,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { EvaluationSummary, QualityProject } from '../types/quality';
import {
  loadContestVenues,
  type ContestOutcomeStatus,
  type ContestVenue,
  type VenueScope,
} from '../utils/contestVenues';
import {
  computeEvaluationSummary,
  formatThaiDateTime,
  getSummaryProgramLevel,
  PROGRAM_LEVEL_META,
} from '../utils/workflowEngine';

type VenueFilter = 'all' | VenueScope;

interface VenueSubmissionRecord {
  venueId: string;
  projectId: string;
  submittedAt: string;
  outcome: ContestOutcomeStatus;
  awardTitle?: string;
  note?: string;
  customVenue?: ContestVenue;
}

const VENUE_RECORDS_KEY_PREFIX = 'designqc_contest_venues_v1_';

interface ProjectWithSummary {
  project: QualityProject;
  summary: EvaluationSummary | null;
}

export function UserContestSubmitPage() {
  const { id: routeProjectId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { currentUser, projects, evaluationConfig, submitProjectToContest } = useQuality();

  const [venues] = useState<ContestVenue[]>(() =>
    loadContestVenues().filter((v) => v.active),
  );
  const [scopeFilter, setScopeFilter] = useState<VenueFilter>('all');
  const [search, setSearch] = useState('');
  const [activeVenue, setActiveVenue] = useState<ContestVenue | null>(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customScope, setCustomScope] = useState<VenueScope>('external');
  const [customOrganizer, setCustomOrganizer] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(routeProjectId ?? '');
  const [note, setNote] = useState('');
  const [outcomeInput, setOutcomeInput] = useState<ContestOutcomeStatus>('submitted');
  const [awardInput, setAwardInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const storageKey = currentUser ? `${VENUE_RECORDS_KEY_PREFIX}${currentUser.id}` : null;
  const [venueRecords, setVenueRecords] = useState<Record<string, VenueSubmissionRecord>>({});

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      setVenueRecords(raw ? JSON.parse(raw) : {});
    } catch {
      setVenueRecords({});
    }
  }, [storageKey]);

  const persistVenueRecords = (next: Record<string, VenueSubmissionRecord>) => {
    setVenueRecords(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
    }
  };

  const myEligibleProjects = useMemo<ProjectWithSummary[]>(() => {
    if (!currentUser) return [];
    return projects
      .filter((p) => p.ownerUserId === currentUser.id && p.status === 'Closed')
      .map((project) => ({
        project,
        summary:
          project.evaluationSummary ??
          computeEvaluationSummary(project, evaluationConfig) ??
          null,
      }))
      .filter((item) => Boolean(item.summary?.contestEligible))
      .sort(
        (a, b) =>
          new Date(b.project.updatedAt).getTime() -
          new Date(a.project.updatedAt).getTime(),
      );
  }, [projects, currentUser, evaluationConfig]);

  const readyToSubmitCount = useMemo(
    () => myEligibleProjects.filter((item) => !item.project.contestEntry?.submitted).length,
    [myEligibleProjects],
  );

  const allActiveVenues = useMemo(() => {
    const customList = Object.values(venueRecords)
      .map((r) => r.customVenue)
      .filter((v): v is ContestVenue => Boolean(v));
    return [...venues, ...customList];
  }, [venues, venueRecords]);

  const submittedVenueCount = useMemo(
    () => Object.keys(venueRecords).filter((id) => allActiveVenues.some((v) => v.id === id)).length,
    [venueRecords, allActiveVenues],
  );

  const routeTarget = useMemo<ProjectWithSummary | null>(() => {
    if (!routeProjectId) return null;
    const found = projects.find((p) => p.id === routeProjectId);
    if (!found) return null;
    return {
      project: found,
      summary:
        found.evaluationSummary ??
        computeEvaluationSummary(found, evaluationConfig) ??
        null,
    };
  }, [routeProjectId, projects, evaluationConfig]);

  const routeEligibilityError = useMemo(() => {
    if (!routeProjectId) return null;
    if (!routeTarget) {
      return t('ไม่พบข้อมูลโครงการที่ระบุ', 'The requested project was not found.');
    }
    if (!currentUser || routeTarget.project.ownerUserId !== currentUser.id) {
      return t(
        'คุณไม่ใช่เจ้าของโครงการนี้ จึงไม่สามารถส่งผลงานเข้าประกวดได้',
        'You are not the owner of this project.',
      );
    }
    if (routeTarget.project.status !== 'Closed') {
      return t(
        'โครงการนี้ยังไม่ได้ปิดโครงการ (Closed) กรุณาดำเนินการให้เสร็จสิ้นก่อนส่งเข้าประกวด',
        'This project must be Closed before submitting to the contest.',
      );
    }
    if (!routeTarget.summary?.contestEligible) {
      return t(
        'โครงการนี้ยังไม่ผ่านเกณฑ์ประเมิน 2 ใน 3 (Simple / Innovative) จึงไม่สามารถส่งเข้าประกวดได้',
        'This project did not pass the 2/3 evaluation criteria for contest eligibility.',
      );
    }
    return null;
  }, [routeProjectId, routeTarget, currentUser, t]);

  const internalCount = useMemo(
    () => allActiveVenues.filter((v) => v.scope === 'internal').length,
    [allActiveVenues],
  );
  const externalCount = useMemo(
    () => allActiveVenues.filter((v) => v.scope === 'external').length,
    [allActiveVenues],
  );

  const visibleVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allActiveVenues.filter((v) => {
      if (scopeFilter !== 'all' && v.scope !== scopeFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.organizerTh.toLowerCase().includes(q) ||
        v.organizerEn.toLowerCase().includes(q) ||
        v.descriptionTh.toLowerCase().includes(q)
      );
    });
  }, [scopeFilter, search, allActiveVenues]);

  const openVenueModal = (venue: ContestVenue) => {
    setActiveVenue(venue);
    setFeedback(null);
    const existing = venueRecords[venue.id];
    if (existing) {
      setSelectedProjectId(existing.projectId);
      setOutcomeInput(existing.outcome);
      setAwardInput(existing.awardTitle ?? '');
      setNote(existing.note ?? '');
    } else {
      const defaultId =
        routeProjectId && !routeEligibilityError
          ? routeProjectId
          : myEligibleProjects.find((p) => !p.project.contestEntry?.submitted)?.project.id ??
            myEligibleProjects[0]?.project.id ??
            '';
      setSelectedProjectId(defaultId);
      setOutcomeInput('submitted');
      setAwardInput('');
      setNote('');
    }
  };

  const openCustomModal = () => {
    setFeedback(null);
    setCustomTitle('');
    setCustomScope('external');
    setCustomOrganizer('');
    setNote('');
    const defaultId =
      routeProjectId && !routeEligibilityError
        ? routeProjectId
        : myEligibleProjects.find((p) => !p.project.contestEntry?.submitted)?.project.id ??
          myEligibleProjects[0]?.project.id ??
          '';
    setSelectedProjectId(defaultId);
    setCustomModalOpen(true);
  };

  const handleSubmitCustomContest = (e: FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title || !selectedProjectId) return;
    setFeedback(null);

    const formattedNote = note.trim() ? `[${title}] ${note.trim()}` : `[${title}]`;
    const targetProject = projects.find((p) => p.id === selectedProjectId);
    if (!targetProject?.contestEntry?.submitted) {
      const res = submitProjectToContest(selectedProjectId, formattedNote);
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: res.error || t('ไม่สามารถส่งผลงานเข้าประกวดได้', 'Contest submission failed.'),
        });
        return;
      }
    }

    const organizer = customOrganizer.trim() || t('เวทีประกวดเพิ่มเติม', 'Custom Contest Venue');
    const now = new Date().toISOString();
    const customId = `custom-venue-${Date.now()}`;
    const customVenue: ContestVenue = {
      id: customId,
      scope: customScope,
      organizerTh: organizer,
      organizerEn: organizer,
      title,
      descriptionTh: note.trim() || t('เวทีประกวดที่ผู้ส่งผลงานระบุเพิ่มเติม', 'User-specified contest venue'),
      descriptionEn: note.trim() || 'User-specified contest venue',
      openDateTh: '-',
      closeDateTh: '-',
      openDateEn: '-',
      closeDateEn: '-',
      requiredFieldsTh: [],
      requiredFieldsEn: [],
      requiredDocsTh: [],
      requiredDocsEn: [],
      eligibilityNoteTh: '-',
      eligibilityNoteEn: '-',
      active: true,
      updatedAt: now,
    };

    const nextRecord: VenueSubmissionRecord = {
      venueId: customId,
      projectId: selectedProjectId,
      submittedAt: now,
      outcome: 'submitted',
      note: note.trim() || undefined,
      customVenue,
    };
    persistVenueRecords({ ...venueRecords, [customId]: nextRecord });
    setCustomModalOpen(false);
  };

  const handleSubmitContest = (e: FormEvent) => {
    e.preventDefault();
    if (!activeVenue || !selectedProjectId) return;
    setFeedback(null);

    const formattedNote = note.trim()
      ? `[${activeVenue.title}] ${note.trim()}`
      : `[${activeVenue.title}]`;

    const targetProject = projects.find((p) => p.id === selectedProjectId);
    if (!targetProject?.contestEntry?.submitted) {
      const res = submitProjectToContest(selectedProjectId, formattedNote);
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: res.error || t('ไม่สามารถส่งผลงานเข้าประกวดได้', 'Contest submission failed.'),
        });
        return;
      }
    }

    const nextRecord: VenueSubmissionRecord = {
      venueId: activeVenue.id,
      projectId: selectedProjectId,
      submittedAt: new Date().toISOString(),
      outcome: 'submitted',
      note: note.trim() || undefined,
    };
    persistVenueRecords({ ...venueRecords, [activeVenue.id]: nextRecord });
    setFeedback({
      type: 'ok',
      text: t(
        `ส่งผลงานเข้าประกวดเวที "${activeVenue.title}" เรียบร้อยแล้ว`,
        `Submitted to "${activeVenue.title}" successfully.`,
      ),
    });
  };

  const handleSaveOutcome = (e: FormEvent) => {
    e.preventDefault();
    if (!activeVenue) return;
    const existing = venueRecords[activeVenue.id];
    if (!existing) return;

    const updated: VenueSubmissionRecord = {
      ...existing,
      outcome: outcomeInput,
      awardTitle: outcomeInput === 'awarded' ? awardInput.trim() || undefined : undefined,
      note: note.trim() || existing.note,
    };
    persistVenueRecords({ ...venueRecords, [activeVenue.id]: updated });
    setFeedback({
      type: 'ok',
      text: t('บันทึกผลการประกวดเรียบร้อยแล้ว', 'Contest outcome updated.'),
    });
  };

  const activeRecord = activeVenue ? venueRecords[activeVenue.id] : undefined;
  const activeRecordProject = activeRecord
    ? projects.find((p) => p.id === activeRecord.projectId)
    : undefined;

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace (User)')} ·{' '}
            {t('รายการเวทีประกวดอัปเดตโดยผู้ดูแลระบบ', 'Updated by Admin')}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('เวทีประกวดผลงานนวัตกรรม', 'Innovation Contest Venues')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'เลือกเวทีประกวดทั้งภายในโรงพยาบาลและระดับประเทศ เพื่อเตรียมเอกสารตาม Template และติดตามผลการตัดสิน',
              'Select internal or national contest venues to prepare template documents and track competition outcomes.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
            <Trophy className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            {t(`พร้อมส่ง ${readyToSubmitCount} โครงการ`, `${readyToSubmitCount} Ready`)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1.5 font-semibold text-navy-800 ring-1 ring-navy-200/80">
            {t(`ส่งแล้ว ${submittedVenueCount} เวที`, `${submittedVenueCount} Submitted`)}
          </span>
          <button type="button" onClick={openCustomModal} className={BTN.primarySm}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('ส่งเวทีประกวดอื่นๆ', 'Other Venue')}</span>
          </button>
        </div>
      </div>

      {/* Pre-selected Project Context Banner (when coming from /user/projects/:id/contest) */}
      {routeProjectId && (
        routeEligibilityError ? (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-crimson-200 bg-crimson-50 p-4 text-sm text-crimson-900">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
              <p className="font-semibold">{routeEligibilityError}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/user/contest')}
              className={BTN.secondarySm}
            >
              {t('ดูเวทีประกวดทั้งหมด', 'View All Venues')}
            </button>
          </div>
        ) : routeTarget && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  {routeTarget.project.projectCode}
                </span>
                {routeTarget.summary && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {t(
                      `${routeTarget.summary.averageTotalScore}/100 คะแนน · ผ่านเกณฑ์ 2 ใน 3`,
                      `${routeTarget.summary.averageTotalScore}/100 · 2/3 Eligible`,
                    )}
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-sm font-bold text-navy-950">
                {t('โครงการที่เลือกส่งประกวด:', 'Selected Project:')}{' '}
                {routeTarget.project.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/user/projects/${routeTarget.project.id}`)}
              className={BTN.secondarySm}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ดูรายละเอียดโครงการ', 'View Project')}</span>
            </button>
          </div>
        )
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 self-start rounded-2xl border border-navy-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(9,24,48,0.03)]">
          <button
            type="button"
            onClick={() => setScopeFilter('all')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <span>{t(`ทั้งหมด (${allActiveVenues.length})`, `All (${allActiveVenues.length})`)}</span>
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter('internal')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'internal'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(`ภายใน (${internalCount})`, `Internal (${internalCount})`)}</span>
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter('external')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'external'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(`ภายนอก (${externalCount})`, `External (${externalCount})`)}</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ค้นหาเวทีประกวด...', 'Search contest venue...')}
            className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
          />
        </div>
      </div>

      {/* 2-Column Contest Venue Grid */}
      {visibleVenues.length === 0 ? (
        <div className="rounded-2xl border border-navy-200/80 bg-white p-10 text-center text-sm text-slate-500">
          {t('ไม่พบเวทีประกวดที่ตรงกับเงื่อนไขการค้นหา', 'No contest venues match your filter.')}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleVenues.map((venue) => {
            const record = venueRecords[venue.id];
            const submittedProject = record
              ? projects.find((p) => p.id === record.projectId)
              : undefined;
            const isInternal = venue.scope === 'internal';

            return (
              <div
                key={venue.id}
                className="flex flex-col justify-between rounded-2xl border border-navy-200/80 bg-white p-5 transition-colors hover:border-navy-300"
              >
                <div>
                  {/* Top Metadata Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs">
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          isInternal
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isInternal
                          ? t('ภายใน', 'Internal')
                          : t('ภายนอก', 'External')}
                      </span>
                      <span className="truncate text-slate-500">
                        {t(venue.organizerTh, venue.organizerEn)}
                      </span>
                    </div>

                    {record && (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          record.outcome === 'awarded'
                            ? 'bg-emerald-50 text-emerald-700'
                            : record.outcome === 'finalist'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {record.outcome === 'awarded' ? (
                          <>
                            <Award className="h-3 w-3" aria-hidden="true" />
                            <span>{record.awardTitle || t('ได้รับรางวัล', 'Awarded')}</span>
                          </>
                        ) : record.outcome === 'finalist' ? (
                          <>
                            <Trophy className="h-3 w-3" aria-hidden="true" />
                            <span>{t('เข้ารอบชิงฯ', 'Finalist')}</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{t('ส่งผลงานแล้ว', 'Submitted')}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <h2 className="mt-3 text-base font-bold text-navy-950">
                    {venue.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {t(venue.descriptionTh, venue.descriptionEn)}
                  </p>

                  {/* Minimal Metadata Line */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>
                        {t(venue.openDateTh, venue.openDateEn)} –{' '}
                        {t(venue.closeDateTh, venue.closeDateEn)}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>
                        {t(
                          `ข้อมูล ${venue.requiredFieldsTh.length} · เอกสาร ${venue.requiredDocsTh.length}`,
                          `${venue.requiredFieldsEn.length} fields · ${venue.requiredDocsEn.length} docs`,
                        )}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  {record && submittedProject ? (
                    <>
                      <p className="min-w-0 flex-1 truncate text-xs text-slate-600">
                        <span className="text-slate-400">{t('ส่งแล้ว:', 'Project:')}</span>{' '}
                        <span className="font-semibold text-navy-950">
                          {submittedProject.title}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => openVenueModal(venue)}
                        className={BTN.secondarySm}
                      >
                        <span>{t('จัดการและบันทึกผล', 'Manage & Result')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="min-w-0 flex-1 truncate text-xs text-slate-500">
                        {t(venue.eligibilityNoteTh, venue.eligibilityNoteEn)}
                      </p>
                      <button
                        type="button"
                        onClick={() => openVenueModal(venue)}
                        className={BTN.primarySm}
                      >
                        <span>{t('เลือกเวทีส่งผลงาน', 'Select Venue')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Venue Detail / Submission / Outcome Modal */}
      {activeVenue && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contest-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-navy-100 bg-white px-5 py-4">
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    activeVenue.scope === 'internal'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {activeVenue.scope === 'internal'
                    ? t('ภายใน', 'Internal')
                    : t('ภายนอก', 'External')}
                </span>
                <h2
                  id="contest-modal-title"
                  className="mt-1.5 text-lg font-bold text-navy-950"
                >
                  {activeVenue.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(activeVenue.organizerTh, activeVenue.organizerEn)} ·{' '}
                  {t('ปิดรับ', 'Closes')} {t(activeVenue.closeDateTh, activeVenue.closeDateEn)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveVenue(null)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                aria-label={t('ปิดหน้าต่าง', 'Close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {feedback && (
                <div
                  role="status"
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                    feedback.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-crimson-200 bg-crimson-50 text-crimson-900'
                  }`}
                >
                  {feedback.type === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                  )}
                  <span className="font-medium">{feedback.text}</span>
                </div>
              )}

              {/* Template Requirements Summary */}
              <div className="grid gap-3 rounded-xl border border-navy-100 bg-slate-50/80 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold text-navy-900">
                    {t('ข้อมูลที่ต้องเตรียม', 'Required Information')}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {(lang === 'en' ? activeVenue.requiredFieldsEn : activeVenue.requiredFieldsTh).map(
                      (item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{item}</span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold text-navy-900">
                    {t('เอกสารแนบตาม Template', 'Required Attachments')}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {(lang === 'en' ? activeVenue.requiredDocsEn : activeVenue.requiredDocsTh).map(
                      (doc) => (
                        <li key={doc} className="flex items-start gap-1.5">
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span>{doc}</span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              </div>

              {activeRecord && activeRecordProject ? (
                <form onSubmit={handleSaveOutcome} className="space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-emerald-800">
                          {t('โครงการที่ส่งเข้าประกวด', 'Submitted Project')}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-navy-950">
                          {activeRecordProject.projectCode} · {activeRecordProject.title}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-800">
                          {t('ส่งเมื่อ', 'Submitted at')}{' '}
                          {formatThaiDateTime(activeRecord.submittedAt, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/user/projects/${activeRecordProject.id}`)}
                        className={BTN.secondarySm}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('ดูโครงการ', 'View Project')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contest-outcome"
                        className="block text-xs font-semibold text-navy-900"
                      >
                        {t('สถานะผลการประกวด', 'Contest Outcome Status')}
                      </label>
                      <select
                        id="contest-outcome"
                        value={outcomeInput}
                        onChange={(e) => setOutcomeInput(e.target.value as ContestOutcomeStatus)}
                        className={`${SELECT_CLASS} mt-1.5 w-full`}
                      >
                        <option value="submitted">{t('ส่งผลงานแล้ว (รอผลตัดสิน)', 'Submitted (Pending)')}</option>
                        <option value="finalist">{t('ผ่านเข้ารอบชิงชนะเลิศ', 'Finalist')}</option>
                        <option value="awarded">{t('ได้รับรางวัล', 'Awarded')}</option>
                      </select>
                    </div>

                    {outcomeInput === 'awarded' && (
                      <div>
                        <label
                          htmlFor="contest-award-title"
                          className="block text-xs font-semibold text-navy-900"
                        >
                          {t('ชื่อรางวัลที่ได้รับ', 'Award Title')}
                        </label>
                        <input
                          id="contest-award-title"
                          type="text"
                          value={awardInput}
                          onChange={(e) => setAwardInput(e.target.value)}
                          placeholder={t('เช่น รางวัลชนะเลิศ / ชมเชย', 'e.g. First Prize / Honorable Mention')}
                          className={`${INPUT_CLASS} mt-1.5`}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contest-manage-note"
                      className="block text-xs font-semibold text-navy-900"
                    >
                      {t('บันทึกเพิ่มเติม', 'Notes')}
                    </label>
                    <textarea
                      id="contest-manage-note"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className={`${INPUT_CLASS} mt-1.5 resize-y`}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveVenue(null)}
                      className={BTN.secondary}
                    >
                      {t('ปิด', 'Close')}
                    </button>
                    <button type="submit" className={BTN.primary}>
                      <span>{t('บันทึกผลการประกวด', 'Save Result')}</span>
                    </button>
                  </div>
                </form>
              ) : myEligibleProjects.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                  <p className="font-bold">
                    {t(
                      'ยังไม่มีโครงการที่ปิดสมบูรณ์และผ่านเกณฑ์ 2 ใน 3',
                      'No Eligible Closed Projects Yet',
                    )}
                  </p>
                  <p className="mt-1 text-xs text-amber-900">
                    {t(
                      'โครงการต้องมีสถานะ Closed และผ่านการประเมินจากคณะทำงานอย่างน้อย 2 ใน 3 ท่านจึงจะส่งเข้าประกวดได้',
                      'A project must be Closed and pass at least 2/3 Working Team evaluations before contest submission.',
                    )}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/user/projects')}
                      className={BTN.secondarySm}
                    >
                      {t('ไปที่หน้าโครงการของฉัน', 'Go to My Projects')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitContest} className="space-y-4">
                  <div>
                    <label
                      htmlFor="contest-project-select"
                      className="block text-xs font-semibold text-navy-900"
                    >
                      {t('เลือกโครงการที่ต้องการส่งเข้าประกวด', 'Select Project to Submit')}
                    </label>
                    <select
                      id="contest-project-select"
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className={`${SELECT_CLASS} mt-1.5 w-full`}
                      required
                    >
                      {myEligibleProjects.map(({ project, summary }) => {
                        const level = summary ? getSummaryProgramLevel(summary) : null;
                        return (
                          <option key={project.id} value={project.id}>
                            {project.projectCode} — {project.title}
                            {summary ? ` (${summary.averageTotalScore}/100` : ''}
                            {level
                              ? ` · ${t(PROGRAM_LEVEL_META[level].shortLabel, PROGRAM_LEVEL_META[level].enLabel)})`
                              : summary
                                ? ')'
                                : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contest-submit-note"
                      className="block text-xs font-semibold text-navy-900"
                    >
                      {t(
                        'หมายเหตุ / จุดเด่นของผลงานและผู้นำเสนอ (ไม่บังคับ)',
                        'Highlights / Presenter Note (Optional)',
                      )}
                    </label>
                    <textarea
                      id="contest-submit-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={t(
                        'ระบุจุดเด่นของผลงาน รายชื่อผู้นำเสนอ หรือลิงก์เอกสารเพิ่มเติม...',
                        'Add key highlights, presenter names, or supporting links...',
                      )}
                      className={`${INPUT_CLASS} mt-1.5 resize-y`}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveVenue(null)}
                      className={BTN.secondary}
                    >
                      {t('ยกเลิก', 'Cancel')}
                    </button>
                    <button type="submit" className={BTN.emerald}>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{t('ยืนยันส่งผลงานเข้าประกวด', 'Confirm Submission')}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Custom / Other Venue Submission Modal */}
      {customModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-venue-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4">
              <div>
                <h2 id="custom-venue-modal-title" className="text-base font-bold text-navy-950">
                  {t('ส่งผลงานเข้าประกวดเวทีอื่นๆ', 'Submit to Other Contest Venue')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    'ระบุชื่อเวทีประกวดที่อยู่นอกเหนือจากรายการในระบบ',
                    'Specify a contest venue not listed in the system.',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                aria-label={t('ปิดหน้าต่าง', 'Close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {feedback && (
                <div
                  role="status"
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                    feedback.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-crimson-200 bg-crimson-50 text-crimson-900'
                  }`}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                  <span className="font-medium">{feedback.text}</span>
                </div>
              )}

              {myEligibleProjects.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                  <p className="font-bold">
                    {t(
                      'ยังไม่มีโครงการที่ปิดสมบูรณ์และผ่านเกณฑ์ 2 ใน 3',
                      'No Eligible Closed Projects Yet',
                    )}
                  </p>
                  <p className="mt-1 text-xs text-amber-900">
                    {t(
                      'โครงการต้องมีสถานะ Closed และผ่านการประเมินจากคณะทำงานอย่างน้อย 2 ใน 3 ท่านจึงจะส่งเข้าประกวดได้',
                      'A project must be Closed and pass at least 2/3 Working Team evaluations before contest submission.',
                    )}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitCustomContest} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-navy-900">
                        {t('ชื่อเวทีประกวด *', 'Venue Name *')}
                      </label>
                      <input
                        type="text"
                        value={customTitle}
                        onChange={(e) => setCustomTitle(e.target.value)}
                        placeholder={t('เช่น งานประชุมวิชาการระดับชาติ...', 'e.g. Regional Innovation Award 2026')}
                        className={`${INPUT_CLASS} mt-1.5`}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-navy-900">
                        {t('ประเภทเวที', 'Scope')}
                      </label>
                      <select
                        value={customScope}
                        onChange={(e) => setCustomScope(e.target.value as VenueScope)}
                        className={`${SELECT_CLASS} mt-1.5 w-full`}
                      >
                        <option value="internal">{t('ภายใน', 'Internal')}</option>
                        <option value="external">{t('ภายนอก', 'External')}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-navy-900">
                      {t('หน่วยงานผู้จัด (ไม่บังคับ)', 'Organizer (Optional)')}
                    </label>
                    <input
                      type="text"
                      value={customOrganizer}
                      onChange={(e) => setCustomOrganizer(e.target.value)}
                      placeholder={t('เช่น กระทรวงสาธารณสุข / มหาวิทยาลัย...', 'e.g. Ministry of Public Health')}
                      className={`${INPUT_CLASS} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-navy-900">
                      {t('เลือกโครงการที่ต้องการส่งเข้าประกวด *', 'Select Project to Submit *')}
                    </label>
                    <select
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className={`${SELECT_CLASS} mt-1.5 w-full`}
                      required
                    >
                      {myEligibleProjects.map(({ project, summary }) => {
                        const level = summary ? getSummaryProgramLevel(summary) : null;
                        return (
                          <option key={project.id} value={project.id}>
                            {project.projectCode} — {project.title}
                            {summary ? ` (${summary.averageTotalScore}/100` : ''}
                            {level
                              ? ` · ${t(PROGRAM_LEVEL_META[level].shortLabel, PROGRAM_LEVEL_META[level].enLabel)})`
                              : summary
                                ? ')'
                                : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-navy-900">
                      {t('หมายเหตุ / รายละเอียดเพิ่มเติม (ไม่บังคับ)', 'Notes (Optional)')}
                    </label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={t('ระบุวันส่ง ลิงก์อ้างอิง หรือรายชื่อผู้นำเสนอ...', 'Add reference link or presenter info...')}
                      className={`${INPUT_CLASS} mt-1.5 resize-y`}
                    />
                  </div>

                  <div className="flex justify-end gap-2 border-t border-navy-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setCustomModalOpen(false)}
                      className={BTN.secondary}
                    >
                      {t('ยกเลิก', 'Cancel')}
                    </button>
                    <button type="submit" className={BTN.emerald}>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{t('ยืนยันส่งผลงานเข้าประกวด', 'Confirm Submission')}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
