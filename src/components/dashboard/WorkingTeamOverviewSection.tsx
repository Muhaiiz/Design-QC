import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  FolderKanban,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import type { QualityProject, UserAccount } from '../../types/quality';
import {
  canJudgeReviewAbstract,
  canJudgeReviewFinalChange,
  canJudgeReviewFull,
  getStep1PlanApprovalProgress,
  getStep3StudyApprovalProgress,
  isProjectAssignedToJudge,
} from '../../utils/workflowEngine';
import { StatusBadge } from '../ui/StatusBadge';
import { CARD_CLASS } from '../ui/uiTokens';

interface WorkingTeamOverviewSectionProps {
  projects: QualityProject[];
  accounts: UserAccount[];
}

interface MemberWorkload {
  member: UserAccount;
  assignedCount: number;
  pendingCount: number;
  completedCount: number;
}

function isProjectPendingForJudge(project: QualityProject, judgeId: string): boolean {
  if (canJudgeReviewAbstract(project)) {
    const progress = getStep1PlanApprovalProgress(project);
    return !progress.reviewedJudgeIds.includes(judgeId);
  }
  if (canJudgeReviewFull(project)) {
    const progress = getStep3StudyApprovalProgress(project);
    return !progress.reviewedJudgeIds.includes(judgeId);
  }
  if (canJudgeReviewFinalChange(project)) {
    return true;
  }
  return false;
}

function getProjectTeamNames(project: QualityProject): string[] {
  if (project.assignedWorkingTeamNames && project.assignedWorkingTeamNames.length > 0) {
    return project.assignedWorkingTeamNames;
  }
  if (project.assignedJudgeName) {
    return [project.assignedJudgeName];
  }
  return [];
}

const PAGE_SIZE = 5;

