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
import { useLanguage } from '../../context/LanguageContext';
import {
  formatContestDate,
  formatFileSize,
  TEMPLATE_FIELD_TYPE_LABELS,
  type ContestReferenceLink,
  type ContestTemplateDoc,
  type ContestTemplateField,
  type ContestVenue,
  type TemplateFieldType,
  type VenueScope,
  type VenueStatus,
} from '../../utils/contestVenues';
import { BTN, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';

interface AdminVenueFormModalProps {
  venue: ContestVenue | null;
  initialTab?: 'info' | 'template';
  onClose: () => void;
  onSave: (venue: ContestVenue) => void;
}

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

export function AdminVenueFormModal({
  venue,
  initialTab = 'info',
  onClose,
  onSave,
}: AdminVenueFormModalProps) {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'info' | 'template'>(initialTab);

  // Venue General Info
  const [title, setTitle] = useState(venue?.title ?? '');
  const [scope, setScope] = useState<VenueScope>(venue?.scope ?? 'internal');
  const [status, setStatus] = useState<VenueStatus>(venue?.status ?? 'open');
  const [organizer, setOrganizer] = useState(venue?.organizer ?? '');
  const [description, setDescription] = useState(venue?.description ?? '');
  const [conditions, setConditions] = useState(venue?.conditions ?? '');
  const [openDate, setOpenDate] = useState(venue?.openDate ?? '');
  const [closeDate, setCloseDate] = useState(venue?.closeDate ?? '');
  const [announceDate, setAnnounceDate] = useState(venue?.announceDate ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(venue?.websiteUrl ?? '');
  const [referenceLinks, setReferenceLinks] = useState<ContestReferenceLink[]>(
    venue?.referenceLinks ?? [],
  );

  // Reference Link Draft
  const [refLabel, setRefLabel] = useState('');
  const [refUrl, setRefUrl] = useState('');

  // Template Fields
  const [templateFields, setTemplateFields] = useState<ContestTemplateField[]>(
    venue?.templateFields ?? [
      {
        id: `f-${Date.now()}-1`,
        label: 'บทคัดย่อสรุปจุดเด่นของผลงาน',
        type: 'textarea',
        required: true,
        helpText: 'สรุปปัญหา วิธีการแก้ไข และผลลัพธ์หลักอย่างกระชับ',
      },
      {
        id: `f-${Date.now()}-2`,
        label: 'ตัวชี้วัดผลลัพธ์หลักก่อน–หลัง (KPI)',
        type: 'text',
        required: true,
        helpText: 'ระบุตัวเลขที่วัดผลได้จริง',
      },
    ],
  );

  // New Field Draft
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<TemplateFieldType>('text');
  const [fieldRequired, setFieldRequired] = useState(true);
  const [fieldHelp, setFieldHelp] = useState('');
  const [fieldOptionsText, setFieldOptionsText] = useState('');

  // Template Docs
  const [templateDocs, setTemplateDocs] = useState<ContestTemplateDoc[]>(
    venue?.templateDocs ?? [
      {
        id: `d-${Date.now()}-1`,
        name: 'แบบฟอร์มบทคัดย่อโครงการ',
        format: 'PDF (ไม่เกิน 2 หน้า)',
        required: true,
      },
    ],
  );

  // New Doc Draft
  const [docName, setDocName] = useState('');
  const [docFormat, setDocFormat] = useState('PDF');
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

  const handleAddField = () => {
    const label = fieldLabel.trim();
    if (!label) return;
    const options =
      fieldType === 'select'
        ? fieldOptionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;

    setTemplateFields([
      ...templateFields,
      {
        id: `f-${Date.now()}`,
        label,
        type: fieldType,
        required: fieldRequired,
        helpText: fieldHelp.trim() || undefined,
        options: options && options.length > 0 ? options : undefined,
      },
    ]);
    setFieldLabel('');
    setFieldType('text');
    setFieldRequired(true);
    setFieldHelp('');
    setFieldOptionsText('');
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
    setDocFormat('PDF');
    setDocRequired(true);
    setDocHelp('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !organizer.trim()) {
      setActiveTab('info');
      setError(
        t('กรุณากรอกชื่อเวทีประกวดและหน่วยงานผู้จัดให้ครบถ้วน', 'Please enter venue title and organizer.'),
      );
      return;
    }

    const saved: ContestVenue = {
      id: venue?.id ?? `venue-${Date.now()}`,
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
      createdBy: venue?.createdBy ?? 'admin',
      ownerUserId: venue?.ownerUserId,
      updatedAt: new Date().toISOString(),
    };
    onSave(saved);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-venue-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
        {/* Modal Header (Clean 2-Step Heading) */}
        <div className="flex items-start justify-between gap-3 border-b border-navy-100 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-crimson-600">
              {activeTab === 'info'
                ? t('ขั้นตอนที่ 1 จาก 2', 'Step 1 of 2')
                : t('ขั้นตอนที่ 2 จาก 2', 'Step 2 of 2')}
              {venue ? ` · ${venue.title}` : ''}
            </p>
            <h2 id="admin-venue-modal-title" className="mt-0.5 text-lg font-bold text-navy-950">
              {activeTab === 'info'
                ? t('ข้อมูลเวทีประกวดและกำหนดการ', 'Venue Information & Schedule')
                : t('จัดการ Template การส่งผลงาน', 'Submission Form Template')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
            aria-label={t('ปิดหน้าต่าง', 'Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="admin-venue-form" onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
          {error && (
            <div className="rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-xs font-medium text-crimson-800">
              {error}
            </div>
          )}

          {activeTab === 'info' ? (
            <div className="space-y-6">
              {/* Section 1: General */}
              <section className="space-y-4 rounded-xl border border-navy-100 bg-slate-50/50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                  {t('หมวดที่ 1 · ข้อมูลทั่วไปและหน่วยงานผู้จัด', 'Section 1 · General & Organizer')}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-navy-900">
                      {t('ชื่อเวทีประกวด *', 'Contest Venue Title *')}
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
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
                      onChange={(e) => setOrganizer(e.target.value)}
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
              <section className="space-y-4 rounded-xl border border-navy-100 bg-slate-50/50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                  {t('หมวดที่ 2 · รายละเอียดและเงื่อนไขการสมัคร', 'Section 2 · Details & Eligibility Conditions')}
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('คำอธิบายเวทีประกวด', 'Overview Description')}
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('วัตถุประสงค์ เป้าหมาย และประโยชน์ที่ได้รับจากเวทีนี้...', 'Contest goals and highlights...')}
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
              <section className="space-y-4 rounded-xl border border-navy-100 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                    {t('หมวดที่ 3 · กำหนดการและวันสำคัญ', 'Section 3 · Key Dates & Schedule')}
                  </h3>
                </div>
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

              {/* Section 4: External Portal (only if external) & Downloadable Guides */}
              {scope === 'external' && (
                <section className="space-y-3 rounded-xl border border-crimson-200/80 bg-crimson-50/40 p-4">
                  <div className="flex items-center gap-2">
                    <LinkIcon className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                    <h3 className="text-xs font-bold uppercase tracking-wide text-crimson-800">
                      {t('เว็บไซต์หรือช่องทางการสมัคร (เวทีภายนอก)', 'External Registration Portal')}
                    </h3>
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

              <section className="space-y-3 rounded-xl border border-navy-100 bg-slate-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-navy-800">
                      {t('หมวดที่ 4 · เอกสารคู่มือ / แบบฟอร์มเปล่าให้ผู้ส่งดาวน์โหลด (ไม่บังคับ)', 'Section 4 · Guides & Blank Templates (Optional)')}
                    </h3>
                  </div>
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
                          className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {isFile ? (
                              <FileText className="h-3.5 w-3.5 shrink-0 text-navy-600" />
                            ) : (
                              <LinkIcon className="h-3.5 w-3.5 shrink-0 text-blue-600" />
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
            <div className="space-y-6">
              {/* Template Fields Builder */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-navy-950">
                      {t(
                        `1. หัวข้อและช่องกรอกข้อมูลตาม Template (${templateFields.length} ช่อง)`,
                        `1. Template Form Fields (${templateFields.length})`,
                      )}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {t(
                        'กำหนดหัวข้อ ประเภทข้อมูล (Text / Textarea / Date / Select) ความจำเป็น และคำแนะนำสำหรับผู้ส่งผลงาน',
                        'Configure field labels, types, required flags, and guidance for submitters.',
                      )}
                    </p>
                  </div>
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
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30 cursor-pointer"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveField(idx, 1)}
                            disabled={idx === templateFields.length - 1}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30 cursor-pointer"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setTemplateFields(templateFields.filter((f) => f.id !== field.id))
                            }
                            className="rounded-lg p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600 cursor-pointer"
                            aria-label={t('ลบช่องข้อมูล', 'Remove field')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Field Panel */}
                <div className="space-y-3 rounded-xl border border-dashed border-navy-200 bg-navy-50/40 p-4">
                  <p className="text-xs font-bold text-navy-900">
                    {t('+ เพิ่มช่องกรอกข้อมูลใหม่ใน Template', '+ Add New Template Field')}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={fieldLabel}
                        onChange={(e) => setFieldLabel(e.target.value)}
                        placeholder={t('ชื่อหัวข้อ เช่น ผลลัพธ์เชิงคลินิกก่อน–หลัง', 'Field label')}
                        className={`${INPUT_CLASS} py-2 text-xs`}
                      />
                    </div>
                    <div>
                      <select
                        value={fieldType}
                        onChange={(e) => setFieldType(e.target.value as TemplateFieldType)}
                        className={`${SELECT_CLASS} w-full py-2 text-xs`}
                      >
                        <option value="text">{TEMPLATE_FIELD_TYPE_LABELS.text.th}</option>
                        <option value="textarea">{TEMPLATE_FIELD_TYPE_LABELS.textarea.th}</option>
                        <option value="date">{TEMPLATE_FIELD_TYPE_LABELS.date.th}</option>
                        <option value="select">{TEMPLATE_FIELD_TYPE_LABELS.select.th}</option>
                      </select>
                    </div>
                  </div>

                  {fieldType === 'select' && (
                    <input
                      type="text"
                      value={fieldOptionsText}
                      onChange={(e) => setFieldOptionsText(e.target.value)}
                      placeholder={t(
                        'ระบุตัวเลือก คั่นด้วยเครื่องหมายจุลภาค (,) เช่น คลินิก, บริการ, ดิจิทัล',
                        'Comma-separated options, e.g. Clinical, Service, Digital',
                      )}
                      className={`${INPUT_CLASS} py-2 text-xs`}
                    />
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={fieldHelp}
                      onChange={(e) => setFieldHelp(e.target.value)}
                      placeholder={t('คำอธิบายหรือคำแนะนำสำหรับช่องนี้ (ไม่บังคับ)', 'Helper guidance (optional)')}
                      className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                    />
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                      <input
                        type="checkbox"
                        checked={fieldRequired}
                        onChange={(e) => setFieldRequired(e.target.checked)}
                        className="h-4 w-4 rounded border-navy-300 text-navy-900"
                      />
                      <span>{t('จำเป็นต้องกรอก', 'Required')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddField}
                      className={BTN.darkSm}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t('เพิ่มช่องข้อมูล', 'Add Field')}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Template Documents Builder */}
              <section className="space-y-3 border-t border-navy-100 pt-5">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-navy-700" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-navy-950">
                      {t(
                        `2. เอกสารที่จำเป็นต้องแนบตาม Template (${templateDocs.length} ฉบับ)`,
                        `2. Required Document Attachments (${templateDocs.length})`,
                      )}
                    </h3>
                  </div>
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
                          className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-crimson-50 hover:text-crimson-600 cursor-pointer"
                          aria-label={t('ลบเอกสาร', 'Remove document')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 rounded-xl border border-dashed border-navy-200 bg-navy-50/40 p-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder={t(
                        'ชื่อเอกสาร เช่น หนังสือรับรองจากหัวหน้าแผนก',
                        'Document name',
                      )}
                      className={`${INPUT_CLASS} py-2 text-xs sm:col-span-2`}
                    />
                    <input
                      type="text"
                      value={docFormat}
                      onChange={(e) => setDocFormat(e.target.value)}
                      placeholder={t('รูปแบบไฟล์ เช่น PDF (ไม่เกิน 10 MB)', 'Format e.g. PDF')}
                      className={`${INPUT_CLASS} py-2 text-xs`}
                    />
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={docHelp}
                      onChange={(e) => setDocHelp(e.target.value)}
                      placeholder={t('คำแนะนำการเตรียมเอกสาร (ไม่บังคับ)', 'Preparation guidance (optional)')}
                      className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                    />
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                      <input
                        type="checkbox"
                        checked={docRequired}
                        onChange={(e) => setDocRequired(e.target.checked)}
                        className="h-4 w-4 rounded border-navy-300 text-navy-900"
                      />
                      <span>{t('บังคับแนบ', 'Required')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddDoc}
                      className={BTN.darkSm}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t('เพิ่มเอกสารแนบ', 'Add Document')}</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}
        </form>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 bg-slate-50/70 px-6 py-4">
          <p className="text-xs text-slate-500">
            {t(
              `Template: ${templateFields.length} ช่อง · ${templateDocs.length} เอกสาร`,
              `Template: ${templateFields.length} fields · ${templateDocs.length} docs`,
            )}
          </p>
          <div className="flex items-center gap-2">
            {activeTab === 'template' ? (
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={BTN.secondary}
              >
                {t('ย้อนกลับ', 'Back')}
              </button>
            ) : (
              <button type="button" onClick={onClose} className={BTN.secondary}>
                {t('ยกเลิก', 'Cancel')}
              </button>
            )}

            {activeTab === 'info' ? (
              <button
                type="button"
                onClick={() => {
                  if (!title.trim() || !organizer.trim()) {
                    setError(
                      t(
                        'กรุณากรอกชื่อเวทีประกวดและหน่วยงานผู้จัดให้ครบถ้วน',
                        'Please enter venue title and organizer.',
                      ),
                    );
                    return;
                  }
                  setError(null);
                  setActiveTab('template');
                }}
                className={BTN.primary}
              >
                <span>{t('ถัดไป', 'Next')}</span>
              </button>
            ) : (
              <button type="submit" form="admin-venue-form" className={BTN.primary}>
                <span>
                  {venue
                    ? t('บันทึกการเปลี่ยนแปลง', 'Save Changes')
                    : t('สร้างเวทีประกวด', 'Create Venue')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
