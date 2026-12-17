import {
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Globe,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  loadContestVenues,
  saveContestVenues,
  type ContestVenue,
  type VenueScope,
} from '../utils/contestVenues';
import { formatThaiDateTime } from '../utils/workflowEngine';

type VenueFilter = 'all' | VenueScope;

interface DocDraftItem {
  name: string;
  format: string;
}

interface VenueFormState {
  id: string;
  scope: VenueScope;
  title: string;
  organizerTh: string;
  descriptionTh: string;
  openDateTh: string;
  closeDateTh: string;
  eligibilityNoteTh: string;
  requiredFields: string[];
  requiredDocs: DocDraftItem[];
  active: boolean;
}

function parseDocString(raw: string): DocDraftItem {
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    return { name: match[1].trim(), format: match[2].trim() };
  }
  return { name: raw.trim(), format: '' };
}

function formatDocItem(item: DocDraftItem): string {
  const n = item.name.trim();
  const f = item.format.trim();
  return f ? `${n} (${f})` : n;
}

function emptyFormState(): VenueFormState {
  return {
    id: '',
    scope: 'internal',
    title: '',
    organizerTh: '',
    descriptionTh: '',
    openDateTh: '',
    closeDateTh: '',
    eligibilityNoteTh: 'สำหรับโครงการ Closed ที่ผ่านเกณฑ์ประเมิน 2 ใน 3 (Simple / Innovative)',
    requiredFields: [
      'บทคัดย่อโครงการ (Abstract)',
      'ตัวชี้วัดผลลัพธ์ก่อน–หลัง (KPI)',
    ],
    requiredDocs: [
      { name: 'แบบฟอร์มเสนอผลงานนวัตกรรม', format: 'PDF' },
      { name: 'สไลด์นำเสนอ', format: 'PDF' },
    ],
    active: true,
  };
}

