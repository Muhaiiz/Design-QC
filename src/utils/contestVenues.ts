export type VenueScope = 'internal' | 'external';
export type VenueStatus = 'open' | 'upcoming' | 'closed';
export type TemplateFieldType = 'text' | 'textarea' | 'date' | 'select';
export type ContestSubmissionStatus = 'draft' | 'submitted' | 'under_review';
export type ContestResultStatus = 'pending' | 'shortlisted' | 'awarded' | 'not_selected';

export interface ContestTemplateField {
  id: string;
  label: string;
  type: TemplateFieldType;
  required: boolean;
  helpText?: string;
  placeholder?: string;
  options?: string[];
}

export interface ContestTemplateDoc {
  id: string;
  name: string;
  format: string;
  required: boolean;
  helpText?: string;
  templateUrl?: string;
}

export interface ContestReferenceLink {
  id: string;
  label: string;
  url: string;
}

export interface ContestVenue {
  id: string;
  scope: VenueScope;
  title: string;
  organizer: string;
  description: string;
  conditions: string;
  openDate: string; // YYYY-MM-DD
  closeDate: string; // YYYY-MM-DD
  announceDate: string; // YYYY-MM-DD
  websiteUrl?: string;
  referenceLinks: ContestReferenceLink[];
  status: VenueStatus;
  templateFields: ContestTemplateField[];
  templateDocs: ContestTemplateDoc[];
  createdBy: 'admin' | 'user';
  ownerUserId?: string;
  updatedAt: string;
}

export interface ContestAttachment {
  id: string;
  docId?: string;
  docName: string;
  fileName: string;
  fileSizeLabel: string;
  uploadedAt: string;
}

export interface ContestSubmission {
  id: string;
  venueId: string;
  venueTitle: string;
  venueScope: VenueScope;
  venueOrganizer: string;
  venueCloseDate?: string;
  venueAnnounceDate?: string;
  venueWebsiteUrl?: string;
  isUserExternalVenue?: boolean;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  department: string;
  submitterId: string;
  submitterName: string;
  submitterEmail?: string;
  submitterPhone?: string;
  fieldValues: Record<string, string>;
  attachments: ContestAttachment[];
  externalProofFileName?: string;
  externalReferenceCode?: string;
  submissionStatus: ContestSubmissionStatus;
  resultStatus: ContestResultStatus;
  awardTitle?: string;
  resultNote?: string;
  submittedAt?: string;
  updatedAt: string;
}

export const TEMPLATE_FIELD_TYPE_LABELS: Record<
  TemplateFieldType,
  { th: string; en: string }
> = {
  text: { th: 'ข้อความสั้น (Text)', en: 'Short Text' },
  textarea: { th: 'ข้อความยาว (Textarea)', en: 'Long Text' },
  date: { th: 'วันที่ (Date)', en: 'Date' },
  select: { th: 'ตัวเลือก (Select)', en: 'Dropdown Select' },
};

