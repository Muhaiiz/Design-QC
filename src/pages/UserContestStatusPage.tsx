import {
  Award,
  CheckCircle2,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ResultStatusBadge,
  ScopeBadge,
  SubmissionStatusBadge,
} from '../components/contest/ContestStatusBadges';
import { UserContestFormModal } from '../components/contest/UserContestFormModal';
import { UserExternalVenueModal } from '../components/contest/UserExternalVenueModal';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  formatContestDate,
  loadContestSubmissions,
  loadContestVenues,
  saveContestSubmissions,
  type ContestSubmission,
  type ContestVenue,
  type VenueScope,
} from '../utils/contestVenues';
import { computeEvaluationSummary, formatThaiDateTime } from '../utils/workflowEngine';

type StatusFilter = 'all' | 'draft' | 'pending' | 'awarded';

export function UserContestStatusPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lang, t } = useLanguage();
  const { currentUser, projects, evaluationConfig, submitProjectToContest } = useQuality();

  const initialFilter = (searchParams.get('filter') as StatusFilter) || 'all';
  const [venues] = useState<ContestVenue[]>(() => loadContestVenues());
  const [allSubmissions, setAllSubmissions] = useState<ContestSubmission[]>(() =>
    loadContestSubmissions(),
  );

  const [scopeFilter, setScopeFilter] = useState<'all' | VenueScope>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    ['all', 'draft', 'pending', 'awarded'].includes(initialFilter) ? initialFilter : 'all',
  );
  const [search, setSearch] = useState('');

  // Modals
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

  const eligibleProjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of myProjects) {
      if (p.status !== 'Closed') continue;
      const summary = p.evaluationSummary ?? computeEvaluationSummary(p, evaluationConfig);
      if (summary?.contestEligible) ids.add(p.id);
    }
    return ids;
  }, [myProjects, evaluationConfig]);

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

  const visibleSubmissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mySubmissions.filter((s) => {
      if (scopeFilter !== 'all' && s.venueScope !== scopeFilter) return false;
      if (statusFilter === 'draft' && s.submissionStatus !== 'draft') return false;
      if (
        statusFilter === 'pending' &&
        (s.submissionStatus === 'draft' || s.resultStatus !== 'pending')
      ) {
        return false;
      }
      if (statusFilter === 'awarded' && s.resultStatus !== 'awarded') return false;
      if (!q) return true;
      return (
        s.projectTitle.toLowerCase().includes(q) ||
        s.projectCode.toLowerCase().includes(q) ||
        s.venueTitle.toLowerCase().includes(q) ||
        s.venueOrganizer.toLowerCase().includes(q)
      );
    });
  }, [mySubmissions, scopeFilter, statusFilter, search]);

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

  if (!currentUser) return null;

  return (
    <div className="space-y-5">
      <PageBackTop
        customTo="/user/contest"
        customLabel={t('ย้อนกลับหน้าส่งผลงานเข้าประกวด', 'Back to Contest Submission')}
      />

      {/* Executive Header */}
      <div>
        <p className="text-xs font-semibold text-crimson-600">
          {t('พื้นที่ทำงานผู้ส่งผลงาน (User)', 'Submitter Workspace')} · {currentUser.department}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('ติดตามสถานะการส่งประกวด', 'Track Contest Submissions')}
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {t(
            'ตรวจสอบฉบับร่างที่กรอกค้างไว้ สถานะการพิจารณา และอัปเดตผลรางวัลของผลงานทั้งหมด',
            'Review drafts, track evaluation status, and update contest awards.',
          )}
        </p>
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

      {/* Main Container */}
      <div className="space-y-4 rounded-2xl border border-navy-200/80 bg-slate-100/70 p-4 sm:p-5">
        {/* Toolbar */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ค้นหาชื่อโครงการ รหัส หรือชื่อเวที...', 'Search project, code, or venue...')}
              className={`${INPUT_CLASS} h-10 bg-white py-0 pl-10 pr-3.5 text-xs sm:text-sm`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <div className="relative">
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value as 'all' | VenueScope)}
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
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label={t('สถานะการส่ง', 'Submission Status')}
                className={`${SELECT_CLASS} h-10 cursor-pointer appearance-none bg-white py-0 pl-3.5 pr-9 text-xs font-medium sm:text-sm`}
              >
                <option value="all">{t('ทุกสถานะ', 'All Statuses')}</option>
                <option value="draft">{t('ฉบับร่าง', 'Draft')}</option>
                <option value="pending">{t('รอประกาศผล', 'Awaiting Results')}</option>
                <option value="awarded">{t('ได้รับรางวัล', 'Awarded')}</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* List */}
        {visibleSubmissions.length === 0 ? (
          <div className="rounded-xl border border-navy-200/70 bg-white p-10 text-center">
            <p className="text-sm text-slate-500">
              {t('ไม่พบรายการผลงานที่ตรงกับเงื่อนไข', 'No matching contest submissions found.')}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/user/contest')}
                className={BTN.primarySm}
              >
                {t('เลือกเวทีประกวด', 'Browse Venues')}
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
                  onClick={() => setViewSubmission(sub)}
                  className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-navy-200/70 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(9,24,48,0.03)] transition-all hover:border-navy-400 hover:shadow-[0_4px_12px_-4px_rgba(9,24,48,0.1)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="shrink-0 whitespace-nowrap rounded bg-navy-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy-800">
                        {sub.projectCode}
                      </span>
                      <h3 className="min-w-0 truncate text-[15px] font-bold text-navy-950 transition-colors group-hover:text-navy-700">
                        {sub.projectTitle}
                      </h3>
                      {sub.submissionStatus === 'draft' ? (
                        <SubmissionStatusBadge status="draft" />
                      ) : (
                        <ResultStatusBadge
                          status={sub.resultStatus}
                          awardTitle={sub.awardTitle}
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isInternal ? 'text-navy-700' : 'text-crimson-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isInternal ? 'bg-navy-600' : 'bg-crimson-500'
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

                  <div
                    className="flex shrink-0 items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {sub.submissionStatus === 'draft' ? (
                      <button
                        type="button"
                        onClick={() => handleResumeDraft(sub)}
                        className={`${BTN.primarySm} justify-center sm:min-w-[88px]`}
                      >
                        {t('กรอกต่อ', 'Resume')}
                      </button>
                    ) : sub.venueScope === 'external' ? (
                      <button
                        type="button"
                        onClick={() => setExternalModalContext({ existing: sub })}
                        className={`${BTN.emeraldSm} justify-center sm:min-w-[88px]`}
                      >
                        {t('อัปเดตผล', 'Update')}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setViewSubmission(sub)}
                      className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900"
                    >
                      {t('รายละเอียด', 'Details')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom-left Back Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => navigate('/user/contest')}
          className={`${BTN.dangerSoft} px-6`}
        >
          {t('กลับ', 'Back')}
        </button>
      </div>

      {/* Modal 1: Resume Internal Draft */}
      {formContext && (
        <UserContestFormModal
          venue={formContext.venue}
          existingSubmission={formContext.existing}
          userProjects={myProjects}
          eligibleProjectIds={eligibleProjectIds}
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
          }}
        />
      )}

      {/* Modal 2: Self-Added / External Update */}
      {externalModalContext && (
        <UserExternalVenueModal
          existingSubmission={externalModalContext.existing}
          userProjects={myProjects}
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
          }}
        />
      )}

      {/* Modal 3: Read-only Internal Submission View */}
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

              {(viewSubmission.externalReferenceCode || viewSubmission.externalProofFileName) && (
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-crimson-100 bg-crimson-50/40 p-3.5">
                  <div>
                    <p className="text-[11px] text-slate-500">
                      {t('รหัสอ้างอิงภายนอก', 'External Ref Code')}
                    </p>
                    <p className="mt-0.5 font-mono font-bold text-navy-950">
                      {viewSubmission.externalReferenceCode || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">
                      {t('หลักฐานการส่ง', 'Submission Proof')}
                    </p>
                    <p className="mt-0.5 truncate font-semibold text-navy-950">
                      {viewSubmission.externalProofFileName || '-'}
                    </p>
                  </div>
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
