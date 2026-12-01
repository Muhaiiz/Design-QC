import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Info,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import {
  TeamMembersTableInput,
  createEmptyTeamMember,
} from '../components/ui/TeamMembersTableInput';
import { BTN, CARD_CLASS, INPUT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  extractAbstractFromFile,
  fetchAiStatus,
  type AiStatusResponse,
} from '../services/aiAbstractService';
import type { TeamMemberDetail } from '../types/quality';
import {
  detectAbstractFileType,
  formatFileSize,
} from '../utils/workflowEngine';

interface SelectedAbstractFile {
  fileName: string;
  fileType: 'PDF' | 'WORD';
  fileSizeBytes: number;
  blob?: File;
}

export function UserSubmitAbstractPage() {
  const navigate = useNavigate();
  const { saveOrSubmitAbstract } = useQuality();
  const { t } = useLanguage();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [department, setDepartment] = useState('');
  const [projectLeader, setProjectLeader] = useState('');
  const [memberDetails, setMemberDetails] = useState<TeamMemberDetail[]>([
    createEmptyTeamMember(),
  ]);
  const [contactPhone, setContactPhone] = useState('');
  const [objectives, setObjectives] = useState('');
  const [expectedOutcomes, setExpectedOutcomes] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState<SelectedAbstractFile | null>(null);
  const [aiConfirmed, setAiConfirmed] = useState(false);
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
            'ไม่สามารถอ่านข้อมูลจากไฟล์ด้วย AI ได้ กรุณากรอกข้อมูลด้วยตนเอง',
            'Could not extract fields with AI. Please fill in the form manually.',
          ),
      });
      return;
    }

    const filledLabels: string[] = [];
    setTitle(res.data.title || '');
    if (res.data.title) {
      filledLabels.push(t('ชื่อโครงการ', 'Title'));
    }
    setCategory(res.data.category || '');
    if (res.data.category) {
      filledLabels.push(t('ประเภทผลงาน', 'Category'));
    }
    setDepartment(res.data.department || '');
    if (res.data.department) {
      filledLabels.push(t('หน่วยงาน / แผนก', 'Department'));
    }
    setProjectLeader(res.data.projectLeader || '');
    if (res.data.projectLeader) {
      filledLabels.push(t('ชื่อผู้รับผิดชอบโครงการ', 'Project Leader'));
    }
    setContactPhone(res.data.contactPhone || '');
    if (res.data.contactPhone) {
      filledLabels.push(t('เบอร์ติดต่อ', 'Phone'));
    }
    if (res.data.members.length > 0) {
      setMemberDetails(res.data.members);
      filledLabels.push(t(`สมาชิกโครงการ (${res.data.members.length} คน)`, `Members (${res.data.members.length})`));
    } else {
      setMemberDetails([createEmptyTeamMember()]);
    }
    setObjectives(res.data.objectives || '');
    if (res.data.objectives) {
      filledLabels.push(t('วัตถุประสงค์', 'Objectives'));
    }
    setExpectedOutcomes(res.data.expectedOutcomes || '');
    if (res.data.expectedOutcomes) {
      filledLabels.push(t('ผลที่คาดว่าจะได้รับ', 'Expected Outcomes'));
    }
    setAiSummary(res.data.summary || '');
    if (res.data.summary) {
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
          `อ่านไฟล์และกรอกข้อมูลให้แล้ว${timing}: ${filledLabels.join(', ')} — กรุณาตรวจสอบความถูกต้องก่อนส่ง`,
          `Auto-filled${timing}: ${filledLabels.join(', ')} — please review before submitting.`,
        ),
      });
    } else {
      setAiMessage({
        tone: 'warning',
        text: t(
          'AI อ่านไฟล์แล้วแต่ไม่พบข้อมูลโครงการที่ชัดเจน กรุณากรอกข้อมูลในฟอร์มด้านล่างด้วยตนเอง',
          'AI read the file but could not detect project fields. Please fill them in manually.',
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
      setSelectedFile(null);
      setErrorMsg(
        t(
          'รองรับเฉพาะไฟล์เอกสาร .pdf, .docx หรือ .doc เท่านั้น',
          'Only .pdf, .docx, or .doc files are supported.',
        ),
      );
      return;
    }

    setSelectedFile({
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
          'กรุณาตรวจสอบข้อมูลและติ๊กยืนยันความถูกต้องของข้อมูลที่ AI ดึงมาก่อนยืนยันการส่งแผนงาน',
          'Please review and check the confirmation box before submitting your plan.',
        ),
      );
      return;
    }
    const result = saveOrSubmitAbstract({
      title,
      category,
      department,
      projectLeader,
      members: memberDetails.map((m) => m.fullName.trim()).filter(Boolean),
      memberDetails,
      contactPhone,
      objectives,
      expectedOutcomes,
      aiSummary,
      abstractFile: selectedFile,
      aiConfirmed: submitMode === 'submit' ? aiConfirmed : true,
      submitMode,
    });

    if (!result.ok || !result.data) {
      setErrorMsg(result.error || t('ไม่สามารถบันทึกข้อมูลได้', 'Unable to save project data.'));
      return;
    }

    navigate(`/user/projects/${result.data.id}`);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          {t('Step 1: Plan · วางแผนและส่งบทคัดย่อ', 'Step 1: Plan · Planning & Abstract Submission')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('ส่งบทคัดย่อโครงการพัฒนาคุณภาพ (Abstract)', 'Submit Quality Improvement Abstract')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'อัปโหลดไฟล์เอกสารบทคัดย่อ (.pdf หรือ .docx/.doc) เพื่อให้ AI ช่วยอ่านและกรอกข้อมูลโครงการให้อัตโนมัติ จากนั้นตรวจสอบความถูกต้องก่อนส่งให้ Admin พิจารณา',
            'Upload your abstract document (.pdf or .docx/.doc) to let AI auto-fill the project details, then review and submit for Admin screening.',
          )}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-sm text-rose-900"
        >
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
        {/* Step 1: Upload File First for AI Auto-Fill */}
        <div className="space-y-3 border-b border-navy-100 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="abstractFileInput" className="flex items-center gap-2 text-sm font-bold text-navy-950">
              <Sparkles className="h-4 w-4 text-crimson-600" aria-hidden="true" />
              <span>
                {t(
                  'อัปโหลดไฟล์เอกสารบทคัดย่อ (PDF / Word) เพื่อให้ AI กรอกข้อมูลอัตโนมัติ',
                  'Upload Abstract Document (PDF / Word) for AI Auto-Fill',
                )}{' '}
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

          <label
            htmlFor="abstractFileInput"
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-navy-300 bg-navy-50/55 px-6 py-7 text-center transition-all duration-150 hover:border-crimson-600 hover:bg-crimson-50/35"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
              {isExtracting ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <FileUp className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <p className="mt-3 text-sm font-bold text-navy-950">
              {isExtracting
                ? t('AI กำลังอ่านเอกสารและดึงข้อมูล...', 'AI is reading the document and extracting fields...')
                : t('คลิกเพื่ออัปโหลดไฟล์เอกสารบทคัดย่อ (.pdf, .docx, .doc)', 'Click to upload abstract document (.pdf, .docx, .doc)')}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {t(
                'รองรับไฟล์ PDF และ Microsoft Word (.docx / .doc) เมื่ออัปโหลดแล้วระบบจะอ่านและเติมข้อมูลลงในฟอร์มให้อัตโนมัติ',
                'Supports PDF and Microsoft Word (.docx / .doc). Uploaded files will be analyzed automatically to populate the form below.',
              )}
            </p>
            <input
              id="abstractFileInput"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              disabled={isExtracting}
              className="sr-only"
            />
          </label>

          {selectedFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {selectedFile.fileName}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {selectedFile.fileType} · {formatFileSize(selectedFile.fileSizeBytes)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {selectedFile.blob && (
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={() => {
                      if (selectedFile.blob) void runAiExtraction(selectedFile.blob, true);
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
                    setSelectedFile(null);
                    setAiMessage(null);
                  }}
                  className={BTN.dangerSm}
                >
                  {t('ลบไฟล์แนบ', 'Remove File')}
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

        {/* Project Fields (Auto-filled by AI, Editable by User) */}
        <div>
          <label htmlFor="projTitle" className="block text-sm font-medium text-slate-800">
            {t('ชื่อโครงการ', 'Project Title')} <span className="text-rose-600">*</span>
          </label>
          <input
            id="projTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t(
              'เช่น โครงการลดระยะเวลารอคอยรับยาผู้ป่วยนอก',
              'e.g., Reducing Outpatient Pharmacy Waiting Time',
            )}
            className={`mt-1.5 ${INPUT_CLASS}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="projCategory" className="block text-sm font-medium text-slate-800">
              {t('ประเภทผลงาน', 'Category')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="projCategory"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={t('เช่น CQI, Kaizen, Lean, Innovation, R2R', 'e.g., CQI, Kaizen, Lean, Innovation, R2R')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          <div>
            <label htmlFor="projDepartment" className="block text-sm font-medium text-slate-800">
              {t('หน่วยงาน / แผนก', 'Department')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="projDepartment"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder={t('เช่น กลุ่มงานกายภาพบำบัด, แผนกผู้ป่วยนอก (OPD)', 'e.g., Physical Therapy, Outpatient Dept (OPD)')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="projLeader" className="block text-sm font-medium text-slate-800">
              {t('ชื่อผู้รับผิดชอบโครงการ', 'Project Leader')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="projLeader"
              type="text"
              value={projectLeader}
              onChange={(e) => setProjectLeader(e.target.value)}
              placeholder={t('เช่น นางสาวสมหญิง ใจดี', 'e.g., Somying Jaidee')}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>

          <div>
            <label htmlFor="projPhone" className="block text-sm font-medium text-slate-800">
              {t('เบอร์ติดต่อ', 'Contact Phone')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="projPhone"
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder={t(
                '081-234-5678 หรือเบอร์ภายใน 4 หลัก',
                '081-234-5678 or 4-digit internal ext.',
              )}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>
        </div>

        <TeamMembersTableInput members={memberDetails} onChange={setMemberDetails} />

        <div>
          <label htmlFor="projObjectives" className="block text-sm font-medium text-slate-800">
            {t('วัตถุประสงค์', 'Objectives')}
          </label>
          <textarea
            id="projObjectives"
            rows={3}
            value={objectives}
            onChange={(e) => setObjectives(e.target.value)}
            placeholder={t(
              'ระบุวัตถุประสงค์ของโครงการ เช่น เพื่อลดระยะเวลารอคอยรับยาผู้ป่วยนอกลงร้อยละ 30',
              'Specify the project objectives...',
            )}
            className={`mt-1.5 ${INPUT_CLASS} leading-relaxed`}
          />
        </div>

        <div>
          <label htmlFor="projExpectedOutcomes" className="block text-sm font-medium text-slate-800">
            {t('ผลที่คาดว่าจะได้รับ', 'Expected Outcomes')}
          </label>
          <textarea
            id="projExpectedOutcomes"
            rows={3}
            value={expectedOutcomes}
            onChange={(e) => setExpectedOutcomes(e.target.value)}
            placeholder={t(
              'ระบุผลที่คาดว่าจะได้รับ เช่น ผู้ป่วยได้รับความพึงพอใจเพิ่มขึ้นและลดความแออัดในพื้นที่รอรับยา',
              'Specify the expected outcomes...',
            )}
            className={`mt-1.5 ${INPUT_CLASS} leading-relaxed`}
          />
        </div>

        {/* Short AI Summary Card (stored in project for Admin & Judge) */}
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="projAiSummary"
              className="flex items-center gap-1.5 text-sm font-semibold text-navy-950"
            >
              <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>
                {t('บทสรุปเนื้อหาโครงการ (ที่ได้มาจาก AI)', 'Project Summary (AI-Generated)')}
              </span>
            </label>
            <span className="text-[11px] font-medium text-indigo-700">
              {t('แสดงให้ Admin และ Judge อ่านคู่กับไฟล์จริง', 'Shown to Admin & Judge alongside original file')}
            </span>
          </div>
          <textarea
            id="projAiSummary"
            rows={3}
            value={aiSummary}
            onChange={(e) => setAiSummary(e.target.value)}
            placeholder={t(
              'AI จะสรุปเนื้อหาสำคัญของโครงการให้อัตโนมัติหลังอัปโหลดไฟล์ (สามารถตรวจสอบหรือปรับข้อความได้)',
              'AI will automatically summarize the project after file upload (editable).',
            )}
            className={`${INPUT_CLASS} bg-white leading-relaxed`}
          />
        </div>

        {/* User Confirmation of AI-Extracted Data */}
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
                'ยืนยันความถูกต้องของข้อมูลแผนงานและบทสรุปจาก AI ก่อนส่งพิจารณา',
                'Confirm Accuracy of Plan Details & AI Summary Before Submission',
              )}{' '}
              <span className="text-rose-600">*</span>
            </p>
            <p className="mt-0.5 text-slate-600">
              {t(
                'ข้าพเจ้าได้ตรวจสอบและแก้ไขข้อมูลที่ AI ดึงมา รวมถึงบทสรุปโครงการเรียบร้อยแล้ว เมื่อยืนยันส่งระบบจะแจ้งเตือน Admin เพื่อเลือกกรรมการ (Judge) พิจารณา',
                'I have reviewed and verified the AI-extracted fields and project summary. Submitting will notify Admin to assign a Judge.',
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
              <span>{t('บันทึกเป็นแบบร่าง (Draft)', 'Save as Draft')}</span>
            </button>
            <button type="submit" className={BTN.primaryLg} disabled={isExtracting}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{t('ส่งบทคัดย่อ', 'Submit Abstract')}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