export const DEFAULT_CONTEST_VENUES: ContestVenue[] = [
  {
    id: 'bpk-innovation-2026',
    scope: 'internal',
    title: 'BPK Hospital Innovation Award 2026',
    organizer: 'ศูนย์บริหารนวัตกรรมและคุณภาพ โรงพยาบาลบางปะกอก 9',
    description:
      'เวทีประกวดผลงานนวัตกรรมประจำปีภายในโรงพยาบาล เพื่อคัดเลือกต้นแบบนวัตกรรมทางคลินิก การบริการ และเทคโนโลยีสุขภาพที่มีผลลัพธ์ชัดเจน พร้อมสนับสนุนงบประมาณขยายผลและต่อยอดสู่เวทีระดับประเทศ',
    conditions:
      '1. เป็นโครงการคุณภาพ/นวัตกรรมของบุคลากรโรงพยาบาลที่ปิดโครงการ (Closed) และผ่านเกณฑ์ประเมิน 2 ใน 3\n2. มีข้อมูลผลลัพธ์เปรียบเทียบก่อนและหลังดำเนินการอย่างน้อย 3 เดือน\n3. ได้รับการรับรองการใช้งานจริงจากหัวหน้ากลุ่มงาน',
    openDate: '2026-12-01',
    closeDate: '2026-12-30',
    announceDate: '2027-01-25',
    websiteUrl: '',
    referenceLinks: [
      {
        id: 'ref-1',
        label: 'คู่มือเกณฑ์การให้คะแนน BPK Innovation 2026 (PDF)',
        url: 'https://intranet.bpk.hospital/docs/innovation-award-2026-guide.pdf',
      },
      {
        id: 'ref-2',
        label: 'Template บทคัดย่อมาตรฐานโรงพยาบาล (.docx)',
        url: 'https://intranet.bpk.hospital/templates/bpk-abstract-2026.docx',
      },
    ],
    status: 'open',
    templateFields: [
      {
        id: 'f-category',
        label: 'สาขาผลงานที่ส่งเข้าประกวด',
        type: 'select',
        required: true,
        helpText: 'เลือกสาขาที่สอดคล้องกับลักษณะนวัตกรรมมากที่สุด',
        options: [
          'นวัตกรรมทางคลินิกและการพยาบาล (Clinical)',
          'นวัตกรรมการบริการและประสบการณ์ผู้ป่วย (Service)',
          'เทคโนโลยีดิจิทัลและ Smart Hospital (Digital)',
          'การจัดการและลดต้นทุน (Management & Lean)',
        ],
      },
      {
        id: 'f-abstract',
        label: 'บทคัดย่อสรุปจุดเด่นของนวัตกรรม',
        type: 'textarea',
        required: true,
        helpText: 'สรุปปัญหา แนวคิดการแก้ปัญหา และผลลัพธ์หลักไม่เกิน 300 คำ',
        placeholder: 'อธิบายที่มา วิธีการ และผลลัพธ์เชิงประจักษ์...',
      },
      {
        id: 'f-kpi',
        label: 'ตัวชี้วัดผลลัพธ์หลักก่อน–หลัง (Key Outcome KPI)',
        type: 'text',
        required: true,
        helpText: 'ระบุตัวเลขที่วัดผลได้ชัดเจน เช่น ลดระยะเวลารอคอยจาก 45 นาที เหลือ 18 นาที',
        placeholder: 'เช่น ลดอัตราการเกิดเหตุการณ์ไม่พึงประสงค์ลง 42%',
      },
      {
        id: 'f-deploy-date',
        label: 'วันที่เริ่มนำนวัตกรรมไปใช้จริงในหน่วยงาน',
        type: 'date',
        required: true,
        helpText: 'ระบุวันที่เริ่มใช้งานจริง (Go-Live) เพื่อยืนยันความต่อเนื่องของผลลัพธ์',
      },
      {
        id: 'f-scale',
        label: 'แผนการขยายผลสู่หน่วยงานอื่น',
        type: 'textarea',
        required: false,
        helpText: 'อธิบายแนวทางการต่อยอดหากได้รับการสนับสนุนงบประมาณ',
        placeholder: 'ระบุหน่วยงานเป้าหมายและแผนการถ่ายทอด...',
      },
    ],
    templateDocs: [
      {
        id: 'd-abstract',
        name: 'แบบฟอร์มบทคัดย่อโครงการ (Template BPK-2026)',
        format: 'PDF (ไม่เกิน 2 หน้า)',
        required: true,
        helpText: 'ดาวน์โหลดแบบฟอร์มจากลิงก์ด้านบนและบันทึกเป็นไฟล์ PDF',
      },
      {
        id: 'd-report',
        name: 'รายงานผลลัพธ์โครงการฉบับสมบูรณ์ (Full Report)',
        format: 'PDF (ไม่เกิน 15 MB)',
        required: true,
        helpText: 'แนบตารางข้อมูลและกราฟผลลัพธ์เปรียบเทียบ Before–After',
      },
      {
        id: 'd-endorse',
        name: 'หนังสือรับรองการใช้งานจริงจากหัวหน้ากลุ่มงาน',
        format: 'PDF / JPG',
        required: true,
      },
    ],
    createdBy: 'admin',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'bpk-lean-safety-2026',
    scope: 'internal',
    title: 'BPK Lean & Patient Safety Challenge 2026',
    organizer: 'คณะกรรมการบริหารความเสี่ยงและความปลอดภัยผู้ป่วย (RMC)',
    description:
      'การประกวดผลงานลดความสูญเปล่าในกระบวนการทำงานและป้องกันอุบัติการณ์ความเสี่ยงระดับ C–I เน้นแนวคิดปฏิบัติได้จริง ลงทุนต่ำ และวัดผลความปลอดภัยของผู้ป่วยได้ชัดเจน',
    conditions:
      '1. เปิดรับทุกหน่วยงานทางคลินิกและสายสนับสนุน\n2. ผลงานต้องแสดงการลดความเสี่ยงหรือลดขั้นตอน/ระยะเวลา/ต้นทุนอย่างเป็นรูปธรรม\n3. สามารถส่งผลงานได้มากกว่า 1 โครงการต่อหน่วยงาน',
    openDate: '2026-12-10',
    closeDate: '2027-01-12',
    announceDate: '2027-02-05',
    websiteUrl: '',
    referenceLinks: [
      {
        id: 'ref-lean-1',
        label: 'แบบฟอร์มสรุปโครงการ Lean A3 (Template B)',
        url: 'https://intranet.bpk.hospital/templates/lean-a3-2026.pdf',
      },
    ],
    status: 'open',
    templateFields: [
      {
        id: 'f-risk-level',
        label: 'ระดับความเสี่ยงที่ป้องกัน/แก้ไข (Risk Level)',
        type: 'select',
        required: true,
        options: [
          'ระดับ C–D (ป้องกันความคลาดเคลื่อนก่อนถึงผู้ป่วย)',
          'ระดับ E–F (ลดผลกระทบชั่วคราวต่อผู้ป่วย)',
          'ระดับ G–I (ป้องกันเหตุการณ์ไม่พึงประสงค์รุนแรง)',
          'กระบวนการ Lean / ลดความสูญเปล่า (Non-Clinical)',
        ],
      },
      {
        id: 'f-root-cause',
        label: 'สรุปสาเหตุรากเหง้า (Root Cause) และแนวทางแก้ไข',
        type: 'textarea',
        required: true,
        helpText: 'ระบุปัญหาหน้างานและจุดปรับปรุงที่นำมาใช้',
      },
      {
        id: 'f-saving',
        label: 'ระยะเวลาหรือต้นทุนที่ประหยัดได้ต่อเดือน',
        type: 'text',
        required: true,
        placeholder: 'เช่น ประหยัดเวลา 32 ชั่วโมง/เดือน หรือลดต้นทุน 15,000 บาท/เดือน',
      },
    ],
    templateDocs: [
      {
        id: 'd-a3',
        name: 'แบบสรุปโครงการ Lean & Safety A3',
        format: 'PDF',
        required: true,
      },
      {
        id: 'd-photo',
        name: 'ภาพถ่าย Before–After หน้างานจริง',
        format: 'PDF / JPG / PNG',
        required: true,
      },
    ],
    createdBy: 'admin',
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'bpk-service-excellence-2027',
    scope: 'internal',
    title: 'BPK Patient Experience & Service Excellence 2027',
    organizer: 'ฝ่ายพัฒนาคุณภาพบริการและประสบการณ์ผู้ป่วย',
    description:
      'เวทีประกวดโครงการยกระดับประสบการณ์ผู้รับบริการ ความพึงพอใจ และการสื่อสารในโรงพยาบาล เตรียมเปิดรับสมัครรอบไตรมาสที่ 1 ปี 2570',
    conditions:
      '1. เป็นโครงการที่มีผลสำรวจความพึงพอใจ (NPS / CSAT) รองรับ\n2. ผ่านการพิจารณาเบื้องต้นจากคณะกรรมการคุณภาพบริการ',
    openDate: '2027-01-20',
    closeDate: '2027-03-15',
    announceDate: '2027-04-10',
    websiteUrl: '',
    referenceLinks: [],
    status: 'upcoming',
    templateFields: [
      {
        id: 'f-nps',
        label: 'ผลคะแนนความพึงพอใจก่อน–หลัง (CSAT / NPS)',
        type: 'text',
        required: true,
      },
      {
        id: 'f-story',
        label: 'สรุปประสบการณ์ผู้ป่วยที่เปลี่ยนแปลงอย่างชัดเจน',
        type: 'textarea',
        required: true,
      },
    ],
    templateDocs: [
      {
        id: 'd-service-form',
        name: 'แบบเสนอผลงาน Service Excellence',
        format: 'PDF',
        required: true,
      },
    ],
    createdBy: 'admin',
    updatedAt: '2026-12-15T09:00:00.000Z',
  },
  {
    id: 'ha-national-forum-2026',
    scope: 'external',
    title: 'HA National Forum — Quality & Innovation Showcase 2026',
    organizer: 'สถาบันรับรองคุณภาพสถานพยาบาล (องค์การมหาชน) — สรพ.',
    description:
      'เวทีระดับชาติในการแลกเปลี่ยนเรียนรู้และคัดเลือกผลงานคุณภาพและนวัตกรรมสถานพยาบาลดีเด่น ประจำปี เพื่อเผยแพร่เป็นต้นแบบแก่โรงพยาบาลทั่วประเทศ',
    conditions:
      '1. ผู้ส่งผลงานต้องลงทะเบียนและอัปโหลดบทคัดย่อผ่านเว็บไซต์ของ สรพ. โดยตรง\n2. ควรเป็นผลงานระดับ Innovative หรือได้คะแนนประเมินภายใน 80 คะแนนขึ้นไป\n3. กลับมาระบุเลขที่ใบสมัครและแนบหลักฐานการส่งในระบบ BPK เพื่อบันทึกประวัติหน่วยงาน',
    openDate: '2026-11-15',
    closeDate: '2026-12-28',
    announceDate: '2027-02-10',
    websiteUrl: 'https://www.ha.or.th/TH/NationalForum',
    referenceLinks: [
      {
        id: 'ref-ha-1',
        label: 'ข้อกำหนดบทคัดย่อ HA National Forum (สรพ.)',
        url: 'https://www.ha.or.th/TH/NationalForum/Guidelines',
      },
    ],
    status: 'open',
    templateFields: [
      {
        id: 'f-ha-track',
        label: 'หมวดผลงานตามเกณฑ์ สรพ.',
        type: 'select',
        required: true,
        options: [
          'Simple / Routine to Research (R2R)',
          'Clinical Quality Improvement (CQI)',
          'Patient & Personnel Safety (2P Safety)',
          'Digital Health & Smart Hospital',
        ],
      },
      {
        id: 'f-ha-en-title',
        label: 'ชื่อโครงการภาษาอังกฤษ (English Title)',
        type: 'text',
        required: true,
        helpText: 'ใช้สำหรับลงทะเบียนในระบบ สรพ. และสูจิบัตรงานประชุม',
      },
      {
        id: 'f-ha-abstract',
        label: 'บทคัดย่อฉบับย่อ (250–300 คำ)',
        type: 'textarea',
        required: true,
      },
    ],
    templateDocs: [
      {
        id: 'd-ha-abs',
        name: 'ไฟล์บทคัดย่อตามแบบฟอร์ม สรพ.',
        format: 'PDF / DOCX',
        required: true,
      },
      {
        id: 'd-ha-poster',
        name: 'โปสเตอร์ผลงานวิชาการ (ขนาด A0)',
        format: 'PDF (ไม่เกิน 20 MB)',
        required: true,
      },
      {
        id: 'd-ha-ethics',
        name: 'หนังสือรับรองการเผยแพร่จากผู้อำนวยการโรงพยาบาล',
        format: 'PDF',
        required: false,
      },
    ],
    createdBy: 'admin',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'thailand-smart-hospital-2026',
    scope: 'external',
    title: 'Thailand Healthcare Innovation & Smart Hospital Award 2026',
    organizer: 'สำนักงานนวัตกรรมแห่งชาติ (NIA) ร่วมกับกระทรวงสาธารณสุข',
    description:
      'รางวัลนวัตกรรมสุขภาพระดับประเทศสำหรับสถานพยาบาลที่นำเทคโนโลยีดิจิทัล AI หรือเครื่องมือทางการแพทย์ยุคใหม่มาเพิ่มประสิทธิภาพการรักษาและคุณภาพชีวิตผู้ป่วยอย่างยั่งยืน',
    conditions:
      '1. สมัครผ่านระบบออนไลน์ของ NIA และแนบหลักฐานการสมัครกลับมาในระบบ BPK\n2. ต้องมีองค์ประกอบด้าน Digital / AI / Smart Medical Workflow และสอดคล้องตาม PDPA',
    openDate: '2026-12-05',
    closeDate: '2027-01-31',
    announceDate: '2027-03-20',
    websiteUrl: 'https://award.nia.or.th/healthcare',
    referenceLinks: [
      {
        id: 'ref-nia-1',
        label: 'แบบฟอร์มข้อเสนอโครงการ NIA Smart Hospital',
        url: 'https://award.nia.or.th/healthcare/proposal-template',
      },
    ],
    status: 'open',
    templateFields: [
      {
        id: 'f-nia-tech',
        label: 'เทคโนโลยีหลักที่นำมาประยุกต์ใช้',
        type: 'select',
        required: true,
        options: [
          'AI / Clinical Decision Support',
          'IoT & Smart Medical Device',
          'Telemedicine & Digital Platform',
          'Hospital Workflow Automation',
        ],
      },
      {
        id: 'f-nia-impact',
        label: 'ผลกระทบเชิงเศรษฐกิจและคุณภาพชีวิตผู้ป่วย',
        type: 'textarea',
        required: true,
      },
      {
        id: 'f-nia-pdpa',
        label: 'สรุปมาตรการความปลอดภัยข้อมูล (PDPA Compliance)',
        type: 'text',
        required: true,
      },
    ],
    templateDocs: [
      {
        id: 'd-nia-prop',
        name: 'ข้อเสนอโครงการ NIA Smart Hospital',
        format: 'PDF',
        required: true,
      },
      {
        id: 'd-nia-poster',
        name: 'เอกสารสรุปภาพรวมนวัตกรรม (One-Pager / Poster)',
        format: 'PDF / PNG',
        required: true,
      },
    ],
    createdBy: 'admin',
    updatedAt: '2026-12-05T09:00:00.000Z',
  },
];

