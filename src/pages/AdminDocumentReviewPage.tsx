import { useState } from 'react';
import { PageBackTop } from '../components/ui/PageBackNav';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { canAdminReviewAbstract, canAdminReviewFinal } from '../utils/workflowEngine';
import { AdminAbstractReviewPage } from './AdminAbstractReviewPage';
import { AdminFullReviewPage } from './AdminFullReviewPage';

type DocTab = 'plan' | 'final';

export function AdminDocumentReviewPage() {
  const { t } = useLanguage();
  const { projects } = useQuality();

  const planCount = projects.filter(canAdminReviewAbstract).length;
  const finalCount = projects.filter(canAdminReviewFinal).length;
  const [activeTab, setActiveTab] = useState<DocTab>(() =>
    planCount === 0 && finalCount > 0 ? 'final' : 'plan',
  );
  const totalCount = planCount + finalCount;

  const tabs: Array<{ id: DocTab; label: string; count: number }> = [
    {
      id: 'plan',
      label: t('ตรวจแผนงาน (Step 1: PLAN)', 'Plan Screening (Step 1: PLAN)'),
      count: planCount,
    },
    {
      id: 'final',
      label: t('ตรวจสอบและปิดโครงการ (Step 4: CLOSED)', 'Verify & Close Project (Step 4: CLOSED)'),
      count: finalCount,
    },
  ];

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          {t('ผู้ดูแลระบบ (Admin) · ตรวจสอบเอกสาร', 'Admin · Document Review')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t(
            `ตรวจสอบเอกสาร (${totalCount} โครงการ)`,
            `Document Review (${totalCount} ${totalCount === 1 ? 'project' : 'projects'})`,
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'ตรวจสอบความถูกต้องและความครบถ้วนของเอกสารในขั้น PLAN และปิดโครงการในขั้น CLOSED',
            'Verify document accuracy for PLAN screening and close completed projects in CLOSED.',
          )}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                isSelected
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-xs tabular-nums ${
                  isSelected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === 'plan' ? (
        <AdminAbstractReviewPage embedded />
      ) : (
        <AdminFullReviewPage embedded />
      )}
    </div>
  );
}
