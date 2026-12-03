import { Award, CheckCircle2, ClipboardList, XCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { QualityProject } from '../../types/quality';
import {
  EVALUATION_DIMENSION_KEYS,
  PROGRAM_LEVEL_META,
  computeEvaluationSummary,
  formatThaiDateTime,
} from '../../utils/workflowEngine';

export function WorkingTeamEvaluationsPanel({ project }: { project: QualityProject }) {
  const { lang, t } = useLanguage();
  const evaluations = project.evaluations ?? [];
  const summary = project.evaluationSummary ?? computeEvaluationSummary(project);
  const step3JudgeComments = (project.comments ?? []).filter(
    (c) => c.step === 3 && c.authorRole === 'judge',
  );

  if (evaluations.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200/80 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
            <ClipboardList className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>
              {t(
                'ผลการประเมินรายกรรมการ (Working Team)',
                'Working Team Individual Evaluations',
              )}
            </span>
          </p>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
            {t('ยังไม่มีข้อมูลคะแนน 5 ด้าน', 'No 5-dimension scores recorded')}
          </span>
        </div>

        <p className="text-xs text-slate-600">
          {t(
            'โครงการนี้ผ่านการพิจารณาในรอบก่อนเปิดระบบบันทึกคะแนน 5 ด้าน จึงมีเฉพาะความเห็นรายกรรมการด้านล่าง (ระบบจะคำนวณเกณฑ์ 2 ใน 3 อัตโนมัติสำหรับโครงการที่มีการให้คะแนน 5 ด้านครบ)',
            'This project was reviewed before 5-dimension score persistence was enabled; only reviewer feedback is shown below.',
          )}
        </p>

        {step3JudgeComments.length > 0 && (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/50">
            {step3JudgeComments.map((c) => (
              <div key={c.id} className="px-3.5 py-2.5 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-navy-950">{c.authorName}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      {c.decision === 'approved'
                        ? t('ผ่าน', 'Approved')
                        : t('ส่งแก้ไข', 'Revision')}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatThaiDateTime(c.createdAt, lang)}
                    </span>
                  </div>
                </div>
                <p className="text-slate-700 break-words">{c.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-navy-200/80 bg-white p-4 space-y-4">
      {/* Header + 2/3 Rule Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-navy-800" aria-hidden="true" />
          <h3 className="text-xs font-bold text-navy-950">
            {t(
              `ผลการประเมินของ Working Team (${evaluations.length} ท่าน · มุมมอง Admin)`,
              `Working Team Evaluations (${evaluations.length} · Admin View)`,
            )}
          </h3>
        </div>
        {summary && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-navy-900 px-2.5 py-1 font-mono text-xs font-bold text-white tabular-nums">
              {t(
                `คะแนนเฉลี่ยรวม ${summary.averageTotalScore} / 100`,
                `Avg Total ${summary.averageTotalScore} / 100`,
              )}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                summary.contestEligible
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
              }`}
            >
              {summary.contestEligible ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
              )}
              <span>
                {summary.contestEligible
                  ? t(
                      `ผ่านเกณฑ์ 2 ใน 3 (${summary.passingCount}/${summary.totalEvaluators} คน) · ส่งประกวดได้`,
                      `Pass 2/3 (${summary.passingCount}/${summary.totalEvaluators}) · Contest Eligible`,
                    )
                  : t('ไม่ผ่านเกณฑ์', 'Not Passed')}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Averaged 5 Dimensions */}
      {summary && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {EVALUATION_DIMENSION_KEYS.map((key) => (
            <div
              key={key}
              className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2"
            >
              <p className="text-[11px] font-semibold text-slate-600">{key}</p>
              <p className="font-mono text-sm font-bold text-navy-950 tabular-nums">
                {summary.averageScores[key]} <span className="text-[11px] font-normal text-slate-400">/ 20</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Individual Judges Breakdown */}
      <div className="space-y-3">
        {evaluations.map((ev, idx) => {
          const levelMeta = PROGRAM_LEVEL_META[ev.programLevel];
          const passesRule = ev.programLevel !== 'SIMPLE_INNOVATIVE';
          return (
            <div
              key={ev.id}
              className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                  <span className="text-xs font-bold text-navy-950">{ev.judgeName}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                    {ev.fileVersion}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      passesRule
                        ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                        : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                    }`}
                  >
                    {t(levelMeta.shortLabel, levelMeta.enLabel)}
                    {passesRule
                      ? t(' (ผ่านเกณฑ์)', ' (Passes)')
                      : t(' (Simple · ไม่ผ่านเกณฑ์)', ' (Simple · Non-passing)')}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                    {ev.totalScore} / 100
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {formatThaiDateTime(ev.submittedAt, lang)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {EVALUATION_DIMENSION_KEYS.map((key) => {
                  const entry = ev.scores[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-700">{key}</span>
                      <span className="font-mono font-bold text-navy-950 tabular-nums">
                        {entry?.score ?? 0}/20
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
