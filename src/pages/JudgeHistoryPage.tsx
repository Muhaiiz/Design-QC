import { Eye, MessageSquareText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { formatThaiDateTime, isProjectAssignedToJudge } from '../utils/workflowEngine';

export function JudgeHistoryPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);

  const groupedProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .filter((project) => !currentUser || isProjectAssignedToJudge(project, currentUser.id))
      .map((project) => {
        const projectMatches =
          !q ||
          project.projectCode.toLowerCase().includes(q) ||
          project.title.toLowerCase().includes(q) ||
          project.department.toLowerCase().includes(q);

        const matchingComments = project.comments
          .filter((c) => c.authorRole === 'judge')
          .filter((c) => (!onlyMine || !currentUser ? true : c.authorId === currentUser.id))
          .filter((c) => {
            if (projectMatches) return true;
            return (
              c.comment.toLowerCase().includes(q) ||
              c.authorName.toLowerCase().includes(q)
            );
          })
          .sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );

        return {
          project,
          comments: matchingComments,
          latestAt: matchingComments[0]?.createdAt ?? '',
        };
      })
      .filter((group) => group.comments.length > 0)
      .sort((a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime());
  }, [projects, searchQuery, onlyMine, currentUser]);

  const totalComments = groupedProjects.reduce((sum, g) => sum + g.comments.length, 0);

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="text-xs font-bold text-crimson-600">Working Team</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `ประวัติการตรวจ (${groupedProjects.length} โครงการ · ${totalComments} รายการ)`,
            `Inspection History (${groupedProjects.length} projects · ${totalComments} entries)`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ดูประวัติการตรวจ คำแนะนำ (Comment / Coaching) และผลประเมินที่ Working Team บันทึกไว้แยกตามโครงการ',
            'View inspection history, coaching comments, and evaluation results grouped by project.',
          )}
        </p>
      </div>

      {/* Filters */}
      <div className={`flex flex-col gap-3 ${CARD_CLASS} p-4 sm:flex-row sm:items-center sm:justify-between`}>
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
              'ค้นหารหัสโครงการ ชื่อผลงาน ชื่อกรรมการ หรือข้อความ Coaching...',
              'Search by project code, title, reviewer, or coaching note...',
            )}
            className={`${INPUT_CLASS} h-[42px] pl-10`}
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900 shrink-0">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="rounded border-navy-300 accent-crimson-600"
          />
          <span>{t('แสดงเฉพาะรายการที่ฉันพิจารณา', 'Show only my reviews')}</span>
        </label>
      </div>

      {groupedProjects.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
          {t('ไม่พบประวัติการพิจารณาในเงื่อนไขที่เลือก', 'No review history matches the selected filters.')}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedProjects.map(({ project, comments }) => {
            const latestStep = comments[0]?.step ?? project.currentStep;
            return (
              <article key={project.id} className={`${CARD_CLASS} p-5 space-y-3.5`}>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700 ring-1 ring-crimson-200/70">
                        {project.projectCode}
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {project.category} · {project.department}
                      </span>
                      <StatusBadge status={project.status} />
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-navy-950">{project.title}</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        latestStep === 1
                          ? `/judge/abstracts/${project.id}`
                          : `/judge/full-reviews/${project.id}`,
                      )
                    }
                    className={BTN.secondarySm}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ดูรายละเอียดโครงการ', 'View Project Details')}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {comments.map((comment) => {
                    const stepLabel =
                      comment.step === 1
                        ? 'Step 1 · PLAN'
                        : comment.step === 3
                          ? 'Step 3 · STUDY'
                          : comment.step === 4
                            ? 'Step 4 · CLOSED'
                            : `Step ${comment.step}`;

                    return (
                      <div
                        key={comment.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm text-slate-800"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-bold text-navy-950">
                              <MessageSquareText
                                className="h-3.5 w-3.5 text-crimson-600"
                                aria-hidden="true"
                              />
                              {comment.authorName}
                            </span>
                            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-navy-800 ring-1 ring-slate-200">
                              {stepLabel}
                              {comment.fileVersion ? ` · ${comment.fileVersion}` : ''}
                            </span>
                            {comment.decision && (
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  comment.decision === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                    : 'bg-crimson-50 text-crimson-700 ring-1 ring-crimson-200'
                                }`}
                              >
                                {comment.decision === 'approved'
                                  ? t('อนุมัติ / ผ่านพิจารณา', 'Approved / Passed')
                                  : t('เสนอแนะให้ปรับปรุง', 'Revision Requested')}
                              </span>
                            )}
                          </div>
                          <span className="text-slate-500 tabular-nums">
                            {formatThaiDateTime(comment.createdAt, lang)}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-slate-700">{comment.comment}</p>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
