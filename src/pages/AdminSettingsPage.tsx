import {
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FolderKanban,
  Image as ImageIcon,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type {
  EvaluationCriterionSection,
  EvaluationFormConfig,
  EvaluationRatingOption,
  EvaluationScoreType,
  EvaluationSubCriterion,
  HeroBannerSlide,
} from '../types/quality';
import {
  createDefaultRatingOptions,
  getEvaluationConfigMaxTotal,
  getItemMaxScore,
  getSectionEffectiveMaxScore,
  HOSPITAL_DEPARTMENTS,
  PROJECT_CATEGORIES,
} from '../utils/workflowEngine';
import { AdminUsersPage } from './AdminUsersPage';

type SettingsTab = 'users' | 'departments' | 'categories' | 'criteria' | 'banners' | 'notifications';

export function AdminSettingsPage() {
  const { t } = useLanguage();
  const {
    evaluationConfig,
    updateEvaluationConfig,
    resetEvaluationConfig,
    heroBanners,
    updateHeroBanners,
    resetHeroBanners,
  } = useQuality();
  const [activeTab, setActiveTab] = useState<SettingsTab>('users');

  // Departments state (local preview/customization)
  const [departments, setDepartments] = useState<string[]>(HOSPITAL_DEPARTMENTS);
  const [newDept, setNewDept] = useState('');

  // Categories state
  const [categories, setCategories] = useState<string[]>(PROJECT_CATEGORIES);
  const [newCategory, setNewCategory] = useState('');

  // Dynamic evaluation criteria draft state
  const [draftConfig, setDraftConfig] = useState<EvaluationFormConfig>(() =>
    structuredClone(evaluationConfig),
  );
  const [criteriaDirty, setCriteriaDirty] = useState(false);
  const [criteriaError, setCriteriaError] = useState<string | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  // Hero Banners draft state
  const [draftBanners, setDraftBanners] = useState<HeroBannerSlide[]>(() =>
    structuredClone(heroBanners),
  );
  const [bannersDirty, setBannersDirty] = useState(false);
  const [bannerUrlInput, setBannerUrlInput] = useState('');
  const [bannerTitleInput, setBannerTitleInput] = useState('');
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    if (!bannersDirty) {
      setDraftBanners(structuredClone(heroBanners));
    }
  }, [heroBanners, bannersDirty]);

  const handleUploadBannerFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBannerError(t('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP)', 'Please select an image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const newSlide: HeroBannerSlide = {
        id: `banner-${Date.now()}`,
        imageUrl: dataUrl,
        title: bannerTitleInput.trim() || file.name.replace(/\.[^.]+$/, ''),
        alt: bannerTitleInput.trim() || file.name,
      };
      setDraftBanners((prev) => [...prev, newSlide]);
      setBannersDirty(true);
      setBannerTitleInput('');
      setBannerError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAddBannerUrl = () => {
    const url = bannerUrlInput.trim();
    if (!url) return;
    const newSlide: HeroBannerSlide = {
      id: `banner-${Date.now()}`,
      imageUrl: url,
      title: bannerTitleInput.trim() || t('รูปภาพประกาศ', 'Banner Image'),
      alt: bannerTitleInput.trim() || t('รูปภาพประกาศหน้าแรก', 'Landing banner image'),
    };
    setDraftBanners((prev) => [...prev, newSlide]);
    setBannersDirty(true);
    setBannerUrlInput('');
    setBannerTitleInput('');
    setBannerError(null);
  };

  const handleSaveBanners = () => {
    const res = updateHeroBanners(draftBanners);
    if (!res.ok) {
      setBannerError(res.error ?? t('ไม่สามารถบันทึกรูปภาพได้', 'Unable to save banners'));
      return;
    }
    setBannersDirty(false);
    setBannerError(null);
    triggerSaved();
  };

  useEffect(() => {
    if (!criteriaDirty) {
      setDraftConfig(structuredClone(evaluationConfig));
    }
  }, [evaluationConfig, criteriaDirty]);

  const mutateDraft = (updater: (prev: EvaluationFormConfig) => EvaluationFormConfig) => {
    setDraftConfig((prev) => updater(prev));
    setCriteriaDirty(true);
    setCriteriaError(null);
  };

  const handleSaveCriteria = () => {
    const res = updateEvaluationConfig(draftConfig);
    if (!res.ok) {
      setCriteriaError(res.error ?? t('ไม่สามารถบันทึกเกณฑ์ประเมินได้', 'Unable to save criteria'));
      return;
    }
    setCriteriaDirty(false);
    setCriteriaError(null);
    triggerSaved();
  };

  const handleAddSection = () => {
    const idx = draftConfig.sections.length + 1;
    const newSec: EvaluationCriterionSection = {
      id: `sec-${Date.now()}-${idx}`,
      title: `หัวข้อใหญ่ที่ ${idx}`,
      description: '',
      scoreType: 'numeric',
      maxScore: 20,
      ratingOptions: createDefaultRatingOptions(20),
      subItems: [],
    };
    mutateDraft((prev) => ({
      ...prev,
      sections: [...prev.sections, newSec],
    }));
  };

  const handleAddSubItem = (secId: string) => {
    mutateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        const nextIdx = sec.subItems.length + 1;
        const newSub: EvaluationSubCriterion = {
          id: `sub-${Date.now()}-${nextIdx}`,
          title: `ข้อย่อย ${nextIdx}`,
          description: '',
          scoreType: sec.scoreType,
          maxScore: 20,
          ratingOptions: sec.ratingOptions ?? createDefaultRatingOptions(20),
        };
        return { ...sec, subItems: [...sec.subItems, newSub] };
      }),
    }));
    setCollapsedSections((prev) => ({ ...prev, [secId]: false }));
  };

  const renderRatingEditor = (
    options: EvaluationRatingOption[] | undefined,
    onChange: (nextOptions: EvaluationRatingOption[]) => void,
  ) => {
    const opts = options && options.length > 0 ? options : createDefaultRatingOptions(20);
    return (
      <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-600">
            {t('ตัวเลือกระดับคุณภาพและคะแนนเทียบเท่า', 'Quality rating tiers & point equivalents')}
          </span>
          <button
            type="button"
            onClick={() =>
              onChange([
                ...opts,
                { id: `opt-${Date.now()}`, label: 'ระดับใหม่', score: 0 },
              ])
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-navy-800 hover:bg-slate-100"
          >
            <Plus className="h-3 w-3" />
            {t('เพิ่มระดับ', 'Add tier')}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {opts.map((opt, optIdx) => (
            <div
              key={opt.id}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5"
            >
              <input
                type="text"
                value={opt.label}
                onChange={(e) =>
                  onChange(
                    opts.map((o, i) => (i === optIdx ? { ...o, label: e.target.value } : o)),
                  )
                }
                placeholder={t('ชื่อระดับ (เช่น ดีมาก)', 'Tier label')}
                className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-xs text-navy-950"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={opt.score}
                onChange={(e) =>
                  onChange(
                    opts.map((o, i) =>
                      i === optIdx ? { ...o, score: Math.max(0, Number(e.target.value) || 0) } : o,
                    ),
                  )
                }
                className="w-14 rounded border border-slate-200 px-1.5 py-1 text-center font-mono text-xs font-semibold text-navy-950"
              />
              <span className="text-[11px] text-slate-500">{t('คะแนน', 'pts')}</span>
              {opts.length > 2 && (
                <button
                  type="button"
                  onClick={() => onChange(opts.filter((_, i) => i !== optIdx))}
                  className="cursor-pointer rounded p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                  title={t('ลบระดับ', 'Remove tier')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };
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
    { id: 'banners', label: t('รูปภาพหน้าแรก', 'Landing Images'), icon: <ImageIcon className="h-4 w-4" /> },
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
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${isSelected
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
        <div className="space-y-4">
          {/* 1. Clean Top Action Row outside cards: Add Section + Reset + Save */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-navy-50 px-3 py-1 font-mono text-xs font-semibold text-navy-800">
              {t('คะแนนรวมสูงสุด', 'Total Max')}: {getEvaluationConfigMaxTotal(draftConfig)}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 shadow-2xs hover:bg-navy-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('เพิ่มหัวข้อ', 'Add Section')}
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    title: t('รีเซ็ตเกณฑ์ประเมินเป็นค่าเริ่มต้น?', 'Reset evaluation criteria to default?'),
                    description: t(
                      'เกณฑ์ประเมินทั้งหมดจะกลับไปเป็น 5 ด้านมาตรฐาน (20 คะแนนต่อด้าน) และเกณฑ์ Simple มาตรฐาน',
                      'All custom sections and sub-items will revert to the standard 5 dimensions and Simple rule.',
                    ),
                    onConfirm: () => {
                      const res = resetEvaluationConfig();
                      if (res.ok && res.data) {
                        setDraftConfig(structuredClone(res.data));
                        setCriteriaDirty(false);
                        setCriteriaError(null);
                        triggerSaved();
                      }
                      setConfirmAction(null);
                    },
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('ค่าเริ่มต้น', 'Reset')}
              </button>
              <button
                type="button"
                onClick={handleSaveCriteria}
                className={BTN.primary}
              >
                <Save className="h-3.5 w-3.5" />
                {t('บันทึก', 'Save')}
              </button>
            </div>
          </div>

          {criteriaError && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-2.5 text-xs font-semibold text-crimson-700">
              {criteriaError}
            </div>
          )}

          {criteriaDirty && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
              {t(
                'มีการแก้ไขเกณฑ์ที่ยังไม่ได้บันทึก กรุณากดปุ่ม "บันทึกเกณฑ์ประเมิน" เพื่อนำไปใช้งานจริง',
                'You have unsaved criteria changes. Click "Save Criteria" to apply.',
              )}
            </div>
          )}

          {/* 2. Each Major Section as its own Card */}
          <div className="space-y-4">
            {draftConfig.sections.map((section, secIdx) => {
              const effectiveMax = getSectionEffectiveMaxScore(section);
              const hasSubItems = section.subItems.length > 0;
              const isCollapsed = !!collapsedSections[section.id];
              const ratingTierMax = getItemMaxScore({
                scoreType: 'rating',
                maxScore: section.maxScore,
                ratingOptions: section.ratingOptions,
              });

              return (
                <div
                  key={section.id}
                  className={`${CARD_CLASS} p-6 space-y-4`}
                >
                  {/* Clean Section Header (matches original uncluttered aesthetic) */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1">
                      {editingId === section.id ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              autoFocus
                              value={section.title}
                              onChange={(e) =>
                                mutateDraft((prev) => ({
                                  ...prev,
                                  sections: prev.sections.map((s) =>
                                    s.id === section.id ? { ...s, title: e.target.value } : s,
                                  ),
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') setEditingId(null);
                              }}
                              placeholder={t('ชื่อหัวข้อการประเมิน', 'Criterion section title')}
                              className={`${INPUT_CLASS} font-bold`}
                            />
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {t('เสร็จ', 'Done')}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={section.description ?? ''}
                            onChange={(e) =>
                              mutateDraft((prev) => ({
                                ...prev,
                                sections: prev.sections.map((s) =>
                                  s.id === section.id ? { ...s, description: e.target.value } : s,
                                ),
                              }))
                            }
                            placeholder={t('กำหนดคำอธิบาย คะแนนสูงสุด และลำดับการแสดงผล...', 'Description (optional)')}
                            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 focus:border-navy-400 focus:outline-none"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-navy-950">{section.title}</h2>
                            <button
                              type="button"
                              onClick={() => setEditingId(section.id)}
                              className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-800"
                              title={t('แก้ไขหัวข้อ', 'Edit section')}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {section.description && (
                            <p className="text-xs text-slate-500">{section.description}</p>
                          )}
                        </>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <span className="rounded-full bg-navy-50 px-3 py-1 font-mono text-xs font-semibold text-navy-800">
                        {t('คะแนนรวมสูงสุด', 'Total Max')}: {effectiveMax}
                      </span>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                        {(['numeric', 'rating'] as EvaluationScoreType[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() =>
                              mutateDraft((prev) => ({
                                ...prev,
                                sections: prev.sections.map((s) =>
                                  s.id === section.id
                                    ? {
                                      ...s,
                                      scoreType: mode,
                                      ratingOptions:
                                        s.ratingOptions && s.ratingOptions.length > 0
                                          ? s.ratingOptions
                                          : createDefaultRatingOptions(20),
                                    }
                                    : s,
                                ),
                              }))
                            }
                            className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${section.scoreType === mode
                              ? 'bg-navy-900 text-white'
                              : 'text-slate-600 hover:bg-white'
                              }`}
                          >
                            {mode === 'numeric'
                              ? t('ตัวเลข', 'Numeric')
                              : t('ระดับคุณภาพ', 'Quality Scale')}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddSubItem(section.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t('เพิ่มข้อ', 'Add Item')}
                      </button>
                      {hasSubItems && (
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedSections((prev) => ({
                              ...prev,
                              [section.id]: !prev[section.id],
                            }))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          {isCollapsed ? (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              {t(`ขยาย (${section.subItems.length})`, `Show (${section.subItems.length})`)}
                            </>
                          ) : (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              {t('ย่อ', 'Collapse')}
                            </>
                          )}
                        </button>
                      )}
                      {draftConfig.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            mutateDraft((prev) => ({
                              ...prev,
                              sections: prev.sections.filter((s) => s.id !== section.id),
                            }))
                          }
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                          title={t('ลบหัวข้อ', 'Delete section')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Direct max score when no sub-items in numeric mode */}
                  {section.scoreType === 'numeric' && !hasSubItems && (
                    <div className="flex items-center justify-end gap-2 rounded-xl border border-slate-200 px-4 py-3">
                      <label className="text-xs font-medium text-slate-600">
                        {t('คะแนนสูงสุด', 'Max Score')}:
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={section.maxScore}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 0);
                          mutateDraft((prev) => ({
                            ...prev,
                            sections: prev.sections.map((s) =>
                              s.id === section.id ? { ...s, maxScore: val } : s,
                            ),
                          }));
                        }}
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs font-semibold text-navy-950"
                      />
                    </div>
                  )}

                  {/* Quality scale tiers editor when section has no sub-items */}
                  {section.scoreType === 'rating' && !hasSubItems &&
                    renderRatingEditor(section.ratingOptions, (nextOpts) =>
                      mutateDraft((prev) => ({
                        ...prev,
                        sections: prev.sections.map((s) =>
                          s.id === section.id
                            ? {
                              ...s,
                              ratingOptions: nextOpts,
                              maxScore: getItemMaxScore({
                                scoreType: 'rating',
                                maxScore: s.maxScore,
                                ratingOptions: nextOpts,
                              }),
                            }
                            : s,
                        ),
                      })),
                    )}

                  {/* Sub-items list (clean white divide-y table like the original design) */}
                  {hasSubItems && !isCollapsed && (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {section.subItems.map((sub, subIdx) => (
                        <div
                          key={sub.id}
                          className={`flex flex-col gap-2.5 p-4 ${section.scoreType === 'numeric'
                            ? 'sm:flex-row sm:items-center sm:justify-between'
                            : ''
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3 min-w-0 flex-1">
                            <div className="min-w-0 flex-1 space-y-1">
                              {editingId === sub.id ? (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    <span className="shrink-0 text-sm font-semibold text-navy-950">
                                      {subIdx + 1}.
                                    </span>
                                    <input
                                      type="text"
                                      autoFocus
                                      value={sub.title}
                                      onChange={(e) =>
                                        mutateDraft((prev) => ({
                                          ...prev,
                                          sections: prev.sections.map((s) =>
                                            s.id === section.id
                                              ? {
                                                ...s,
                                                subItems: s.subItems.map((si) =>
                                                  si.id === sub.id ? { ...si, title: e.target.value } : si,
                                                ),
                                              }
                                              : s,
                                          ),
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') setEditingId(null);
                                      }}
                                      placeholder={t('ชื่อข้อย่อย', 'Sub-item title')}
                                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-navy-950 focus:border-navy-400 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-navy-800"
                                    >
                                      <Check className="h-3 w-3" />
                                      {t('เสร็จ', 'Done')}
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={sub.description ?? ''}
                                    onChange={(e) =>
                                      mutateDraft((prev) => ({
                                        ...prev,
                                        sections: prev.sections.map((s) =>
                                          s.id === section.id
                                            ? {
                                              ...s,
                                              subItems: s.subItems.map((si) =>
                                                si.id === sub.id
                                                  ? { ...si, description: e.target.value }
                                                  : si,
                                              ),
                                            }
                                            : s,
                                        ),
                                      }))
                                    }
                                    placeholder={t('คำอธิบายเพิ่มเติม (ถ้ามี)', 'Description (optional)')}
                                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 focus:border-navy-400 focus:outline-none"
                                  />
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-sm font-semibold text-navy-950">
                                      {subIdx + 1}. {sub.title}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(sub.id)}
                                      className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-800"
                                      title={t('แก้ไขข้อย่อย', 'Edit item')}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  {sub.description && (
                                    <p className="text-xs text-slate-500">{sub.description}</p>
                                  )}
                                </>
                              )}
                            </div>

                            {section.scoreType === 'rating' && (() => {
                              const currentOpts =
                                sub.ratingOptions && sub.ratingOptions.length > 0
                                  ? sub.ratingOptions
                                  : section.ratingOptions ?? createDefaultRatingOptions(20);
                              return (
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      mutateDraft((prev) => ({
                                        ...prev,
                                        sections: prev.sections.map((s) =>
                                          s.id === section.id
                                            ? {
                                              ...s,
                                              subItems: s.subItems.map((si) =>
                                                si.id === sub.id
                                                  ? {
                                                    ...si,
                                                    ratingOptions: [
                                                      ...currentOpts,
                                                      {
                                                        id: `opt-${Date.now()}`,
                                                        label: 'ระดับใหม่',
                                                        score: 0,
                                                      },
                                                    ],
                                                  }
                                                  : si,
                                              ),
                                            }
                                            : s,
                                        ),
                                      }))
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-navy-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-50"
                                    title={t('เพิ่มระดับ', 'Add tier')}
                                  >
                                    <Plus className="h-3 w-3" />
                                    {t('เพิ่มระดับ', 'Add tier')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      mutateDraft((prev) => ({
                                        ...prev,
                                        sections: prev.sections.map((s) =>
                                          s.id === section.id
                                            ? {
                                              ...s,
                                              subItems: s.subItems.filter((si) => si.id !== sub.id),
                                            }
                                            : s,
                                        ),
                                      }))
                                    }
                                    className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-crimson-50 hover:text-crimson-600"
                                    title={t('ลบข้อย่อย', 'Remove sub-item')}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              );
                            })()}
                          </div>

                          {section.scoreType === 'numeric' ? (
                            <div className="flex shrink-0 items-center gap-2">
                              <label className="text-xs font-medium text-slate-600">
                                {t('คะแนนสูงสุด', 'Max')}:
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={sub.maxScore}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 0);
                                  mutateDraft((prev) => ({
                                    ...prev,
                                    sections: prev.sections.map((s) =>
                                      s.id === section.id
                                        ? {
                                          ...s,
                                          subItems: s.subItems.map((si) =>
                                            si.id === sub.id ? { ...si, maxScore: val } : si,
                                          ),
                                        }
                                        : s,
                                    ),
                                  }));
                                }}
                                className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs font-semibold text-navy-950"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  mutateDraft((prev) => ({
                                    ...prev,
                                    sections: prev.sections.map((s) =>
                                      s.id === section.id
                                        ? {
                                          ...s,
                                          subItems: s.subItems.filter((si) => si.id !== sub.id),
                                        }
                                        : s,
                                    ),
                                  }))
                                }
                                className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-crimson-50 hover:text-crimson-600"
                                title={t('ลบข้อย่อย', 'Remove sub-item')}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            (() => {
                              const currentOpts =
                                sub.ratingOptions && sub.ratingOptions.length > 0
                                  ? sub.ratingOptions
                                  : section.ratingOptions ?? createDefaultRatingOptions(20);
                              const setSubOpts = (nextOpts: EvaluationRatingOption[]) =>
                                mutateDraft((prev) => ({
                                  ...prev,
                                  sections: prev.sections.map((s) =>
                                    s.id === section.id
                                      ? {
                                        ...s,
                                        subItems: s.subItems.map((si) =>
                                          si.id === sub.id ? { ...si, ratingOptions: nextOpts } : si,
                                        ),
                                      }
                                      : s,
                                  ),
                                }));

                              return (
                                <div className="grid grid-cols-1 gap-2 pl-4 sm:grid-cols-2 lg:grid-cols-4">
                                  {currentOpts.map((opt, optIdx) => (
                                    <div
                                      key={opt.id}
                                      className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5"
                                    >
                                      <input
                                        type="text"
                                        value={opt.label}
                                        onChange={(e) =>
                                          setSubOpts(
                                            currentOpts.map((o, i) =>
                                              i === optIdx ? { ...o, label: e.target.value } : o,
                                            ),
                                          )
                                        }
                                        className="min-w-0 flex-1 bg-transparent text-xs font-medium text-navy-950 focus:outline-none"
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={opt.score}
                                        onChange={(e) =>
                                          setSubOpts(
                                            currentOpts.map((o, i) =>
                                              i === optIdx
                                                ? {
                                                  ...o,
                                                  score: Math.max(0, Number(e.target.value) || 0),
                                                }
                                                : o,
                                            ),
                                          )
                                        }
                                        className="w-12 shrink-0 rounded-md border border-slate-200 bg-white px-1 py-0.5 text-center font-mono text-xs font-semibold text-navy-950"
                                      />
                                      {currentOpts.length > 2 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSubOpts(currentOpts.filter((_, i) => i !== optIdx))
                                          }
                                          className="shrink-0 cursor-pointer rounded px-0.5 text-xs font-bold text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                                          title={t('ลบระดับนี้', 'Remove tier')}
                                        >
                                          ×
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              );
                            })()
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mandatory Final Section Card: Simple / Program Level */}
          <div className={`${CARD_CLASS} border-2 border-navy-200 bg-navy-50/40 p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white">
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-bold text-navy-950">
                  {t('หัวข้อบังคับสุดท้าย: เกณฑ์ระดับโครงการ', 'Mandatory Final Criterion: Program Level')}
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  {t('ชื่อหัวข้อในหน้าประเมิน', 'Display Title')}
                </label>
                <input
                  type="text"
                  value={draftConfig.programLevelTitle}
                  onChange={(e) =>
                    mutateDraft((prev) => ({ ...prev, programLevelTitle: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  {t('คำอธิบายเพิ่มเติม', 'Description')}
                </label>
                <input
                  type="text"
                  value={draftConfig.programLevelDescription ?? ''}
                  onChange={(e) =>
                    mutateDraft((prev) => ({
                      ...prev,
                      programLevelDescription: e.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2">
              {draftConfig.programLevelOptions.map((opt, idx) => (
                <div
                  key={opt.code}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {opt.code}
                  </span>
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) =>
                      mutateDraft((prev) => ({
                        ...prev,
                        programLevelOptions: prev.programLevelOptions.map((o, i) =>
                          i === idx ? { ...o, label: e.target.value } : o,
                        ),
                      }))
                    }
                    className="min-w-[200px] flex-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-navy-950"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={opt.passesTwoThirdsRule}
                      onChange={(e) =>
                        mutateDraft((prev) => ({
                          ...prev,
                          programLevelOptions: prev.programLevelOptions.map((o, i) =>
                            i === idx ? { ...o, passesTwoThirdsRule: e.target.checked } : o,
                          ),
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-navy-900"
                    />
                    {t('ผ่านเกณฑ์ 2 ใน 3 (ส่งประกวดได้)', 'Counts for 2/3 Contest Rule')}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'banners' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {t('จัดการรูปภาพสไลด์หน้าแรก', 'Landing Page Hero Images')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t(
                  'เพิ่ม อัปโหลด หรือลบรูปภาพที่แสดงในสไลด์หน้าแรก (แสดงผลด้านขวาของหน้าแรก)',
                  'Add, upload, or remove images displayed in the landing page hero carousel.',
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    title: t('รีเซ็ตรูปภาพหน้าแรกเป็นค่าเริ่มต้น?', 'Reset hero images to default?'),
                    description: t(
                      'รูปภาพสไลด์ทั้งหมดจะกลับไปเป็นชุดภาพเริ่มต้น 3 ภาพของระบบ',
                      'All slides will revert to the 3 default system images.',
                    ),
                    onConfirm: () => {
                      const res = resetHeroBanners();
                      if (res.ok && res.data) {
                        setDraftBanners(structuredClone(res.data));
                        setBannersDirty(false);
                        setBannerError(null);
                        triggerSaved();
                      }
                      setConfirmAction(null);
                    },
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('ค่าเริ่มต้น', 'Reset')}
              </button>
              <button type="button" onClick={handleSaveBanners} className={BTN.primary}>
                <Save className="h-3.5 w-3.5" />
                {t('บันทึก', 'Save')}
              </button>
            </div>
          </div>

          {bannerError && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-2.5 text-xs font-semibold text-crimson-700">
              {bannerError}
            </div>
          )}

          {bannersDirty && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
              {t(
                'มีการเปลี่ยนแปลงรูปภาพที่ยังไม่ได้บันทึก กรุณากดปุ่ม "บันทึก" เพื่ออัปเดตหน้าแรก',
                'You have unsaved banner changes. Click "Save" to update the landing page.',
              )}
            </div>
          )}

          {/* Add new image (upload file or paste URL) */}
          <div className={`${CARD_CLASS} p-5 space-y-3`}>
            <p className="text-xs font-bold text-navy-950">
              {t('เพิ่มรูปภาพใหม่', 'Add New Image')}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={bannerTitleInput}
                onChange={(e) => setBannerTitleInput(e.target.value)}
                placeholder={t('ชื่อรูปภาพ / คำอธิบายสั้น (ถ้ามี)', 'Image title / caption (optional)')}
                className={`${INPUT_CLASS} sm:col-span-4`}
              />
              <input
                type="text"
                value={bannerUrlInput}
                onChange={(e) => setBannerUrlInput(e.target.value)}
                placeholder={t('วาง URL รูปภาพ (https://...) หรืออัปโหลดไฟล์', 'Paste image URL or upload file')}
                className={`${INPUT_CLASS} sm:col-span-5`}
              />
              <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:justify-end">
                <button
                  type="button"
                  onClick={handleAddBannerUrl}
                  disabled={!bannerUrlInput.trim()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('เพิ่ม URL', 'Add URL')}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t('อัปโหลดรูป', 'Upload')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      handleUploadBannerFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Current Banners Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {draftBanners.map((slide, idx) => (
              <div
                key={slide.id}
                className={`${CARD_CLASS} overflow-hidden flex flex-col`}
              >
                <div className="relative aspect-[16/11] w-full bg-slate-100">
                  <img
                    src={slide.imageUrl}
                    alt={slide.alt || slide.title || `Banner ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-navy-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                    #{idx + 1}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <input
                    type="text"
                    value={slide.title ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftBanners((prev) =>
                        prev.map((item) =>
                          item.id === slide.id ? { ...item, title: val, alt: val } : item,
                        ),
                      );
                      setBannersDirty(true);
                    }}
                    placeholder={t('ชื่อรูปภาพ...', 'Image title...')}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-navy-950"
                  />
                  {draftBanners.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftBanners((prev) => prev.filter((item) => item.id !== slide.id));
                        setBannersDirty(true);
                      }}
                      className="shrink-0 cursor-pointer rounded-lg border border-crimson-200 p-1.5 text-crimson-600 hover:bg-crimson-50"
                      title={t('ลบรูปภาพ', 'Delete image')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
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
