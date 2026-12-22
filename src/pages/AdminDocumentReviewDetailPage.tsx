import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { WorkingTeamEvaluationsPanel } from '../components/ui/WorkingTeamEvaluationsPanel';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { ProgramLevel } from '../types/quality';
import { loadContestVenues } from '../utils/contestVenues';
import {
  canAdminReviewAbstract,
  canAdminReviewFinal,
  computeEvaluationSummary,
  formatProgramLevelLabel,
  getSummaryProgramLevel,
  loadProjectCategories,
} from '../utils/workflowEngine';

export function AdminDocumentReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    projects,
    accounts,
    evaluationConfig,
    adminReviewAbstract,
    adminReviewFinalSubmission,
  } = useQuality();
  const { t } = useLanguage();

  const project = projects.find((p) => p.id === id);
  const activeJudges = accounts.filter((a) => a.role === 'judge' && a.active);
  const previousCycleProject = project?.previousCycleProjectId
    ? projects.find((p) => p.id === project.previousCycleProjectId)
    : undefined;
  const previousTeamIds =
    previousCycleProject?.assignedWorkingTeamIds &&
    previousCycleProject.assignedWorkingTeamIds.length > 0
      ? previousCycleProject.assignedWorkingTeamIds
      : previousCycleProject?.assignedJudgeId
        ? [previousCycleProject.assignedJudgeId]
        : [];
  const defaultTeamIds = (
    project?.assignedWorkingTeamIds && project.assignedWorkingTeamIds.length > 0
      ? project.assignedWorkingTeamIds
      : previousTeamIds
  ).filter((memberId) => activeJudges.some((j) => j.id === memberId));

  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>(defaultTeamIds);
  const didSyncDefaultsRef = useRef(defaultTeamIds.length > 0);

  useEffect(() => {
    if (!didSyncDefaultsRef.current && defaultTeamIds.length > 0) {
      didSyncDefaultsRef.current = true;
      setSelectedTeamIds(defaultTeamIds);
    }
  }, [defaultTeamIds]);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const contestVenues = useMemo(() => loadContestVenues(), []);
  const projectCategories = useMemo(() => loadProjectCategories(), []);
  const currentEvalSummary = useMemo(() => {
    if (!project) return undefined;
    return project.evaluationSummary ?? computeEvaluationSummary(project, evaluationConfig);
  }, [project, evaluationConfig]);

  const currentSuggestedLevel: ProgramLevel = useMemo(() => {
    const raw =
      project?.adminFinalProgramLevel ??
      (currentEvalSummary ? getSummaryProgramLevel(currentEvalSummary) : undefined);
    const formatted = raw ? formatProgramLevelLabel(raw) : projectCategories[0] ?? 'Simple / Innovative';
    return formatted;
  }, [project?.adminFinalProgramLevel, currentEvalSummary, projectCategories]);

  const categoryOptions = useMemo(() => {
    if (projectCategories.includes(currentSuggestedLevel)) return projectCategories;
    return [currentSuggestedLevel, ...projectCategories];
  }, [projectCategories, currentSuggestedLevel]);

  const [selectedProgramLevel, setSelectedProgramLevel] =
    useState<ProgramLevel>(currentSuggestedLevel);
  const [recommendedVenueIds, setRecommendedVenueIds] = useState<string[]>(
    project?.recommendedContestVenueIds ?? [],
  );

  useEffect(() => {
    setSelectedProgramLevel(currentSuggestedLevel);
  }, [currentSuggestedLevel]);

  const toggleRecommendedVenue = (venueId: string) => {
    setRecommendedVenueIds((prev) =>
      prev.includes(venueId) ? prev.filter((item) => item !== venueId) : [...prev, venueId],
    );
  };

  if (!project) {
    return (
      <div className="space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ระบุ', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  const canReviewAbs = canAdminReviewAbstract(project);
  const canReviewFinal = canAdminReviewFinal(project);

  const handleAddTeamMember = (memberId: string) => {
    if (!memberId || selectedTeamIds.includes(memberId)) return;
    setSelectedTeamIds((prev) => [...prev, memberId]);
  };

  const handleRemoveTeamMember = (memberId: string) => {
    setSelectedTeamIds((prev) => prev.filter((item) => item !== memberId));
  };

  const handleAbstractDecision = (decision: 'forwarded' | 'revision_required') => {
    setNotice(null);
    const res = adminReviewAbstract(project.id, decision, comment, selectedTeamIds);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ดำเนินการไม่สำเร็จ', 'Action failed') });
      return;
    }
    setComment('');
    setNotice({
      type: 'ok',
      text:
        decision === 'forwarded'
          ? t(
              `มอบหมายแผนงาน ${project.projectCode} ให้ Working Team (${res.data?.assignedWorkingTeamNames?.length ?? 3} คน) เรียบร้อยแล้ว`,
              `Plan ${project.projectCode} assigned to Working Team (${res.data?.assignedWorkingTeamNames?.length ?? 3} members).`,
            )
          : t(
              `ส่งแผนงาน ${project.projectCode} กลับให้ผู้ส่งผลงานแก้ไขเรียบร้อยแล้ว`,
              `Plan ${project.projectCode} returned to submitter for revision.`,
            ),
    });
  };

  const handleFinalReviewDecision = (decision: 'approved' | 'revision_required') => {
    setNotice(null);
    const recommendedTitles = contestVenues
      .filter((v) => recommendedVenueIds.includes(v.id))
      .map((v) => v.title);

    const res = adminReviewFinalSubmission(
      project.id,
      decision,
      comment,
      decision === 'approved'
        ? {
            finalProgramLevel: selectedProgramLevel,
            recommendedContestVenueIds: recommendedVenueIds,
            recommendedContestVenueTitles: recommendedTitles,
          }
        : undefined,
    );
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ดำเนินการไม่สำเร็จ', 'Action failed') });
      return;
    }
    setComment('');
    const chosenLabel = formatProgramLevelLabel(selectedProgramLevel);
    setNotice({
      type: 'ok',
      text:
        decision === 'approved'
          ? t(
              `ยืนยันปิดโครงการ ${project.projectCode} เรียบร้อยแล้ว · ประเภท: ${chosenLabel}${
                recommendedTitles.length > 0
                  ? ` · แนะนำเวที: ${recommendedTitles.join(', ')}`
                  : ''
              }`,
              `Closed ${project.projectCode} (${chosenLabel}) successfully.`,
            )
          : t(
              'ส่งกลับให้ User แก้ไขผลงาน (ขั้น DO) เรียบร้อยแล้ว',
              'Returned to submitter for revision (Step 2: DO).',
            ),
    });
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            notice.type === 'err'
              ? 'border-rose-200/80 bg-rose-50/70 text-rose-900'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
          }`}
        >
          {notice.type === 'err' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <span>{notice.text}</span>
            {notice.type === 'ok' && (
              <button
                type="button"
                onClick={() => navigate('/admin/document-review')}
                className={BTN.secondarySm}
              >
                {t('กลับหน้าคิวตรวจสอบเอกสาร', 'Back to Document Review Queue')}
              </button>
            )}
          </div>
        </div>
      )}

      {(canReviewAbs || canReviewFinal) && (
        <div className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/75 p-6">
          <div>
            <p className="font-mono text-xs font-bold text-crimson-600">
              {t('Admin Review · ตรวจสอบเอกสารและดำเนินการ', 'Admin Review')}
            </p>
            <h2 className="mt-1 text-base font-bold text-navy-950">
              {canReviewAbs
                ? t(
                    'ตรวจสอบแผนงาน & มอบหมาย Working Team · Step 1: PLAN',
                    'Screen Plan & Assign Working Team · Step 1: PLAN',
                  )
                : t(
                    'สรุปประเภทโครงการและปิดโครงการ · Step 4: CLOSED',
                    'Summarize Project Category & Close · Step 4: CLOSED',
                  )}
            </h2>
          </div>

          {canReviewFinal && <WorkingTeamEvaluationsPanel project={project} />}

          {/* Admin Final Summary: Project Category + Recommended Contest Venues */}
          {canReviewFinal && (
            <div className="space-y-3">
              {/* Box 1: สรุปประเภทโครงการ * */}
              <div className="flex flex-col gap-3 rounded-2xl border border-navy-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label
                    htmlFor="adminSummaryProgramLevel"
                    className="block text-sm font-bold text-navy-950"
                  >
                    {t('สรุปประเภทโครงการ', 'Final Project Category')}{' '}
                    <span className="text-crimson-600">*</span>
                  </label>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t('ประเภทปัจจุบัน:', 'Current category:')}{' '}
                    {formatProgramLevelLabel(currentSuggestedLevel)}
                  </p>
                </div>

                <select
                  id="adminSummaryProgramLevel"
                  value={selectedProgramLevel}
                  onChange={(e) => setSelectedProgramLevel(e.target.value as ProgramLevel)}
                  className={`${SELECT_CLASS} w-full font-semibold sm:w-72`}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Box 2: แนะนำเวทีประกวด */}
              <div className="space-y-3 rounded-2xl border border-navy-200/80 bg-white p-4">
                <div>
                  <p className="text-sm font-bold text-navy-950">
                    {t('แนะนำเวทีประกวด', 'Recommend Contest Venues')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t(
                      'เลือกเวทีประกวดที่เหมาะกับผลงานนี้ (เลือกได้มากกว่า 1 เวที)',
                      'Select contest venues suitable for this project (multiple allowed)',
                    )}
                  </p>
                </div>

                {contestVenues.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {t('ยังไม่มีเวทีประกวดในระบบ', 'No contest venues configured yet.')}
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {contestVenues.map((venue) => {
                      const checked = recommendedVenueIds.includes(venue.id);
                      return (
                        <label
                          key={venue.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-all ${
                            checked
                              ? 'border-navy-800 bg-navy-50/70 text-navy-950 ring-1 ring-navy-900/10'
                              : 'border-navy-200/80 bg-white text-slate-700 hover:border-navy-300 hover:bg-slate-50/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRecommendedVenue(venue.id)}
                            className="h-4 w-4 shrink-0 rounded border-navy-300 text-navy-900"
                          />
                          <span className="truncate">{venue.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {canReviewAbs && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="reviewAssignTeam"
                  className="flex items-center gap-1.5 text-xs font-semibold text-navy-900"
                >
                  <UserCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>
                    {t(
                      'เลือก Working Team (อย่างน้อย 3 คน) *',
                      'Assign Working Team (min. 3) *',
                    )}
                  </span>
                  {previousTeamIds.length > 0 && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200/70">
                      {t('ตั้งต้นจากกรรมการรอบก่อน (แก้ไขได้)', 'Pre-filled from previous round')}
                    </span>
                  )}
                </label>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    selectedTeamIds.length >= 3 ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {t(`${selectedTeamIds.length} คน`, `${selectedTeamIds.length}`)}
                </span>
              </div>

              {selectedTeamIds.length > 0 && (
                <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white">
                  {selectedTeamIds.map((memberId, idx) => {
                    const member = activeJudges.find((j) => j.id === memberId);
                    if (!member) return null;
                    return (
                      <li
                        key={memberId}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-navy-900"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-4 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="truncate">{member.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveTeamMember(memberId)}
                          className="shrink-0 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={t('นำออก', 'Remove')}
                        >
                          ×
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <select
                id="reviewAssignTeam"
                value=""
                onChange={(e) => handleAddTeamMember(e.target.value)}
                className={`mt-2 block h-[42px] w-full ${SELECT_CLASS}`}
              >
                <option value="">
                  {t(
                    '+ เพิ่มสมาชิก Working Team (เลือกให้ครบอย่างน้อย 3 คน)...',
                    '+ Add Working Team member (select at least 3)...',
                  )}
                </option>
                {activeJudges
                  .filter((j) => !selectedTeamIds.includes(j.id))
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name}
                      {j.specialty ? ` · ${j.specialty}` : ` · ${j.department}`}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="adminReviewCmt" className="block text-xs font-semibold text-slate-700">
              {t('หมายเหตุ / ความเห็นจาก Admin', 'Admin Notes / Feedback')}
            </label>
            <textarea
              id="adminReviewCmt"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t(
                'กรอกข้อเสนอแนะหรือบันทึกเพิ่มเติมสำหรับทีมพัฒนาคุณภาพ...',
                'Enter feedback or notes for the quality team...',
              )}
              className={`mt-1.5 ${INPUT_CLASS} py-2`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            {canReviewAbs && (
              <>
                <button
                  type="button"
                  onClick={() => handleAbstractDecision('revision_required')}
                  className={BTN.dangerSoft}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ส่งกลับ User แก้ไข', 'Return for Revision')}</span>
                </button>
                <button
                  type="button"
                  disabled={selectedTeamIds.length < 3}
                  onClick={() => handleAbstractDecision('forwarded')}
                  className={BTN.primary}
                >
                  <span>
                    {t(
                      'มอบหมายและส่งให้ Working Team',
                      'Assign & Forward to Working Team',
                    )}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}

            {canReviewFinal && (
              <>
                <button
                  type="button"
                  onClick={() => handleFinalReviewDecision('revision_required')}
                  className={BTN.dangerSoft}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ส่งกลับ User แก้ไข', 'Return to User')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFinalReviewDecision('approved')}
                  className={BTN.emerald}
                >
                  <span>{t('ยืนยันปิดโครงการ (CLOSED)', 'Confirm Close Project (CLOSED)')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <ProjectDetailContent project={project} hideAdminEvaluationsPanel={canReviewFinal} />

      <PageBackBottom />
    </div>
  );
}
