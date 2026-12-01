import { Eye, MessageSquareText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { formatThaiDateTime } from '../utils/workflowEngine';

export function JudgeHistoryPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects, currentUser } = useQuality();
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);

  const reviewedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .flatMap((p) =>
        p.comments
          .filter((c) => c.authorRole === 'judge')
          .filter((c) => (!onlyMine || !currentUser ? true : c.authorId === currentUser.id))
          .map((c) => ({
            comment: c,
            project: p,
          })),
      )
      .filter(({ project, comment }) => {
        if (!q) return true;
        return (
          project.projectCode.toLowerCase().includes(q) ||
          project.title.toLowerCase().includes(q) ||
          comment.comment.toLowerCase().includes(q) ||
          comment.authorName.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.comment.createdAt).getTime() - new Date(a.comment.createdAt).getTime(),
      );
  }, [projects, searchQuery, onlyMine, currentUser]);

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="text-xs font-bold text-crimson-600">{t('กรรมการ (Judge)', 'Judge')}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `ประวัติการพิจารณาและข้อเสนอแนะ (${reviewedEntries.length} รายการ)`,
            `Review & Coaching History (${reviewedEntries.length} ${reviewedEntries.length === 1 ? 'entry' : 'entries'})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ทบทวนคำแนะนำ (Comment / Coaching) และผลการพิจารณาที่คณะกรรมการบันทึกไว้ในแต่ละขั้นตอน',
            'Review coaching comments and decisions recorded by Judges across each workflow step.',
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
              'ค้นหารหัสโครงการ ชื่อผลงาน หรือข้อความ Coaching...',
              'Search by project code, title, or coaching note...',
            )}
            className={`${INPUT_CLASS} pl-10 py-2`}
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy-900 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="rounded border-navy-300 accent-crimson-600"
          />
          <span>{t('แสดงเฉพาะรายการที่ฉันพิจารณา', 'Show only my reviews')}</span>
        </label>
      </div>

      {reviewedEntries.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
          {t('ไม่พบประวัติการพิจารณาในเงื่อนไขที่เลือก', 'No review history matches the selected filters.')}
        </div>
      ) : (
        <div className="space-y-4">
          {reviewedEntries.map(({ project, comment }) => (
            <article
              key={comment.id}
              className={`${CARD_CLASS} p-5 space-y-3`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-navy-800 tabular-nums">
                      {project.projectCode} · Step {comment.step}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                        comment.decision === 'approved'
                          ? 'border-navy-200 bg-navy-50 text-navy-900'
                          : 'border-crimson-200 bg-crimson-50 text-crimson-700'
                      }`}
                    >
                      {comment.decision === 'approved'
                        ? t('อนุมัติ / ผ่านพิจารณา', 'Approved / Passed')
                        : t('เสนอแนะให้ปรับปรุง', 'Revision Requested')}
                    </span>
                    <StatusBadge status={project.status} />
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-navy-950">{project.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      comment.step === 1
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

              <div className="rounded-xl border border-navy-200/70 bg-navy-50/55 p-4 text-sm text-slate-800">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-bold text-navy-950">
                    <MessageSquareText className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                    {comment.authorName}
                  </span>
                  <span className="tabular-nums">{formatThaiDateTime(comment.createdAt, lang)}</span>
                </div>
                <p className="leading-relaxed">{comment.comment}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <PageBackBottom />
    </div>
  );
}