export function AdminContestVenuesPage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { projects } = useQuality();

  const [venues, setVenues] = useState<ContestVenue[]>(() => loadContestVenues());
  const [scopeFilter, setScopeFilter] = useState<VenueFilter>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<VenueFormState>(emptyFormState);
  const [newFieldInput, setNewFieldInput] = useState('');
  const [newDocNameInput, setNewDocNameInput] = useState('');
  const [newDocFormatInput, setNewDocFormatInput] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const updateVenues = (next: ContestVenue[]) => {
    setVenues(next);
    saveContestVenues(next);
  };

  const internalCount = useMemo(
    () => venues.filter((v) => v.scope === 'internal').length,
    [venues],
  );
  const externalCount = useMemo(
    () => venues.filter((v) => v.scope === 'external').length,
    [venues],
  );
  const openCount = useMemo(() => venues.filter((v) => v.active).length, [venues]);

  const filteredVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return venues.filter((v) => {
      if (scopeFilter !== 'all' && v.scope !== scopeFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.organizerTh.toLowerCase().includes(q) ||
        v.organizerEn.toLowerCase().includes(q) ||
        v.descriptionTh.toLowerCase().includes(q)
      );
    });
  }, [venues, scopeFilter, search]);

  const contestSubmittedProjects = useMemo(
    () =>
      projects
        .filter((p) => Boolean(p.contestEntry?.submitted))
        .sort(
          (a, b) =>
            new Date(b.contestEntry?.submittedAt ?? b.updatedAt).getTime() -
            new Date(a.contestEntry?.submittedAt ?? a.updatedAt).getTime(),
        ),
    [projects],
  );

  const openCreateModal = () => {
    setForm(emptyFormState());
    setNewFieldInput('');
    setNewDocNameInput('');
    setNewDocFormatInput('');
    setModalOpen(true);
    setNotice(null);
  };

  const openEditModal = (venue: ContestVenue) => {
    setForm({
      id: venue.id,
      scope: venue.scope,
      title: venue.title,
      organizerTh: venue.organizerTh,
      descriptionTh: venue.descriptionTh,
      openDateTh: venue.openDateTh,
      closeDateTh: venue.closeDateTh,
      eligibilityNoteTh: venue.eligibilityNoteTh,
      requiredFields: [...venue.requiredFieldsTh],
      requiredDocs: venue.requiredDocsTh.map(parseDocString),
      active: venue.active,
    });
    setNewFieldInput('');
    setNewDocNameInput('');
    setNewDocFormatInput('');
    setModalOpen(true);
    setNotice(null);
  };

  const handleSaveVenue = (e: FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    const organizer = form.organizerTh.trim();
    if (!title || !organizer) {
      setNotice({
        type: 'err',
        text: t('กรุณาระบุชื่อเวทีประกวดและหน่วยงานผู้จัด', 'Please enter venue title and organizer.'),
      });
      return;
    }

    const fields = form.requiredFields.map((s) => s.trim()).filter(Boolean);
    const docs = form.requiredDocs
      .filter((d) => d.name.trim())
      .map(formatDocItem);

    const now = new Date().toISOString();

    if (form.id) {
      const next = venues.map((v) =>
        v.id === form.id
          ? {
              ...v,
              scope: form.scope,
              title,
              organizerTh: organizer,
              organizerEn: organizer,
              descriptionTh: form.descriptionTh.trim(),
              descriptionEn: form.descriptionTh.trim(),
              openDateTh: form.openDateTh.trim() || '-',
              openDateEn: form.openDateTh.trim() || '-',
              closeDateTh: form.closeDateTh.trim() || '-',
              closeDateEn: form.closeDateTh.trim() || '-',
              eligibilityNoteTh: form.eligibilityNoteTh.trim() || '-',
              eligibilityNoteEn: form.eligibilityNoteTh.trim() || '-',
              requiredFieldsTh: fields,
              requiredFieldsEn: fields,
              requiredDocsTh: docs,
              requiredDocsEn: docs,
              active: form.active,
              updatedAt: now,
            }
          : v,
      );
      updateVenues(next);
      setNotice({
        type: 'ok',
        text: t(`อัปเดตเวที "${title}" เรียบร้อยแล้ว`, `Updated "${title}".`),
      });
    } else {
      const newVenue: ContestVenue = {
        id: `venue-${Date.now()}`,
        scope: form.scope,
        title,
        organizerTh: organizer,
        organizerEn: organizer,
        descriptionTh: form.descriptionTh.trim(),
        descriptionEn: form.descriptionTh.trim(),
        openDateTh: form.openDateTh.trim() || '-',
        openDateEn: form.openDateTh.trim() || '-',
        closeDateTh: form.closeDateTh.trim() || '-',
        closeDateEn: form.closeDateTh.trim() || '-',
        eligibilityNoteTh: form.eligibilityNoteTh.trim() || '-',
        eligibilityNoteEn: form.eligibilityNoteTh.trim() || '-',
        requiredFieldsTh: fields,
        requiredFieldsEn: fields,
        requiredDocsTh: docs,
        requiredDocsEn: docs,
        active: form.active,
        updatedAt: now,
      };
      updateVenues([newVenue, ...venues]);
      setNotice({
        type: 'ok',
        text: t(`เพิ่มเวทีประกวด "${title}" เรียบร้อยแล้ว`, `Added "${title}".`),
      });
    }
    setModalOpen(false);
  };

  const handleToggleActive = (venue: ContestVenue) => {
    const next = venues.map((v) =>
      v.id === venue.id ? { ...v, active: !v.active, updatedAt: new Date().toISOString() } : v,
    );
    updateVenues(next);
    setNotice({
      type: 'ok',
      text: !venue.active
        ? t(`เปิดรับผลงานสำหรับ "${venue.title}" แล้ว`, `Opened "${venue.title}".`)
        : t(`ปิดรับชั่วคราวสำหรับ "${venue.title}" แล้ว`, `Closed "${venue.title}".`),
    });
  };

  const handleDeleteVenue = (id: string) => {
    const target = venues.find((v) => v.id === id);
    updateVenues(venues.filter((v) => v.id !== id));
    setConfirmDeleteId(null);
    if (target) {
      setNotice({
        type: 'ok',
        text: t(`ลบเวที "${target.title}" เรียบร้อยแล้ว`, `Deleted "${target.title}".`),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-navy-200/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-crimson-600">
            {t('ผู้ดูแลระบบ (Admin)', 'Administrator (Admin)')} ·{' '}
            {t(`เปิดรับ ${openCount}/${venues.length} เวที`, `${openCount}/${venues.length} Open`)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('จัดการเวทีประกวดผลงานนวัตกรรม', 'Manage Contest Venues')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'เพิ่ม แก้ไข เปิด/ปิดรับสมัคร และกำหนดรายการเอกสาร Template ของเวทีประกวดทั้งภายในและภายนอก',
              'Create, edit, open/close, and configure template requirements for internal and external contest venues.',
            )}
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className={BTN.primary}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('เพิ่มเวทีประกวดใหม่', 'Add Venue')}</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-crimson-200 bg-crimson-50 text-crimson-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
          >
            {t('ปิด', 'Dismiss')}
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 self-start rounded-2xl border border-navy-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(9,24,48,0.03)]">
          <button
            type="button"
            onClick={() => setScopeFilter('all')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <span>{t(`ทั้งหมด (${venues.length})`, `All (${venues.length})`)}</span>
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter('internal')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'internal'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(`ภายใน (${internalCount})`, `Internal (${internalCount})`)}</span>
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter('external')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              scopeFilter === 'external'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-navy-50 hover:text-navy-950'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(`ภายนอก (${externalCount})`, `External (${externalCount})`)}</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ค้นหาชื่อเวที หรือหน่วยงานผู้จัด...', 'Search venue or organizer...')}
            className={`${INPUT_CLASS} py-2 pl-8.5 text-xs`}
          />
        </div>
      </div>

      {/* 2-Column Venue Management Grid */}
      {filteredVenues.length === 0 ? (
        <div className={`${CARD_CLASS} p-10 text-center text-sm text-slate-500`}>
          {t('ไม่พบเวทีประกวดที่ตรงกับเงื่อนไขการค้นหา', 'No contest venues match your filter.')}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredVenues.map((venue) => {
            const isInternal = venue.scope === 'internal';
            return (
              <div
                key={venue.id}
                className={`flex flex-col justify-between rounded-2xl border border-navy-200/80 bg-white p-5 transition-colors hover:border-navy-300 ${
                  !venue.active ? 'opacity-70' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs">
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          isInternal
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isInternal
                          ? t('ภายใน', 'Internal')
                          : t('ภายนอก', 'External')}
                      </span>
                      <span className="truncate text-slate-500">
                        {t(venue.organizerTh, venue.organizerEn)}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        venue.active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {venue.active ? t('เปิดรับ', 'Open') : t('ปิดรับ', 'Closed')}
                    </span>
                  </div>

                  <h2 className="mt-3 text-base font-bold text-navy-950">
                    {venue.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {t(venue.descriptionTh, venue.descriptionEn)}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>
                        {t(venue.openDateTh, venue.openDateEn)} –{' '}
                        {t(venue.closeDateTh, venue.closeDateEn)}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>
                        {t(
                          `ข้อมูล ${venue.requiredFieldsTh.length} · เอกสาร ${venue.requiredDocsTh.length}`,
                          `${venue.requiredFieldsEn.length} fields · ${venue.requiredDocsEn.length} docs`,
                        )}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Admin Actions Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(venue)}
                    className={BTN.secondarySm}
                  >
                    {venue.active
                      ? t('ปิดรับชั่วคราว', 'Pause')
                      : t('เปิดรับผลงาน', 'Activate')}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(venue)}
                      className={BTN.secondarySm}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('แก้ไข', 'Edit')}</span>
                    </button>

                    {confirmDeleteId === venue.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteVenue(venue.id)}
                          className={BTN.dangerSm}
                        >
                          {t('ยืนยันลบ', 'Confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className={BTN.secondarySm}
                        >
                          {t('ยกเลิก', 'Cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(venue.id)}
                        className={BTN.dangerSm}
                        aria-label={t(`ลบ ${venue.title}`, `Delete ${venue.title}`)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Contest Submissions Overview */}
      <div className={`${CARD_CLASS} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-navy-950">
              {t('ผลงานที่ส่งเข้าประกวดในระบบ', 'Projects Submitted to Contests')}
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
            {contestSubmittedProjects.length}
          </span>
        </div>

        {contestSubmittedProjects.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            {t('ยังไม่มีโครงการที่ยืนยันส่งเข้าประกวด', 'No projects submitted to contests yet.')}
          </p>
        ) : (
          <div className="mt-3 divide-y divide-navy-100">
            {contestSubmittedProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-navy-100 px-2 py-0.5 font-mono text-[11px] font-bold text-navy-800">
                      {project.projectCode}
                    </span>
                    <span className="truncate text-xs font-semibold text-navy-950">
                      {project.title}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {project.department} · {t('ส่งโดย', 'By')}{' '}
                    {project.contestEntry?.submittedByName} ·{' '}
                    {project.contestEntry?.submittedAt
                      ? formatThaiDateTime(project.contestEntry.submittedAt, lang)
                      : ''}
                    {project.contestEntry?.note ? ` · ${project.contestEntry.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/projects/${project.id}`)}
                  className={BTN.secondarySm}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ดูโครงการ', 'View')}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Venue Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-venue-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-navy-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4">
              <h2 id="admin-venue-modal-title" className="text-base font-bold text-navy-950">
                {form.id
                  ? t('แก้ไขเวทีประกวด', 'Edit Contest Venue')
                  : t('เพิ่มเวทีประกวดใหม่', 'Add New Contest Venue')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVenue} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('ชื่อเวทีประกวด *', 'Venue Title *')}
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="BPK Hospital Innovation Award 2026"
                    className={`${INPUT_CLASS} mt-1.5`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('ประเภทเวที', 'Scope')}
                  </label>
                  <select
                    value={form.scope}
                    onChange={(e) => setForm({ ...form, scope: e.target.value as VenueScope })}
                    className={`${SELECT_CLASS} mt-1.5 w-full`}
                  >
                    <option value="internal">{t('ภายใน', 'Internal')}</option>
                    <option value="external">{t('ภายนอก', 'External')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หน่วยงานผู้จัด *', 'Organizer *')}
                </label>
                <input
                  type="text"
                  value={form.organizerTh}
                  onChange={(e) => setForm({ ...form, organizerTh: e.target.value })}
                  placeholder={t('เช่น ศูนย์บริหารนวัตกรรมและคุณภาพ...', 'e.g. Quality Center')}
                  className={`${INPUT_CLASS} mt-1.5`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('รายละเอียดเวทีประกวด', 'Description')}
                </label>
                <textarea
                  rows={3}
                  value={form.descriptionTh}
                  onChange={(e) => setForm({ ...form, descriptionTh: e.target.value })}
                  className={`${INPUT_CLASS} mt-1.5 resize-y`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('วันเปิดรับผลงาน', 'Open Date')}
                  </label>
                  <input
                    type="text"
                    value={form.openDateTh}
                    onChange={(e) => setForm({ ...form, openDateTh: e.target.value })}
                    placeholder="1 ก.พ. 2569"
                    className={`${INPUT_CLASS} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {t('วันปิดรับผลงาน', 'Close Date')}
                  </label>
                  <input
                    type="text"
                    value={form.closeDateTh}
                    onChange={(e) => setForm({ ...form, closeDateTh: e.target.value })}
                    placeholder="31 มี.ค. 2569"
                    className={`${INPUT_CLASS} mt-1.5`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900">
                  {t('หมายเหตุคุณสมบัติผู้ส่ง', 'Eligibility Note')}
                </label>
                <input
                  type="text"
                  value={form.eligibilityNoteTh}
                  onChange={(e) => setForm({ ...form, eligibilityNoteTh: e.target.value })}
                  className={`${INPUT_CLASS} mt-1.5`}
                />
              </div>

              {/* 2. ข้อมูลที่ต้องเตรียม */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-navy-900">
                  {t(
                    `2. ข้อมูลที่ต้องเตรียม (${form.requiredFields.length} รายการ)`,
                    `2. Required Information (${form.requiredFields.length})`,
                  )}
                </p>

                {form.requiredFields.length > 0 && (
                  <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {form.requiredFields.map((field, idx) => (
                      <div
                        key={`${field}-${idx}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <span className="font-medium text-navy-950">{field}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              requiredFields: form.requiredFields.filter((_, i) => i !== idx),
                            })
                          }
                          className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-crimson-50 hover:text-crimson-600 cursor-pointer"
                          aria-label={t('ลบรายการ', 'Remove item')}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newFieldInput}
                    onChange={(e) => setNewFieldInput(e.target.value)}
                    placeholder={t(
                      'ชื่อข้อมูลที่ต้องเตรียม เช่น บทคัดย่อโครงการ (Abstract)',
                      'Field name e.g. Project Abstract',
                    )}
                    className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newFieldInput.trim();
                      if (!trimmed) return;
                      setForm({
                        ...form,
                        requiredFields: [...form.requiredFields, trimmed],
                      });
                      setNewFieldInput('');
                    }}
                    className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('เพิ่มข้อมูล', 'Add Field')}</span>
                  </button>
                </div>
              </div>

              {/* 3. Template เอกสารที่ต้องแนบ */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-navy-900">
                  {t(
                    `3. Template เอกสารที่ต้องแนบ (${form.requiredDocs.length} ฉบับ)`,
                    `3. Required Document Templates (${form.requiredDocs.length})`,
                  )}
                </p>

                {form.requiredDocs.length > 0 && (
                  <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {form.requiredDocs.map((doc, idx) => (
                      <div
                        key={`${doc.name}-${idx}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="font-semibold text-navy-950">{doc.name}</span>
                          {doc.format && (
                            <span className="text-slate-400">
                              {t('รูปแบบ:', 'Format:')} {doc.format}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              requiredDocs: form.requiredDocs.filter((_, i) => i !== idx),
                            })
                          }
                          className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-crimson-50 hover:text-crimson-600 cursor-pointer"
                          aria-label={t('ลบเอกสารแนบ', 'Remove document')}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newDocNameInput}
                    onChange={(e) => setNewDocNameInput(e.target.value)}
                    placeholder={t(
                      'ชื่อเอกสารที่ต้องแนบ เช่น แบบฟอร์มรับรองจากหัวหน้าแผนก',
                      'Document name e.g. Department Head Endorsement',
                    )}
                    className={`${INPUT_CLASS} flex-1 py-2 text-xs`}
                  />
                  <input
                    type="text"
                    value={newDocFormatInput}
                    onChange={(e) => setNewDocFormatInput(e.target.value)}
                    placeholder={t('รูปแบบไฟล์ เช่น PDF', 'Format e.g. PDF')}
                    className={`${INPUT_CLASS} py-2 text-xs sm:w-44`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const docName = newDocNameInput.trim();
                      if (!docName) return;
                      setForm({
                        ...form,
                        requiredDocs: [
                          ...form.requiredDocs,
                          { name: docName, format: newDocFormatInput.trim() },
                        ],
                      });
                      setNewDocNameInput('');
                      setNewDocFormatInput('');
                    }}
                    className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('เพิ่มเอกสารแนบ', 'Add Document')}</span>
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 rounded border-navy-300 text-blue-600 focus:ring-blue-500"
                />
                <span>{t('เปิดรับผลงานบนหน้าผู้ส่งผลงานทันที', 'Publish & open for submissions')}</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-navy-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={BTN.secondary}
                >
                  {t('ยกเลิก', 'Cancel')}
                </button>
                <button type="submit" className={BTN.primary}>
                  <span>{form.id ? t('บันทึกการแก้ไข', 'Save Changes') : t('สร้างเวทีประกวด', 'Create Venue')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
