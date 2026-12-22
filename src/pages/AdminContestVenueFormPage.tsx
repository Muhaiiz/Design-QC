import {
  ArrowDown,
  ArrowUp,
  Calendar,
  FileText,
  Link as LinkIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import {
  formatContestDate,
  formatFileSize,
  loadContestVenues,
  saveContestVenues,
  TEMPLATE_FIELD_TYPE_LABELS,
  type ContestReferenceLink,
  type ContestTemplateDoc,
  type ContestTemplateField,
  type ContestVenue,
  type TemplateFieldType,
  type VenueScope,
  type VenueStatus,
} from '../utils/contestVenues';

function CleanDateInput({
  value,
  onChange,
  placeholder,
  lang,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  lang: 'th' | 'en';
}) {
  return (
    <div className="relative mt-1.5 flex items-center justify-between rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm transition-all focus-within:border-navy-800 focus-within:ring-4 focus-within:ring-navy-900/10 hover:border-navy-300">
      <span className={value ? 'font-medium text-navy-950' : 'text-slate-400'}>
        {value ? formatContestDate(value, lang) : placeholder}
      </span>
      <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
          } catch {
            // Fallback to native browser date picker behavior
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export function AdminContestVenueFormPage() {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const existingVenue = id ? loadContestVenues().find((v) => v.id === id) ?? null : null;
  const initialStep: 'info' | 'template' =
    searchParams.get('step') === 'template' ? 'template' : 'info';

  const [step, setStep] = useState<'info' | 'template'>(initialStep);

  // Venue General Info
  const [title, setTitle] = useState(existingVenue?.title ?? '');
  const [scope, setScope] = useState<VenueScope>(existingVenue?.scope ?? 'internal');
  const [status, setStatus] = useState<VenueStatus>(existingVenue?.status ?? 'open');
  const [organizer, setOrganizer] = useState(existingVenue?.organizer ?? '');
  const [description, setDescription] = useState(existingVenue?.description ?? '');
  const [conditions, setConditions] = useState(existingVenue?.conditions ?? '');
  const [openDate, setOpenDate] = useState(existingVenue?.openDate ?? '');
  const [closeDate, setCloseDate] = useState(existingVenue?.closeDate ?? '');
  const [announceDate, setAnnounceDate] = useState(existingVenue?.announceDate ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(existingVenue?.websiteUrl ?? '');
  const [referenceLinks, setReferenceLinks] = useState<ContestReferenceLink[]>(
    existingVenue?.referenceLinks ?? [],
  );

  // Reference Link Draft
  const [refLabel, setRefLabel] = useState('');
  const [refUrl, setRefUrl] = useState('');

  // Template Fields
  const [templateFields, setTemplateFields] = useState<ContestTemplateField[]>(
    existingVenue?.templateFields ?? [],
  );

  // New Field Draft
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<TemplateFieldType>('text');
  const [fieldRequired, setFieldRequired] = useState(true);
  const [fieldHelp, setFieldHelp] = useState('');
  const [fieldOptions, setFieldOptions] = useState<string[]>([]);
  const [optionInput, setOptionInput] = useState('');

  // Template Docs
  const [templateDocs, setTemplateDocs] = useState<ContestTemplateDoc[]>(
    existingVenue?.templateDocs ?? [],
  );

  // New Doc Draft
  const [docName, setDocName] = useState('');
  const [docFormat, setDocFormat] = useState('');
  const [docRequired, setDocRequired] = useState(true);
  const [docHelp, setDocHelp] = useState('');

  const [error, setError] = useState<string | null>(null);

  const handleAddReferenceLink = () => {
    if (!refLabel.trim() || !refUrl.trim()) return;
    setReferenceLinks([
      ...referenceLinks,
      { id: `ref-${Date.now()}`, label: refLabel.trim(), url: refUrl.trim() },
    ]);
    setRefLabel('');
    setRefUrl('');
  };

  const handleUploadReferenceFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReferenceLinks((prev) => [
      ...prev,
      {
        id: `ref-file-${Date.now()}`,
        label: `${file.name} (${formatFileSize(file.size)})`,
        url: `#file:${encodeURIComponent(file.name)}`,
      },
    ]);
    e.target.value = '';
  };

  const handleAddOptionItem = () => {
    const trimmed = optionInput.trim();
    if (!trimmed) return;
    if (!fieldOptions.includes(trimmed)) {
      setFieldOptions([...fieldOptions, trimmed]);
    }
    setOptionInput('');
  };

  const handleAddField = () => {
    const label = fieldLabel.trim();
    if (!label) return;
    const pendingOpt = optionInput.trim();
    const finalOptions =
      fieldType === 'select'
        ? pendingOpt && !fieldOptions.includes(pendingOpt)
          ? [...fieldOptions, pendingOpt]
          : fieldOptions
        : undefined;

    setTemplateFields([
      ...templateFields,
      {
        id: `f-${Date.now()}`,
        label,
        type: fieldType,
        required: fieldRequired,
        helpText: fieldHelp.trim() || undefined,
        options: finalOptions && finalOptions.length > 0 ? finalOptions : undefined,
      },
    ]);
    setFieldLabel('');
    setFieldType('text');
    setFieldRequired(true);
    setFieldHelp('');
    setFieldOptions([]);
    setOptionInput('');
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= templateFields.length) return;
    const next = [...templateFields];
    [next[index], next[target]] = [next[target], next[index]];
    setTemplateFields(next);
  };

  const handleAddDoc = () => {
    const name = docName.trim();
    if (!name) return;
    setTemplateDocs([
      ...templateDocs,
      {
        id: `d-${Date.now()}`,
        name,
        format: docFormat.trim() || 'PDF',
        required: docRequired,
        helpText: docHelp.trim() || undefined,
      },
    ]);
    setDocName('');
    setDocFormat('');
    setDocRequired(true);
    setDocHelp('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step !== 'template') {
      if (!title.trim() || !organizer.trim()) {
        setError(
          t(
            'กรุณากรอกชื่อเวทีประกวดและหน่วยงานผู้จัดให้ครบถ้วน',
            'Please enter venue title and organizer.',
          ),
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setError(null);
      setStep('template');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setError(null);
    if (!title.trim() || !organizer.trim()) {
      setStep('info');
      setError(
        t(
          'กรุณากรอกชื่อเวทีประกวดและหน่วยงานผู้จัดให้ครบถ้วน',
          'Please enter venue title and organizer.',
        ),
      );
      return;
    }

    const saved: ContestVenue = {
      id: existingVenue?.id ?? `venue-${Date.now()}`,
      scope,
      title: title.trim(),
      organizer: organizer.trim(),
      description: description.trim(),
      conditions: conditions.trim(),
      openDate,
      closeDate,
      announceDate,
      websiteUrl: websiteUrl.trim() || undefined,
      referenceLinks,
      status,
      templateFields,
      templateDocs,
      createdBy: existingVenue?.createdBy ?? 'admin',
      ownerUserId: existingVenue?.ownerUserId,
      updatedAt: new Date().toISOString(),
    };

    const current = loadContestVenues();
    const exists = current.some((v) => v.id === saved.id);
    const next = exists
      ? current.map((v) => (v.id === saved.id ? saved : v))
      : [saved, ...current];
    saveContestVenues(next);
    navigate('/admin/contests');
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Page Header */}
      <div className="flex flex-col gap-3 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {step === 'info'
              ? t('ขั้นตอนที่ 1 จาก 2', 'Step 1 of 2')
              : t('ขั้นตอนที่ 2 จาก 2', 'Step 2 of 2')}
            {existingVenue ? ` · ${existingVenue.title}` : ''}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {step === 'info'
              ? t('ข้อมูลเวทีประกวดและกำหนดการ', 'Venue Information & Schedule')
              : t('จัดการ Template การส่งผลงาน', 'Submission Form Template')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {step === 'info'
              ? t(
                  'กำหนดข้อมูลทั่วไป รายละเอียดเงื่อนไข วันสำคัญ และเอกสารคู่มือของเวทีประกวด',
                  'Configure venue details, eligibility conditions, key dates, and reference guides.',
                )
              : t(
                  'กำหนดหัวข้อแบบฟอร์มและรายการเอกสารแนบที่ผู้ส่งผลงานต้องกรอกสำหรับเวทีนี้',
                  'Customize dynamic form fields and required documents for this venue.',
                )}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 cursor-pointer rounded-md p-1 text-crimson-600 hover:bg-crimson-100"
            aria-label={t('ปิดแจ้งเตือน', 'Dismiss')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 'info' ? (
          <div className="space-y-5">
            {/* Section 1: General */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <h2 className="text-sm font-bold text-navy-950">
                {t('หมวดที่ 1 · ข้อมูลทั่วไปและหน่วยงานผู้จัด', 'Section 1 · General & Organizer')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('ชื่อเวทีประกวด *', 'Contest Venue Title *')}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="เช่น BPK Hospital Innovation Award 2026"
                    className={`${INPUT_CLASS} mt-1.5`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('ประเภทเวทีประกวด', 'Contest Scope')}
                  </label>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as VenueScope)}
                    className={`${SELECT_CLASS} mt-1.5 w-full`}
                  >
                    <option value="internal">{t('ภายใน (Internal Contest)', 'Internal Contest')}</option>
                    <option value="external">{t('ภายนอก (External Contest)', 'External Contest')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('สถานะการเปิดรับสมัคร', 'Registration Status')}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as VenueStatus)}
                    className={`${SELECT_CLASS} mt-1.5 w-full`}
                  >
                    <option value="open">{t('เปิดรับสมัคร (Open)', 'Open')}</option>
                    <option value="upcoming">{t('เร็วๆ นี้ (Upcoming)', 'Upcoming')}</option>
                    <option value="closed">{t('ปิดรับสมัคร (Closed)', 'Closed')}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('หน่วยงานผู้จัด *', 'Organizing Body *')}
                  </label>
                  <input
                    type="text"
                    value={organizer}
                    onChange={(e) => {
                      setOrganizer(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t(
                      'เช่น ศูนย์บริหารนวัตกรรมและคุณภาพ โรงพยาบาลบางปะกอก 9',
                      'e.g. Innovation & Quality Center',
                    )}
                    className={`${INPUT_CLASS} mt-1.5`}
                    required
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Description & Conditions */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <h2 className="text-sm font-bold text-navy-950">
                {t('หมวดที่ 2 · รายละเอียดและเงื่อนไขการสมัคร', 'Section 2 · Details & Conditions')}
              </h2>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('คำอธิบายเวทีประกวด', 'Overview Description')}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t(
                    'วัตถุประสงค์ เป้าหมาย และประโยชน์ที่ได้รับจากเวทีนี้...',
                    'Contest goals and highlights...',
                  )}
                  className={`${INPUT_CLASS} mt-1.5 resize-y`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('เงื่อนไขและเกณฑ์คุณสมบัติผู้ส่งผลงาน', 'Conditions & Eligibility')}
                </label>
                <textarea
                  rows={3}
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  placeholder={t('ระบุเงื่อนไขเป็นข้อๆ...', 'List eligibility requirements...')}
                  className={`${INPUT_CLASS} mt-1.5 resize-y`}
                />
              </div>
            </section>

            {/* Section 3: Schedule */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <h2 className="text-sm font-bold text-navy-950">
                {t('หมวดที่ 3 · กำหนดการและวันสำคัญ', 'Section 3 · Key Dates & Schedule')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('วันเปิดรับสมัคร', 'Open Date')}
                  </label>
                  <CleanDateInput
                    value={openDate}
                    onChange={setOpenDate}
                    placeholder={t('เลือกวันที่', 'Select date')}
                    lang={lang}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('วันปิดรับสมัคร', 'Deadline Date')}
                  </label>
                  <CleanDateInput
                    value={closeDate}
                    onChange={setCloseDate}
                    placeholder={t('เลือกวันที่', 'Select date')}
                    lang={lang}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('วันประกาศผล', 'Result Announcement')}
                  </label>
                  <CleanDateInput
                    value={announceDate}
                    onChange={setAnnounceDate}
                    placeholder={t('เลือกวันที่', 'Select date')}
                    lang={lang}
                  />
                </div>
              </div>
            </section>

            {/* External Portal (only if external) */}
            {scope === 'external' && (
              <section className="space-y-3 rounded-2xl border border-crimson-200/80 bg-crimson-50/40 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <LinkIcon className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-crimson-900">
                    {t('เว็บไซต์หรือช่องทางการสมัคร (เวทีภายนอก)', 'External Registration Portal')}
                  </h2>
                </div>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className={INPUT_CLASS}
                />
              </section>
            )}

            {/* Section 4: Downloadable Guides */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    'หมวดที่ 4 · เอกสารคู่มือ / แบบฟอร์มเปล่าให้ผู้ส่งดาวน์โหลด (ไม่บังคับ)',
                    'Section 4 · Guides & Blank Templates (Optional)',
                  )}
                </h2>
                <label className={`${BTN.secondarySm} cursor-pointer`}>
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('อัปโหลดไฟล์', 'Upload File')}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={handleUploadReferenceFile}
                  />
                </label>
              </div>

              {referenceLinks.length > 0 && (
                <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {referenceLinks.map((ref) => {
                    const isFile = ref.url.startsWith('#file:');
                    return (
                      <div
                        key={ref.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {isFile ? (
                            <FileText className="h-4 w-4 shrink-0 text-navy-600" />
                          ) : (
                            <LinkIcon className="h-4 w-4 shrink-0 text-blue-600" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-navy-950">{ref.label}</p>
                            {!isFile && (
                              <p className="truncate text-[11px] text-slate-400">{ref.url}</p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setReferenceLinks(referenceLinks.filter((item) => item.id !== ref.id))
                          }
                          className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={refLabel}
                  onChange={(e) => setRefLabel(e.target.value)}
                  placeholder={t('ชื่อลิงก์ เช่น คู่มือเกณฑ์การประกวด', 'Link title')}
                  className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                />
                <input
                  type="url"
                  value={refUrl}
                  onChange={(e) => setRefUrl(e.target.value)}
                  placeholder="https://..."
                  className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                />
                <button
                  type="button"
                  onClick={handleAddReferenceLink}
                  className={BTN.secondarySm}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t('เพิ่มลิงก์', 'Add Link')}</span>
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Template Fields Builder */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <div>
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    `1. หัวข้อและช่องกรอกข้อมูลตาม Template (${templateFields.length} ช่อง)`,
                    `1. Template Form Fields (${templateFields.length})`,
                  )}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t(
                    'กำหนดหัวข้อ ประเภทข้อมูล (Text / Textarea / Date / Select) ความจำเป็น และคำแนะนำสำหรับผู้ส่งผลงาน',
                    'Configure field labels, types, required flags, and guidance for submitters.',
                  )}
                </p>
              </div>

              {templateFields.length > 0 && (
                <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {templateFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="flex items-start justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-400">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-navy-950">{field.label}</span>
                          <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[10px] font-semibold text-navy-700">
                            {TEMPLATE_FIELD_TYPE_LABELS[field.type].th}
                          </span>
                          {field.required ? (
                            <span className="rounded bg-crimson-50 px-1.5 py-0.5 text-[10px] font-semibold text-crimson-700">
                              {t('จำเป็นต้องกรอก', 'Required')}
                            </span>
                          ) : (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              {t('ไม่บังคับ', 'Optional')}
                            </span>
                          )}
                        </div>
                        {field.helpText && (
                          <p className="text-[11px] text-slate-500">{field.helpText}</p>
                        )}
                        {field.options && field.options.length > 0 && (
                          <p className="text-[11px] text-navy-600">
                            {t('ตัวเลือก:', 'Options:')} {field.options.join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveField(idx, -1)}
                          disabled={idx === 0}
                          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveField(idx, 1)}
                          disabled={idx === templateFields.length - 1}
                          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTemplateFields(templateFields.filter((f) => f.id !== field.id))
                          }
                          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                          aria-label={t('ลบช่องข้อมูล', 'Remove field')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-4 rounded-xl border border-navy-200/80 bg-slate-50/70 p-4">
                <p className="text-xs font-bold text-navy-900">
                  {t('เพิ่มช่องกรอกข้อมูลใหม่', 'Add New Form Field')}
                </p>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t('ชื่อหัวข้อที่ให้ผู้ส่งกรอก *', 'Field Label *')}
                    </label>
                    <input
                      type="text"
                      value={fieldLabel}
                      onChange={(e) => setFieldLabel(e.target.value)}
                      placeholder={t('เช่น ผลลัพธ์เชิงคลินิกก่อน–หลัง', 'e.g. Before/After Clinical Outcome')}
                      className={`${INPUT_CLASS} mt-1 h-10 py-0 text-xs`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t('ประเภทช่องกรอก', 'Input Type')}
                    </label>
                    <select
                      value={fieldType}
                      onChange={(e) => setFieldType(e.target.value as TemplateFieldType)}
                      className={`${SELECT_CLASS} mt-1 h-10 w-full py-0 text-xs`}
                    >
                      <option value="text">{TEMPLATE_FIELD_TYPE_LABELS.text.th}</option>
                      <option value="textarea">{TEMPLATE_FIELD_TYPE_LABELS.textarea.th}</option>
                      <option value="date">{TEMPLATE_FIELD_TYPE_LABELS.date.th}</option>
                      <option value="select">{TEMPLATE_FIELD_TYPE_LABELS.select.th}</option>
                    </select>
                  </div>
                </div>

                {fieldType === 'select' && (
                  <div className="space-y-2 rounded-xl border border-navy-200/70 bg-white p-3.5">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t(
                        `รายการตัวเลือก (${fieldOptions.length} ตัวเลือก)`,
                        `Dropdown Options (${fieldOptions.length})`,
                      )}
                    </label>

                    {fieldOptions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {fieldOptions.map((opt, idx) => (
                          <span
                            key={`${opt}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-900 ring-1 ring-navy-200/70"
                          >
                            <span>{opt}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setFieldOptions(fieldOptions.filter((_, i) => i !== idx))
                              }
                              className="cursor-pointer text-slate-400 hover:text-crimson-600"
                              aria-label={`Remove ${opt}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={optionInput}
                        onChange={(e) => setOptionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOptionItem();
                          }
                        }}
                        placeholder={t('พิมพ์ชื่อตัวเลือก เช่น นวัตกรรมทางคลินิก', 'Enter option label...')}
                        className={`${INPUT_CLASS} h-10 flex-1 py-0 text-xs`}
                      />
                      <button
                        type="button"
                        onClick={handleAddOptionItem}
                        className={BTN.secondarySm}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t('เพิ่มตัวเลือก', 'Add Option')}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    {t('คำแนะนำเพิ่มเติมสำหรับผู้กรอก (ไม่บังคับ)', 'Helper Note (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={fieldHelp}
                    onChange={(e) => setFieldHelp(e.target.value)}
                    placeholder={t('เช่น สรุปไม่เกิน 300 คำ หรือระบุเป็นตัวเลข %', 'e.g. Max 300 words')}
                    className={`${INPUT_CLASS} mt-1 h-10 py-0 text-xs`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                    <input
                      type="checkbox"
                      checked={fieldRequired}
                      onChange={(e) => setFieldRequired(e.target.checked)}
                      className="h-4 w-4 rounded border-navy-300 text-navy-900"
                    />
                    <span>{t('จำเป็นต้องกรอกช่องนี้', 'Required field')}</span>
                  </label>
                  <button type="button" onClick={handleAddField} className={BTN.darkSm}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('เพิ่มช่องข้อมูล', 'Add Field')}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Template Documents Builder */}
            <section className={`${CARD_CLASS} space-y-4 p-5 sm:p-6`}>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-navy-700" aria-hidden="true" />
                <h2 className="text-sm font-bold text-navy-950">
                  {t(
                    `2. เอกสารที่จำเป็นต้องแนบตาม Template (${templateDocs.length} ฉบับ)`,
                    `2. Required Document Attachments (${templateDocs.length})`,
                  )}
                </h2>
              </div>

              {templateDocs.length > 0 && (
                <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {templateDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-navy-950">{doc.name}</span>
                          <span className="text-slate-400">
                            {t('รูปแบบ:', 'Format:')} {doc.format}
                          </span>
                          {doc.required ? (
                            <span className="rounded bg-crimson-50 px-1.5 py-0.5 text-[10px] font-semibold text-crimson-700">
                              {t('บังคับแนบ', 'Required')}
                            </span>
                          ) : (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              {t('เพิ่มเติม', 'Optional')}
                            </span>
                          )}
                        </div>
                        {doc.helpText && (
                          <p className="mt-0.5 text-[11px] text-slate-500">{doc.helpText}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTemplateDocs(templateDocs.filter((d) => d.id !== doc.id))
                        }
                        className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600"
                        aria-label={t('ลบเอกสาร', 'Remove document')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-4 rounded-xl border border-navy-200/80 bg-slate-50/70 p-4">
                <p className="text-xs font-bold text-navy-900">
                  {t('เพิ่มรายการเอกสารที่ต้องแนบ', 'Add Required Document')}
                </p>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t('ชื่อเอกสาร *', 'Document Name *')}
                    </label>
                    <input
                      type="text"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder={t('เช่น หนังสือรับรองจากหัวหน้าแผนก', 'e.g. Department Head Endorsement')}
                      className={`${INPUT_CLASS} mt-1 h-10 py-0 text-xs`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t('รูปแบบไฟล์ที่รองรับ', 'Allowed Format')}
                    </label>
                    <input
                      type="text"
                      value={docFormat}
                      onChange={(e) => setDocFormat(e.target.value)}
                      placeholder={t('เช่น PDF, JPG (ไม่เกิน 10 MB)', 'e.g. PDF (Max 10 MB)')}
                      className={`${INPUT_CLASS} mt-1 h-10 py-0 text-xs`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    {t('คำแนะนำการเตรียมเอกสาร (ไม่บังคับ)', 'Preparation Note (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={docHelp}
                    onChange={(e) => setDocHelp(e.target.value)}
                    placeholder={t('เช่น เซ็นรับรองโดยหัวหน้ากลุ่มงานก่อนสแกน', 'e.g. Must be signed before scanning')}
                    className={`${INPUT_CLASS} mt-1 h-10 py-0 text-xs`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                    <input
                      type="checkbox"
                      checked={docRequired}
                      onChange={(e) => setDocRequired(e.target.checked)}
                      className="h-4 w-4 rounded border-navy-300 text-navy-900"
                    />
                    <span>{t('บังคับแนบเอกสารนี้', 'Required document')}</span>
                  </label>
                  <button type="button" onClick={handleAddDoc} className={BTN.darkSm}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('เพิ่มเอกสารแนบ', 'Add Document')}</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}>
          <p className="text-xs text-slate-500">
            {t(
              `Template: ${templateFields.length} ช่อง · ${templateDocs.length} เอกสาร`,
              `Template: ${templateFields.length} fields · ${templateDocs.length} docs`,
            )}
          </p>
          <div className="flex items-center gap-2">
            {step === 'template' ? (
              <button
                type="button"
                onClick={() => {
                  setStep('info');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={BTN.secondary}
              >
                {t('ย้อนกลับ', 'Back')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/admin/contests')}
                className={BTN.secondary}
              >
                {t('ยกเลิก', 'Cancel')}
              </button>
            )}

            {step === 'info' ? (
              <button
                key="btn-next"
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (!title.trim() || !organizer.trim()) {
                    setError(
                      t(
                        'กรุณากรอกชื่อเวทีประกวดและหน่วยงานผู้จัดให้ครบถ้วน',
                        'Please enter venue title and organizer.',
                      ),
                    );
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                  }
                  setError(null);
                  setStep('template');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={BTN.primary}
              >
                <span>{t('ถัดไป', 'Next')}</span>
              </button>
            ) : (
              <button key="btn-submit" type="submit" className={BTN.primary}>
                <span>
                  {existingVenue
                    ? t('บันทึกการเปลี่ยนแปลง', 'Save Changes')
                    : t('สร้างเวทีประกวด', 'Create Venue')}
                </span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
