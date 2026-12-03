import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Info,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageBackBottom, PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  TeamMembersTableInput,
  createEmptyTeamMember,
} from '../components/ui/TeamMembersTableInput';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  extractAbstractFromFile,
  fetchAiStatus,
  type AiStatusResponse,
} from '../services/aiAbstractService';
import { downloadProjectDocument } from '../services/pdfDocumentService';
import type { TeamMemberDetail } from '../types/quality';
import {
  HOSPITAL_DEPARTMENTS,
  PROJECT_CATEGORIES,
  canUserEditAbstract,
  detectAbstractFileType,
  formatFileSize,
  formatVersionLabel,
  getNextStepVersionNumber,
} from '../utils/workflowEngine';

interface SelectedAbstractFile {
  fileName: string;
  fileType: 'PDF' | 'WORD';
  fileSizeBytes: number;
  blob?: File;
}

export function UserEditAbstractPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, saveOrSubmitAbstract } = useQuality();
  const { t } = useLanguage();

  const project = projects.find((p) => p.id === id);

  const [title, setTitle] = useState(project?.title ?? '');
  const [category, setCategory] = useState(project?.category ?? '');
  const [department, setDepartment] = useState(project?.department ?? '');
  const [memberDetails, setMemberDetails] = useState<TeamMemberDetail[]>(() => {
    if (project?.memberDetails && project.memberDetails.length > 0) {
      return project.memberDetails;
    }
    if (project?.members && project.members.length > 0) {
      return project.members.map((fullName) => ({
        fullName,
        employeeId: '',
        position: '',
        department: '',
      }));
    }
    return [createEmptyTeamMember()];
  });
  const [contactPhone, setContactPhone] = useState(project?.contactPhone ?? '');
  const [aiSummary, setAiSummary] = useState(project?.aiSummary ?? '');
  const [newFile, setNewFile] = useState<SelectedAbstractFile | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [aiConfirmed, setAiConfirmed] = useState(Boolean(project?.aiDataConfirmedAt));
  const [errorMsg, setErrorMsg] = useState('');

  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiMessage, setAiMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  useEffect(() => {
    void fetchAiStatus().then(setAiStatus);
  }, []);

  if (!project) {
    return (
      <div className="space-y-6">
        <PageBackTop />
        <div className={`${CARD_CLASS} p-8 text-center text-sm text-slate-600`}>
          {t('ไม่พบข้อมูลโครงการที่ต้องการแก้ไข', 'Project not found.')}
        </div>
        <PageBackBottom />
      </div>
    );
  }

  if (!canUserEditAbstract(project)) {
    return (
      <div className="space-y-6">
        <PageBackTop
          customTo={`/user/projects/${project.id}`}
          customLabel={t('ย้อนกลับไปรายละเอียดผลงาน', 'Back to Project Details')}
        />
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-6 text-sm text-amber-900">
          {t(
            `ไม่สามารถแก้ไขบทคัดย่อในสถานะปัจจุบันได้ (${project.status}) ระบบอนุญาตให้แก้ไขเฉพาะเมื่อสถานะเป็น Draft หรือ Abstract Revision Required เท่านั้น`,
            `Cannot edit abstract in current status (${project.status}). Editing is only allowed when status is Draft or Abstract Revision Required.`,
          )}
        </div>
        <PageBackBottom
          customTo={`/user/projects/${project.id}`}
          customLabel={t('ย้อนกลับไปรายละเอียดผลงาน', 'Back to Project Details')}
        />
      </div>
    );
  }

  const latestFeedback = [...project.comments].reverse().find((c) => c.step === 1);
  const existingFile = !removeExistingFile ? project.abstractFile : null;

  const runAiExtraction = async (file: File, force = false) => {
    setIsExtracting(true);
    setAiMessage(null);
    setAiConfirmed(false);

    const res = await extractAbstractFromFile(file, { force });
    setIsExtracting(false);

    if (!res.ok || !res.data) {
      setAiMessage({
        tone: 'warning',
        text:
          res.error ||
          t(
            'ไม่สามารถอ่านข้อมูลจากไฟล์ด้วย AI ได้ กรุณาตรวจสอบหรือแก้ไขข้อมูลด้วยตนเอง',
            'Could not extract fields with AI. Please review or edit manually.',
          ),
      });
      return;
    }

    const filledLabels: string[] = [];
    if (res.data.title) {
      setTitle(res.data.title);
      filledLabels.push(t('ชื่อโครงการ', 'Title'));
    }
    if (res.data.category) {
      setCategory(res.data.category);
      filledLabels.push(t('ประเภทผลงาน', 'Category'));
    }
    if (res.data.department) {
      setDepartment(res.data.department);
      filledLabels.push(t('หน่วยงาน', 'Department'));
    }
    if (res.data.contactPhone) {
      setContactPhone(res.data.contactPhone);
      filledLabels.push(t('เบอร์ติดต่อ', 'Phone'));
    }
    if (res.data.members.length > 0) {
      setMemberDetails(res.data.members);
      filledLabels.push(t(`สมาชิกทีม (${res.data.members.length} คน)`, `Members (${res.data.members.length})`));
    }
    if (res.data.summary) {
      setAiSummary(res.data.summary);
      filledLabels.push(t('บทสรุปโครงการ AI', 'AI Summary'));
    }

    if (filledLabels.length > 0) {
      const timing =
        typeof res.elapsedMs === 'number'
          ? ` (${res.source === 'rule-based' ? 'Rule-based' : res.source === 'cache' ? 'Cache' : res.source === 'hybrid' ? 'Hybrid AI' : 'AI'} · ${(res.elapsedMs / 1000).toFixed(2)}s)`
          : '';
      setAiMessage({
        tone: 'success',
        text: t(
          `อ่านไฟล์ใหม่และอัปเดตข้อมูลให้แล้ว${timing}: ${filledLabels.join(', ')}`,
          `Updated fields from the new file${timing}: ${filledLabels.join(', ')}`,
        ),
      });
    } else {
      setAiMessage({
        tone: 'warning',
        text: t(
          'AI อ่านไฟล์แล้วแต่ไม่พบข้อมูลโครงการที่ชัดเจน ข้อมูลเดิมยังคงอยู่',
          'AI read the file but found no clear project fields. Existing values were preserved.',
        ),
      });
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setAiMessage(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const detectedType = detectAbstractFileType(file.name);
    if (!detectedType) {
      setErrorMsg(
        t(
          'รองรับเฉพาะไฟล์เอกสาร .pdf, .docx หรือ .doc เท่านั้น',
          'Only .pdf, .docx, or .doc files are supported.',
        ),
      );
      return;
    }

    setRemoveExistingFile(false);
    setNewFile({
      fileName: file.name,
      fileType: detectedType,
      fileSizeBytes: file.size || 512000,
      blob: file,
    });

    void runAiExtraction(file);
  };

  const handleSubmit = (submitMode: 'draft' | 'submit') => {
    setErrorMsg('');
    if (submitMode === 'submit' && !aiConfirmed) {
      setErrorMsg(
        t(
          'กรุณาตรวจสอบข้อมูลและติ๊กยืนยันความถูกต้องของข้อมูลที่ AI ดึงมาก่อนส่งแผนงานใหม่',
          'Please review and check the confirmation box before resubmitting your plan.',
        ),
      );
      return;
    }
    const res = saveOrSubmitAbstract({
      projectId: project.id,
      title,
      category,
      department,
      members: memberDetails.map((m) => m.fullName.trim()).filter(Boolean),
      memberDetails,
      contactPhone,
      aiSummary,
      abstractFile: newFile,
      removeAbstractFile: removeExistingFile && !newFile,
      aiConfirmed: submitMode === 'submit' ? aiConfirmed : true,
      submitMode,
    });
    if (!res.ok) {
      setErrorMsg(res.error || t('ไม่สามารถบันทึกการแก้ไขได้', 'Unable to save changes.'));
      return;
    }
    navigate(`/user/projects/${project.id}`);
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy-200/70 pb-5">
        <div>
          <p className="font-mono text-xs font-bold text-crimson-600">{project.projectCode} · Step 1</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
            {t('แก้ไขบทคัดย่อและส่งใหม่', 'Edit & Resubmit Abstract')}
          </h1>
        </div>
        <StatusBadge status={project.status} />
      </div>

      {latestFeedback && (
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 text-sm text-rose-950">
          <p className="text-xs font-semibold text-rose-700">
            {t(
              `ข้อเสนอแนะล่าสุดจาก ${latestFeedback.authorName} (${latestFeedback.authorRole.toUpperCase()}):`,
              `Latest feedback from ${latestFeedback.authorName} (${latestFeedback.authorRole.toUpperCase()}):`,
            )}
          </p>
          <p className="mt-1 leading-relaxed">{latestFeedback.comment}</p>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit('submit');
        }}
        className={`space-y-6 ${CARD_CLASS} p-6 sm:p-8`}
      >
        {/* Step 1 File Upload (PDF / Word) with AI Extraction */}
        <div className="space-y-3 border-b border-navy-100 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="editAbstractFile" className="flex items-center gap-2 text-sm font-bold text-navy-950">
              <Sparkles className="h-4 w-4 text-crimson-600" aria-hidden="true" />
              <span>
                {t('ไฟล์เอกสารบทคัดย่อ (PDF / Word)', 'Abstract Document (PDF / Word)')}{' '}
                <span className="text-rose-600">*</span>
              </span>
            </label>
            {aiStatus && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  aiStatus.configured
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    aiStatus.configured ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {aiStatus.configured
                  ? t('AI พร้อมใช้งาน', 'AI Ready')
                  : t('รอตั้งค่า API Key (.env)', 'API Key Pending (.env)')}
              </span>
            )}
          </div>

          {existingFile && !newFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-200 bg-navy-50/70 p-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-950">
                    {existingFile.fileName}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {t('ไฟล์เดิม', 'Existing File')} · {existingFile.fileType} ·{' '}
                    {formatFileSize(existingFile.fileSizeBytes)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void downloadProjectDocument(project, existingFile, existingFile.fileType === 'PDF')
                  }
                  className={BTN.secondarySm}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('ดาวน์โหลด', 'Download')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRemoveExistingFile(true)}
                  className={BTN.dangerSm}
                >
                  {t('ลบไฟล์เดิม', 'Remove Existing')}
                </button>
              </div>
            </div>
          )}

          <label
            htmlFor="editAbstractFile"
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-navy-300 bg-navy-50/55 px-6 py-6 text-center transition-all duration-150 hover:border-crimson-600 hover:bg-crimson-50/35"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              {isExtracting ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <FileUp className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <p className="mt-2.5 text-sm font-bold text-navy-950">
              {isExtracting
                ? t('AI กำลังอ่านเอกสารฉบับใหม่...', 'AI is reading the new document...')
                : existingFile || newFile
                  ? t(
                      'อัปโหลดไฟล์บทคัดย่อฉบับใหม่แทนที่ (.pdf, .docx, .doc)',
                      'Upload new Abstract file to replace (.pdf, .docx, .doc)',
                    )
                  : t(
                      'คลิกเพื่อแนบไฟล์บทคัดย่อ (.pdf, .docx, .doc)',
                      'Click to attach Abstract file (.pdf, .docx, .doc)',
                    )}
            </p>
            <input
              id="editAbstractFile"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              disabled={isExtracting}
              className="sr-only"
            />
          </label>

          {newFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{newFile.fileName}</p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {t('ไฟล์ใหม่', 'New File')} · {newFile.fileType} ·{' '}
                    {formatFileSize(newFile.fileSizeBytes)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {newFile.blob && (
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={() => {
                      if (newFile.blob) void runAiExtraction(newFile.blob, true);
                    }}
                    className={BTN.secondarySm}
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isExtracting ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{t('ให้ AI อ่านใหม่', 'Re-extract with AI')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNewFile(null);
                    setAiMessage(null);
                  }}
                  className={BTN.dangerSm}
                >
                  {t('ยกเลิกไฟล์ใหม่', 'Cancel New File')}
                </button>
              </div>
            </div>
          )}

          {aiMessage && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                aiMessage.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                  : 'border-amber-200 bg-amber-50/80 text-amber-900'
              }`}
            >
              {aiMessage.tone === 'success' ? (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              )}
              <span>{aiMessage.text}</span>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="editTitle" className="block text-sm font-medium text-slate-800">
            {t('ชื่อผลงาน / โครงการ', 'Project Title')} <span className="text-rose-600">*</span>
          </label>
          <input
            id="editTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`mt-1.5 ${INPUT_CLASS}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="editCategory" className="block text-sm font-medium text-slate-800">
              {t('ประเภทผลงาน', 'Category')} <span className="text-rose-600">*</span>
            </label>
            <select
              id="editCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`mt-1.5 block h-[42px] w-full ${SELECT_CLASS}`}
            >
              <option value="">{t('เลือกประเภทผลงาน...', 'Select category...')}</option>
              {(category && !PROJECT_CATEGORIES.includes(category as (typeof PROJECT_CATEGORIES)[number])
                ? [category, ...PROJECT_CATEGORIES]
                : PROJECT_CATEGORIES
              ).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="editDept" className="block text-sm font-medium text-slate-800">
              {t('หน่วยงาน / หอผู้ป่วย', 'Department / Ward')} <span className="text-rose-600">*</span>
            </label>
            <select
              id="editDept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={`mt-1.5 block h-[42px] w-full ${SELECT_CLASS}`}
            >
              <option value="">{t('เลือกหน่วยงาน / แผนก...', 'Select department...')}</option>
              {(department && !HOSPITAL_DEPARTMENTS.includes(department)
                ? [department, ...HOSPITAL_DEPARTMENTS]
                : HOSPITAL_DEPARTMENTS
              ).map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="editPhone" className="block text-sm font-medium text-slate-800">
            {t('เบอร์ติดต่อ', 'Contact Phone')}
          </label>
          <input
            id="editPhone"
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className={`mt-1.5 ${INPUT_CLASS}`}
          />
        </div>

        <TeamMembersTableInput members={memberDetails} onChange={setMemberDetails} />

        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="editAiSummary"
              className="flex items-center gap-1.5 text-sm font-semibold text-navy-950"
            >
              <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>{t('บทสรุปเนื้อหาโครงการแบบสั้น (AI Summary)', 'Short AI Project Summary')}</span>
            </label>
            <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
              {t(
                `ไฟล์ใหม่จะบันทึกเป็น ${formatVersionLabel(1, getNextStepVersionNumber(project, 1), project.cycleNumber ?? 1)}`,
                `New upload saves as ${formatVersionLabel(1, getNextStepVersionNumber(project, 1), project.cycleNumber ?? 1)}`,
              )}
            </span>
          </div>
          <textarea
            id="editAiSummary"
            rows={3}
            value={aiSummary}
            onChange={(e) => setAiSummary(e.target.value)}
            className={`${INPUT_CLASS} bg-white leading-relaxed`}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-navy-200 bg-navy-50/60 p-4 transition-colors hover:border-navy-400">
          <input
            type="checkbox"
            checked={aiConfirmed}
            onChange={(e) => setAiConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-navy-900"
          />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-bold text-navy-950">
              {t(
                'ยืนยันความถูกต้องของข้อมูลและบทสรุปโครงการก่อนส่งกลับเข้าสู่กระบวนการตรวจสอบ',
                'Confirm Accuracy of Project Data & AI Summary Before Resubmitting',
              )}{' '}
              <span className="text-rose-600">*</span>
            </p>
            <p className="mt-0.5 text-slate-600">
              {t(
                'ข้าพเจ้าตรวจสอบข้อมูลและข้อเสนอแนะเรียบร้อยแล้ว ยืนยันการส่งแผนงานเข้าสู่กระบวนการตรวจสอบอีกครั้ง',
                'I have verified the updated fields and feedback and confirm resubmission.',
              )}
            </p>
          </div>
        </label>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => navigate('/user/dashboard')}
            data-testid="page-back-bottom"
            className={BTN.secondaryLg}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('ย้อนกลับไปแดชบอร์ดผู้ส่งผลงาน', 'Back to Submitter Dashboard')}</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleSubmit('draft')}
              className={BTN.secondaryLg}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{t('บันทึกแบบร่าง', 'Save Draft')}</span>
            </button>
            <button type="submit" className={BTN.primaryLg} disabled={isExtracting}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{t('ส่งบทคัดย่ออีกครั้ง', 'Resubmit Abstract')}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
