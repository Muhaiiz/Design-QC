import {
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { ProjectDetailContent } from '../components/ui/ProjectDetailContent';
import { WorkingTeamEvaluationsPanel } from '../components/ui/WorkingTeamEvaluationsPanel';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  canAdminCloseProject,
} from '../utils/workflowEngine';

export function AdminProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    projects,
    adminCloseProject,
  } = useQuality();
  const { t } = useLanguage();

  const project = projects.find((p) => p.id === id);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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

  const canClose = canAdminCloseProject(project);

  const handleClose = () => {
    setNotice(null);
    const res = adminCloseProject(
      project.id,
      comment ||
        t(
          'Admin ตรวจสอบความครบถ้วนเรียบร้อยแล้ว ปิดโครงการสมบูรณ์และจัดเก็บเข้าคลังผลงาน',
          'Admin verified completeness; project closed and archived to Repository.',
        ),
    );
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('ปิดโครงการไม่สำเร็จ', 'Failed to close project') });
      return;
    }
    setComment('');
    const summary = res.data?.evaluationSummary;
    setNotice({
      type: 'ok',
      text: t(
        `ปิดโครงการ ${project.projectCode} (Closed) และจัดเก็บเข้าคลังผลงานเรียบร้อยแล้ว${
          summary
            ? ` (เกณฑ์ 2 ใน 3: ${summary.passingCount}/${summary.totalEvaluators} คน · ${
                summary.contestEligible ? 'ผ่านเกณฑ์ส่งเข้าประกวด' : 'ไม่ผ่านเกณฑ์ 2 ใน 3'
              } · คะแนนเฉลี่ย ${summary.averageTotalScore}/100)`
            : ''
        }`,
        'Project Closed, archived to Repository, and 2/3 evaluation summary computed.',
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
          <span>{notice.text}</span>
        </div>
      )}

      {canClose && (
        <div className="space-y-4 rounded-2xl border border-navy-200 bg-navy-50/75 p-6">
          <div>
            <p className="font-mono text-xs font-bold text-crimson-600">
              {t('Admin Action Panel · ตรวจสอบความครบถ้วนและปิดโครงการ', 'Admin Action Panel')}
            </p>
            <h2 className="mt-1 text-base font-bold text-navy-950">
              {t('ตรวจสอบความครบถ้วนและปิดโครงการ (Step 4: Closed)', 'Verify Completeness & Close Project (Step 4)')}
            </h2>
          </div>

          <WorkingTeamEvaluationsPanel project={project} />

          <div>
            <label htmlFor="adminDetailCmt" className="block text-xs font-semibold text-slate-700">
              {t('หมายเหตุ / ความเห็นจาก Admin', 'Admin Notes / Feedback')}
            </label>
            <textarea
              id="adminDetailCmt"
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
            <button type="button" onClick={handleClose} className={BTN.emerald}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {t(
                  'ตรวจสอบครบถ้วน · ปิดโครงการ (Closed)',
                  'Verify & Close Project (Closed)',
                )}
              </span>
            </button>
          </div>
        </div>
      )}

      <ProjectDetailContent project={project} hideAdminEvaluationsPanel={canClose} />

      <PageBackBottom />
    </div>
  );
}