export function WorkingTeamOverviewSection({
  projects,
  accounts,
}: WorkingTeamOverviewSectionProps) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<'members' | 'projects'>('members');
  const [page, setPage] = useState(1);

  const workingTeamMembers = useMemo(
    () => accounts.filter((a) => a.role === 'judge' && a.active),
    [accounts],
  );

  const memberWorkloads = useMemo<MemberWorkload[]>(() => {
    return workingTeamMembers
      .map((member) => {
        const assignedProjects = projects.filter((p) =>
          isProjectAssignedToJudge(p, member.id),
        );
        let pendingCount = 0;
        let completedCount = 0;

        for (const p of assignedProjects) {
          if (isProjectPendingForJudge(p, member.id)) {
            pendingCount += 1;
          } else {
            completedCount += 1;
          }
        }

        return {
          member,
          assignedCount: assignedProjects.length,
          pendingCount,
          completedCount,
        };
      })
      .sort((a, b) => b.assignedCount - a.assignedCount || b.pendingCount - a.pendingCount);
  }, [workingTeamMembers, projects]);

  const assignedProjects = useMemo(
    () =>
      projects
        .filter((p) => getProjectTeamNames(p).length > 0)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [projects],
  );

  const totals = useMemo(() => {
    let totalPending = 0;
    let totalCompleted = 0;
    for (const w of memberWorkloads) {
      totalPending += w.pendingCount;
      totalCompleted += w.completedCount;
    }
    return {
      assignedProjects: assignedProjects.length,
      totalPending,
      totalCompleted,
    };
  }, [memberWorkloads, assignedProjects.length]);

  const activeTotal =
    viewMode === 'members' ? memberWorkloads.length : assignedProjects.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageMembers = memberWorkloads.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pageProjects = assignedProjects.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className={`${CARD_CLASS} overflow-hidden`} aria-label="Working Team Overview">
      {/* Header */}
      <div className="border-b border-slate-200/80 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
              <Users className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {t('ภาพรวมทีมตรวจสอบ (Working Team Overview)', 'Working Team Overview')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  'ติดตามภาระงานของสมาชิก Working Team จำนวนงานที่รอตรวจ งานที่ตรวจเสร็จแล้ว และผู้รับผิดชอบในแต่ละโครงการ',
                  'Track assigned projects, pending reviews, completed reviews, and team members per project.',
                )}
              </p>
            </div>
          </div>

          {/* Toggle View */}
          <div className="inline-flex self-start rounded-xl bg-slate-100 p-1 sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setViewMode('members');
                setPage(1);
              }}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'members'
                  ? 'bg-white text-navy-950 shadow-2xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {t(`รายสมาชิก (${memberWorkloads.length})`, `By Member (${memberWorkloads.length})`)}
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('projects');
                setPage(1);
              }}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'projects'
                  ? 'bg-white text-navy-950 shadow-2xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {t(`รายโครงการ (${assignedProjects.length})`, `By Project (${assignedProjects.length})`)}
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {t('โครงการที่ได้รับมอบหมาย', 'Assigned Projects')}
              </p>
              <p className="mt-0.5 text-xl font-bold text-navy-950">{totals.assignedProjects}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <FolderKanban className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/50 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-amber-800">
                {t('งานที่ยังตรวจไม่เสร็จ', 'Pending Reviews')}
              </p>
              <p className="mt-0.5 text-xl font-bold text-amber-700">{totals.totalPending}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100/80 text-amber-700">
              <Clock3 className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-emerald-800">
                {t('งานที่ตรวจเสร็จแล้ว', 'Completed Reviews')}
              </p>
              <p className="mt-0.5 text-xl font-bold text-emerald-700">{totals.totalCompleted}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
              <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Table Body */}
      <div className="overflow-x-auto">
        {viewMode === 'members' ? (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">{t('สมาชิก Working Team', 'Member')}</th>
                <th className="px-4 py-3">{t('หน่วยงาน / ความเชี่ยวชาญ', 'Department / Specialty')}</th>
                <th className="px-4 py-3 text-center">{t('ได้รับมอบหมาย', 'Assigned')}</th>
                <th className="px-4 py-3 text-center">{t('ยังตรวจไม่เสร็จ', 'Pending')}</th>
                <th className="px-4 py-3 text-center">{t('ตรวจเสร็จแล้ว', 'Completed')}</th>
                <th className="px-5 py-3">{t('ความคืบหน้า', 'Progress')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {memberWorkloads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                    {t('ยังไม่มีสมาชิก Working Team ในระบบ', 'No Working Team members found.')}
                  </td>
                </tr>
              ) : (
                pageMembers.map(({ member, assignedCount, pendingCount, completedCount }) => {
                  const pct =
                    assignedCount > 0 ? Math.round((completedCount / assignedCount) * 100) : 0;

                  return (
                    <tr key={member.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-navy-950">
                        {member.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-medium text-slate-700">{member.department}</div>
                        {member.specialty && (
                          <div className="text-[11px] text-slate-400">{member.specialty}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono font-bold text-navy-900">
                        {assignedCount}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex min-w-[28px] justify-center rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                            pendingCount > 0
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex min-w-[28px] justify-center rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                            completedCount > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {completedCount}
                        </span>
                      </td>
                      <td className="min-w-[140px] px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono text-xs font-semibold text-slate-600">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">{t('โครงการ', 'Project')}</th>
                <th className="px-4 py-3">{t('สถานะ', 'Status')}</th>
                <th className="px-5 py-3">{t('รายชื่อ Working Team ที่รับผิดชอบ', 'Assigned Working Team')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {assignedProjects.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-sm text-slate-400">
                    {t('ยังไม่มีโครงการที่มอบหมาย Working Team', 'No projects assigned to Working Team.')}
                  </td>
                </tr>
              ) : (
                pageProjects.map((project) => {
                  const teamNames = getProjectTeamNames(project);
                  return (
                    <tr key={project.id} className="align-top transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${project.id}`)}
                          className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-bold text-navy-800 hover:text-crimson-600 hover:underline"
                        >
                          <span>{project.projectCode}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                          {project.title}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={project.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <ul className="space-y-1">
                          {teamNames.map((name, idx) => (
                            <li key={name} className="flex items-center gap-2 text-xs text-navy-900">
                              <span className="w-4 font-mono text-[11px] font-semibold text-slate-400">
                                {idx + 1}.
                              </span>
                              <span className="font-medium">{name}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {activeTotal > 0 && (
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/50 px-5 py-3">
          <span className="text-xs text-slate-500">
            {t(
              `แสดง ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, activeTotal)} จาก ${activeTotal} รายการ`,
              `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, activeTotal)} of ${activeTotal}`,
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t('หน้าก่อนหน้า', 'Previous page')}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-navy-900">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t('หน้าถัดไป', 'Next page')}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