export const DEFAULT_CONTEST_SUBMISSIONS: ContestSubmission[] = [
  {
    id: 'csub-seed-1',
    venueId: 'bpk-innovation-2026',
    venueTitle: 'BPK Hospital Innovation Award 2026',
    venueScope: 'internal',
    venueOrganizer: 'ศูนย์บริหารนวัตกรรมและคุณภาพ โรงพยาบาลบางปะกอก 9',
    venueCloseDate: '2026-12-30',
    venueAnnounceDate: '2027-01-25',
    projectId: 'prj-demo-sepsis',
    projectCode: 'QC-2569-2001',
    projectTitle: 'ระบบแจ้งเตือนความเสี่ยงภาวะติดเชื้อในกระแสเลือดล่วงหน้า (Early Sepsis Alert)',
    department: 'กลุ่มงานอายุรกรรม',
    submitterId: 'usr-demo-1',
    submitterName: 'นพ.ธนกฤต วงศ์พัฒนา',
    submitterEmail: 'user@hospital.go.th',
    submitterPhone: '081-111-2233',
    fieldValues: {
      'f-category': 'นวัตกรรมทางคลินิกและการพยาบาล (Clinical)',
      'f-abstract':
        'พัฒนาระบบคัดกรองและแจ้งเตือนสัญญาณชีพผิดปกติแบบเรียลไทม์เชื่อมกับระบบ HIS เพื่อเร่งการให้ยาปฏิชีวนะภายใน 1 ชั่วโมงแรก ลดอัตราการเข้า ICU โดยไม่จำเป็น',
      'f-kpi': 'ลดระยะเวลา Door-to-Antibiotic จาก 78 นาที เหลือ 38 นาที (ดีขึ้น 51%)',
      'f-deploy-date': '2026-08-15',
      'f-scale': 'เตรียมขยายผลไปยังหอผู้ป่วยศัลยกรรมและแผนกฉุกเฉินในไตรมาส 1/2570',
    },
    attachments: [
      {
        id: 'att-1',
        docId: 'd-abstract',
        docName: 'แบบฟอร์มบทคัดย่อโครงการ (Template BPK-2026)',
        fileName: 'BPK2026_Abstract_EarlySepsisAlert.pdf',
        fileSizeLabel: '1.4 MB',
        uploadedAt: '2026-12-14T10:20:00.000Z',
      },
      {
        id: 'att-2',
        docId: 'd-report',
        docName: 'รายงานผลลัพธ์โครงการฉบับสมบูรณ์ (Full Report)',
        fileName: 'EarlySepsisAlert_FullReport_v2.pdf',
        fileSizeLabel: '4.8 MB',
        uploadedAt: '2026-12-14T10:22:00.000Z',
      },
      {
        id: 'att-3',
        docId: 'd-endorse',
        docName: 'หนังสือรับรองการใช้งานจริงจากหัวหน้ากลุ่มงาน',
        fileName: 'Endorsement_MedicineDept_Signed.pdf',
        fileSizeLabel: '620 KB',
        uploadedAt: '2026-12-14T10:25:00.000Z',
      },
    ],
    submissionStatus: 'under_review',
    resultStatus: 'pending',
    submittedAt: '2026-12-14T10:30:00.000Z',
    updatedAt: '2026-12-14T10:30:00.000Z',
  },
  {
    id: 'csub-seed-2',
    venueId: 'ha-national-forum-2026',
    venueTitle: 'HA National Forum — Quality & Innovation Showcase 2026',
    venueScope: 'external',
    venueOrganizer: 'สถาบันรับรองคุณภาพสถานพยาบาล (องค์การมหาชน) — สรพ.',
    venueCloseDate: '2026-12-28',
    venueAnnounceDate: '2027-02-10',
    venueWebsiteUrl: 'https://www.ha.or.th/TH/NationalForum',
    projectId: 'prj-demo-opd',
    projectCode: 'QC-2569-1008',
    projectTitle: 'Smart OPD Queue & Fast-Track สำหรับผู้สูงอายุและผู้ป่วยโรคเรื้อรัง',
    department: 'กลุ่มงานผู้ป่วยนอก (OPD)',
    submitterId: 'usr-1',
    submitterName: 'พญ.ศิริพร รักษาดี',
    submitterEmail: 'siriporn.r@hospital.go.th',
    submitterPhone: '081-234-5678',
    fieldValues: {
      'f-ha-track': 'Digital Health & Smart Hospital',
      'f-ha-en-title': 'Smart OPD Queue & Fast-Track System for Elderly and Chronic Care Patients',
      'f-ha-abstract':
        'ออกแบบระบบจัดคิวอัจฉริยะเชื่อม LINE OA และ Kiosk คัดกรอง ลดความแออัดในพื้นที่ OPD และเพิ่มความพึงพอใจของผู้ป่วยสูงอายุจาก 76% เป็น 94%',
    },
    attachments: [
      {
        id: 'att-4',
        docId: 'd-ha-abs',
        docName: 'ไฟล์บทคัดย่อตามแบบฟอร์ม สรพ.',
        fileName: 'HA2026_SmartOPD_Abstract.pdf',
        fileSizeLabel: '980 KB',
        uploadedAt: '2026-12-05T14:00:00.000Z',
      },
      {
        id: 'att-5',
        docId: 'd-ha-poster',
        docName: 'โปสเตอร์ผลงานวิชาการ (ขนาด A0)',
        fileName: 'HA2026_SmartOPD_Poster_A0.pdf',
        fileSizeLabel: '8.2 MB',
        uploadedAt: '2026-12-05T14:05:00.000Z',
      },
    ],
    externalProofFileName: 'HA_Portal_Confirmation_HA26-0942.pdf',
    externalReferenceCode: 'HA26-0942',
    submissionStatus: 'submitted',
    resultStatus: 'awarded',
    awardTitle: 'รางวัลผลงานคุณภาพดีเด่นระดับประเทศ (Outstanding Award)',
    resultNote: 'ได้รับคัดเลือกเผยแพร่ในคลังต้นแบบนวัตกรรม สรพ. ประจำปี 2569',
    submittedAt: '2026-12-05T14:12:00.000Z',
    updatedAt: '2026-12-18T09:15:00.000Z',
  },
  {
    id: 'csub-seed-3',
    venueId: 'bpk-lean-safety-2026',
    venueTitle: 'BPK Lean & Patient Safety Challenge 2026',
    venueScope: 'internal',
    venueOrganizer: 'คณะกรรมการบริหารความเสี่ยงและความปลอดภัยผู้ป่วย (RMC)',
    venueCloseDate: '2027-01-12',
    venueAnnounceDate: '2027-02-05',
    projectId: 'prj-demo-draft',
    projectCode: 'QC-2569-2004',
    projectTitle: 'ชุดตรวจสอบยาความเสี่ยงสูงแบบ Double-Check Barcode ก่อนบริหารยา',
    department: 'กลุ่มงานอายุรกรรม',
    submitterId: 'usr-demo-1',
    submitterName: 'นพ.ธนกฤต วงศ์พัฒนา',
    submitterEmail: 'user@hospital.go.th',
    submitterPhone: '081-111-2233',
    fieldValues: {
      'f-risk-level': 'ระดับ C–D (ป้องกันความคลาดเคลื่อนก่อนถึงผู้ป่วย)',
      'f-root-cause': 'ลดความคลาดเคลื่อนในการคัดลอกคำสั่งยาและจัดเตรียมยาความเสี่ยงสูงช่วงเปลี่ยนเวร',
      'f-saving': '',
    },
    attachments: [],
    submissionStatus: 'draft',
    resultStatus: 'pending',
    updatedAt: '2026-12-19T16:40:00.000Z',
  },
  {
    id: 'csub-seed-4',
    venueId: 'ext-custom-bma-2026',
    venueTitle: 'Bangkok Medical & Health Innovation Expo 2026',
    venueScope: 'external',
    venueOrganizer: 'สมาคมโรงพยาบาลเอกชนแห่งประเทศไทย',
    venueCloseDate: '2026-11-30',
    venueAnnounceDate: '2026-12-15',
    venueWebsiteUrl: 'https://thaihospital.org/innovation-expo-2026',
    isUserExternalVenue: true,
    projectId: 'prj-demo-sepsis',
    projectCode: 'QC-2569-2001',
    projectTitle: 'ระบบแจ้งเตือนความเสี่ยงภาวะติดเชื้อในกระแสเลือดล่วงหน้า (Early Sepsis Alert)',
    department: 'กลุ่มงานอายุรกรรม',
    submitterId: 'usr-demo-1',
    submitterName: 'นพ.ธนกฤต วงศ์พัฒนา',
    submitterEmail: 'user@hospital.go.th',
    submitterPhone: '081-111-2233',
    fieldValues: {
      summary: 'ส่งประกวดผลงานนวัตกรรมด้านความปลอดภัยผู้ป่วยในงานประชุมประจำปีสมาคมโรงพยาบาลเอกชน',
    },
    attachments: [
      {
        id: 'att-6',
        docName: 'โปสเตอร์ผลงานประกวด (Poster PDF)',
        fileName: 'SepsisAlert_ExpoPoster_2026.pdf',
        fileSizeLabel: '5.1 MB',
        uploadedAt: '2026-11-24T11:00:00.000Z',
      },
    ],
    externalProofFileName: 'Receipt_MedicalExpo2026_REF881.png',
    externalReferenceCode: 'MEDEXPO-2026-881',
    submissionStatus: 'submitted',
    resultStatus: 'awarded',
    awardTitle: 'รางวัลชมเชย ด้านนวัตกรรมความปลอดภัยผู้ป่วย',
    resultNote: 'ได้รับเกียรติบัตรและเผยแพร่บทความในวารสารสมาคมฯ',
    submittedAt: '2026-11-24T11:15:00.000Z',
    updatedAt: '2026-12-16T13:00:00.000Z',
  },
];

const VENUES_STORAGE_KEY = 'bpk_contest_venues_v2';
const SUBMISSIONS_STORAGE_KEY = 'bpk_contest_submissions_v2';

export function loadContestVenues(): ContestVenue[] {
  try {
    const raw = localStorage.getItem(VENUES_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTEST_VENUES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CONTEST_VENUES;
  } catch {
    return DEFAULT_CONTEST_VENUES;
  }
}

export function saveContestVenues(venues: ContestVenue[]): void {
  try {
    localStorage.setItem(VENUES_STORAGE_KEY, JSON.stringify(venues));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadContestSubmissions(): ContestSubmission[] {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTEST_SUBMISSIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_CONTEST_SUBMISSIONS;
  } catch {
    return DEFAULT_CONTEST_SUBMISSIONS;
  }
}

export function saveContestSubmissions(submissions: ContestSubmission[]): void {
  try {
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDaysRemaining(isoDate?: string): number | null {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatContestDate(isoDate?: string, lang: 'th' | 'en' = 'th'): string {
  if (!isoDate) return '-';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
