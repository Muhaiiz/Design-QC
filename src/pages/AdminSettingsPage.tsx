import {
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Plus,
  Users,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { HOSPITAL_DEPARTMENTS, PROJECT_CATEGORIES } from '../utils/workflowEngine';
import { AdminUsersPage } from './AdminUsersPage';

type SettingsTab = 'users' | 'departments' | 'categories' | 'criteria' | 'notifications';

export function AdminSettingsPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>('users');

  // Departments state (local preview/customization)
  const [departments, setDepartments] = useState<string[]>(HOSPITAL_DEPARTMENTS);
  const [newDept, setNewDept] = useState('');

  // Categories state
  const [categories, setCategories] = useState<string[]>(PROJECT_CATEGORIES);
  const [newCategory, setNewCategory] = useState('');

  // Evaluation criteria state (5 Official Dimensions)
  const [criteria, setCriteria] = useState<
    Array<{ key: string; name: string; description: string; maxScore: number }>
  >([
    {
      key: 'Value',
      name: 'Value (คุณค่าต่อผู้ป่วยและองค์กร)',
      description: 'ความคุ้มค่าและผลกระทบเชิงบวกต่อคุณภาพบริการและความปลอดภัยผู้ป่วย',
      maxScore: 20,
    },
    {
      key: 'Acceptable',
      name: 'Acceptable (การยอมรับจากผู้เกี่ยวข้อง)',
      description: 'ความสอดคล้องกับมาตรฐานวิชาชีพและการยอมรับจากทีมสหสาขาวิชาชีพ',
      maxScore: 20,
    },
    {
      key: 'Suitable',
      name: 'Suitable (ความเหมาะสมกับบริบท)',
      description: 'ความเหมาะสมของแนวทางแก้ไขปัญหาต่อบริบทของหน่วยงานและโรงพยาบาล',
      maxScore: 20,
    },
    {
      key: 'Feasible',
      name: 'Feasible (ความเป็นไปได้ในการปฏิบัติ)',
      description: 'ความสามารถในการนำไปใช้จริงด้วยทรัพยากรและระยะเวลาที่มีอยู่',
      maxScore: 20,
    },
    {
      key: 'Enduring',
      name: 'Enduring (ความยั่งยืนและการขยายผล)',
      description: 'ความต่อเนื่องหลังสิ้นสุดโครงการและศักยภาพในการขยายผลสู่หน่วยงานอื่น',
      maxScore: 20,
    },
  ]);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // Notification preferences
  const [notifyPlanSubmit, setNotifyPlanSubmit] = useState(true);
  const [notifyAssignTeam, setNotifyAssignTeam] = useState(true);
  const [notifyStudyReview, setNotifyStudyReview] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const tabs: Array<{ id: SettingsTab; label: string; icon: ReactNode }> = [
    { id: 'users', label: t('ผู้ใช้งาน', 'Users'), icon: <Users className="h-4 w-4" /> },
    { id: 'departments', label: t('แผนก', 'Departments'), icon: <Building2 className="h-4 w-4" /> },
    { id: 'categories', label: t('ประเภทโครงการ', 'Categories'), icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'criteria', label: t('เกณฑ์ประเมิน', 'Criteria'), icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'notifications', label: t('การแจ้งเตือน', 'Notifications'), icon: <Bell className="h-4 w-4" /> },
  ];

  const triggerSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          {t('ผู้ดูแลระบบ (Admin) · ตั้งค่าระบบ', 'Admin · System Settings')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('ตั้งค่าระบบ', 'System Settings')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'จัดการผู้ใช้งาน แผนก ประเภทโครงการ เกณฑ์ประเมิน และการแจ้งเตือนของระบบ',
            'Manage users, departments, project categories, evaluation criteria, and notifications.',
          )}
        </p>
      </div>

      {/* Settings Tabs */}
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
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{t('บันทึกการตั้งค่าเรียบร้อยแล้ว', 'Settings saved.')}</span>
        </div>
      )}

      {activeTab === 'users' && <AdminUsersPage embedded />}

      {activeTab === 'departments' && (
        <div className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-base font-bold text-navy-950">
            {t(`รายชื่อแผนก / หน่วยงาน (${departments.length})`, `Departments (${departments.length})`)}
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder={t('ระบุชื่อแผนกใหม่...', 'Enter new department...')}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() => {
                if (!newDept.trim()) return;
                setDepartments((prev) => [...prev, newDept.trim()]);
                setNewDept('');
                triggerSaved();
              }}
              className={BTN.primary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('เพิ่มแผนก', 'Add')}</span>
            </button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {departments.map((dept, idx) => (
              <li key={`${dept}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-navy-950">{dept}</span>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: t('ยืนยันการลบแผนก', 'Confirm Remove Department'),
                      description: t(
                        `ต้องการลบ "${dept}" ออกจากรายการแผนกใช่หรือไม่?`,
                        `Remove "${dept}" from departments?`,
                      ),
                      onConfirm: () => {
                        setDepartments((prev) => prev.filter((_, i) => i !== idx));
                        setConfirmAction(null);
                        triggerSaved();
                      },
                    })
                  }
                  className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                >
                  {t('ลบ', 'Remove')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className={`${CARD_CLASS} p-6 space-y-4`}>
          <h2 className="text-base font-bold text-navy-950">
            {t(`ประเภทโครงการ (${categories.length})`, `Project Categories (${categories.length})`)}
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder={t('ระบุประเภทโครงการใหม่...', 'Enter new category...')}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() => {
                if (!newCategory.trim()) return;
                setCategories((prev) => [...prev, newCategory.trim()]);
                setNewCategory('');
                triggerSaved();
              }}
              className={BTN.primary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('เพิ่มประเภท', 'Add')}</span>
            </button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {categories.map((cat, idx) => (
              <li key={`${cat}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-medium text-navy-950">{cat}</span>
                <button
                  type="button"
                  onClick={() => setCategories((prev) => prev.filter((_, i) => i !== idx))}
                  className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                >
                  {t('ลบ', 'Remove')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'criteria' && (
        <div className={`${CARD_CLASS} p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {t('เกณฑ์ประเมินผลงานคุณภาพ 5 ด้าน (Working Team)', '5-Dimension Evaluation Criteria')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t(
                  'กำหนดคำอธิบาย คะแนนสูงสุด และลำดับการแสดงผลสำหรับขั้นตอน STUDY - ประเมินคะแนน',
                  'Configure descriptions, max scores, and display order for STUDY scoring.',
                )}
              </p>
            </div>
            <span className="rounded-full bg-navy-50 px-3 py-1 font-mono text-xs font-semibold text-navy-800">
              {t('คะแนนรวมสูงสุด', 'Total Max')}: {criteria.reduce((sum, c) => sum + c.maxScore, 0)}
            </span>
          </div>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {criteria.map((item, idx) => (
              <div
                key={item.key}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy-950">
                    {idx + 1}. {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">
                    {t('คะแนนสูงสุด', 'Max')}:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={item.maxScore}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 0);
                      setCriteria((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, maxScore: val } : c)),
                      );
                      triggerSaved();
                    }}
                    className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs font-semibold text-navy-950"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className={`${CARD_CLASS} divide-y divide-slate-100 p-6`}>
          {[
            {
              checked: notifyPlanSubmit,
              onChange: setNotifyPlanSubmit,
              title: t('แจ้งเตือนเมื่อมีการส่งแผนงานใหม่ (PLAN)', 'Notify on new PLAN submission'),
              desc: t('แจ้งเตือน Admin ทันทีเมื่อผู้ส่งผลงานส่งเอกสารใหม่เข้าระบบ', 'Notify Admin when a submitter sends a new plan.'),
            },
            {
              checked: notifyAssignTeam,
              onChange: setNotifyAssignTeam,
              title: t('แจ้งเตือนเมื่อมอบหมาย Working Team', 'Notify on Working Team assignment'),
              desc: t('ส่งการแจ้งเตือนถึงผู้ตรวจผลงานที่ได้รับมอบหมาย', 'Notify the assigned Working Team member.'),
            },
            {
              checked: notifyStudyReview,
              onChange: setNotifyStudyReview,
              title: t('แจ้งเตือนเมื่อเสร็จสิ้นการตรวจ STUDY / เอกสารสุดท้าย', 'Notify on STUDY / Final review'),
              desc: t('แจ้งเตือนผู้ส่งผลงานเมื่อมีข้อเสนอแนะหรืออนุมัติปิดโครงการ', 'Notify submitter when coaching feedback or closure occurs.'),
            },
          ].map((opt, idx) => (
            <label
              key={idx}
              className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-semibold text-navy-950">{opt.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{opt.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={opt.checked}
                onChange={(e) => {
                  opt.onChange(e.target.checked);
                  triggerSaved();
                }}
                className="h-4 w-4 rounded accent-navy-900"
              />
            </label>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={t('ยืนยัน', 'Confirm')}
        cancelLabel={t('ยกเลิก', 'Cancel')}
        tone="danger"
        onConfirm={() => confirmAction?.onConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
