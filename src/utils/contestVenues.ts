export type VenueScope = 'internal' | 'external';
export type ContestOutcomeStatus = 'submitted' | 'finalist' | 'awarded';

export interface ContestVenue {
  id: string;
  scope: VenueScope;
  organizerTh: string;
  organizerEn: string;
  title: string;
  descriptionTh: string;
  descriptionEn: string;
  openDateTh: string;
  closeDateTh: string;
  openDateEn: string;
  closeDateEn: string;
  requiredFieldsTh: string[];
  requiredFieldsEn: string[];
  requiredDocsTh: string[];
  requiredDocsEn: string[];
  eligibilityNoteTh: string;
  eligibilityNoteEn: string;
  active: boolean;
  updatedAt: string;
}

export const DEFAULT_CONTEST_VENUES: ContestVenue[] = [
  {
    id: 'bpk-innovation-2026',
    scope: 'internal',
    organizerTh: 'ศูนย์บริหารนวัตกรรมและคุณภาพ โรงพยาบาลบางปะกอก 9',
    organizerEn: 'Innovation & Quality Center, BPK9 Hospital',
    title: 'BPK Hospital Innovation Award 2026',
    descriptionTh:
      'เวทีประกวดผลงานนวัตกรรมประจำปีภายในโรงพยาบาล เพื่อคัดเลือกต้นแบบนวัตกรรมทางคลินิก การบริการ และเทคโนโลยีสุขภาพที่มีผลลัพธ์ชัดเจน พร้อมสนับสนุนงบประมาณขยายผลและต่อยอดสู่เวทีระดับประเทศ',
    descriptionEn:
      'Annual internal hospital innovation contest to select clinical, service, and health-tech prototypes with measurable outcomes for scaling and national competition.',
    openDateTh: '1 ก.พ. 2569',
    closeDateTh: '31 มี.ค. 2569',
    openDateEn: '1 Feb 2026',
    closeDateEn: '31 Mar 2026',
    requiredFieldsTh: [
      'บทคัดย่อโครงการ (Abstract)',
      'ตัวชี้วัดผลลัพธ์ก่อน–หลัง (KPI)',
      'แผนการขยายผลในหน่วยงาน',
      'รายชื่อทีมผู้นำเสนอ',
    ],
    requiredFieldsEn: [
      'Project Abstract',
      'Before/After Outcome KPIs',
      'Department Scaling Plan',
      'Presenter Team List',
    ],
    requiredDocsTh: [
      'แบบฟอร์มเสนอผลงานนวัตกรรม (Template A)',
      'สไลด์นำเสนอ 10 หน้า (PDF)',
      'เอกสารรับรองผลลัพธ์จากหัวหน้าหน่วยงาน',
    ],
    requiredDocsEn: [
      'Innovation Submission Form (Template A)',
      '10-Slide Presentation Deck (PDF)',
      'Department Head Outcome Endorsement',
    ],
    eligibilityNoteTh: 'สำหรับโครงการ Closed ที่ผ่านเกณฑ์ประเมิน 2 ใน 3 (Simple / Innovative)',
    eligibilityNoteEn: 'For Closed projects passing the 2/3 evaluation criteria',
    active: true,
    updatedAt: '2026-02-01T09:00:00.000Z',
  },
  {
    id: 'bpk-lean-safety-2026',
    scope: 'internal',
    organizerTh: 'คณะกรรมการบริหารความเสี่ยงและความปลอดภัยผู้ป่วย (RMC)',
    organizerEn: 'Risk Management & Patient Safety Committee (RMC)',
    title: 'BPK Lean & Patient Safety Challenge 2026',
    descriptionTh:
      'การประกวดนวัตกรรมลดความสูญเปล่าในกระบวนการทำงานและป้องกันอุบัติการณ์ความเสี่ยงระดับ C–I เน้นแนวคิดปฏิบัติได้จริง ลงทุนต่ำ และวัดผลความปลอดภัยได้ชัดเจน',
    descriptionEn:
      'Contest for Lean process-waste reduction and Level C–I risk prevention innovations emphasizing practical implementation, low cost, and measurable patient safety.',
    openDateTh: '15 ก.พ. 2569',
    closeDateTh: '20 เม.ย. 2569',
    openDateEn: '15 Feb 2026',
    closeDateEn: '20 Apr 2026',
    requiredFieldsTh: [
      'สรุป Root Cause และความเสี่ยงที่ลดลง',
      'ตารางเปรียบเทียบระยะเวลา / ต้นทุน (Lean)',
    ],
    requiredFieldsEn: [
      'Root Cause & Risk Reduction Summary',
      'Time / Cost Comparison Table (Lean)',
    ],
    requiredDocsTh: [
      'แบบสรุปโครงการ Lean & Safety (Template B)',
      'ภาพถ่าย Before–After หน้างาน',
    ],
    requiredDocsEn: [
      'Lean & Safety Summary Form (Template B)',
      'Before–After Workplace Photos',
    ],
    eligibilityNoteTh: 'เปิดรับทุกหน่วยงาน ทั้งโครงการ CQI, Lean และ Patient Safety ที่ปิดแล้ว',
    eligibilityNoteEn: 'Open to all departments for Closed CQI, Lean & Safety projects',
    active: true,
    updatedAt: '2026-02-15T09:00:00.000Z',
  },
  {
    id: 'ha-national-forum-2026',
    scope: 'external',
    organizerTh: 'สถาบันรับรองคุณภาพสถานพยาบาล (องค์การมหาชน) — สรพ.',
    organizerEn: 'Healthcare Accreditation Institute (Public Organization) — HAI',
    title: 'HA National Forum — Quality & Innovation Showcase 2026',
    descriptionTh:
      'เวทีระดับชาติในการแลกเปลี่ยนเรียนรู้และคัดเลือกผลงานคุณภาพและนวัตกรรมสถานพยาบาลดีเด่น ประจำปี 2569 เพื่อเผยแพร่เป็นต้นแบบแก่โรงพยาบาลทั่วประเทศ',
    descriptionEn:
      'National forum for sharing and selecting outstanding hospital quality & innovation projects 2026 to serve as national benchmarks.',
    openDateTh: '15 ม.ค. 2569',
    closeDateTh: '15 มี.ค. 2569',
    openDateEn: '15 Jan 2026',
    closeDateEn: '15 Mar 2026',
    requiredFieldsTh: [
      'บทคัดย่อภาษาไทยและภาษาอังกฤษ',
      'ผลลัพธ์เชิงคลินิกต่อเนื่อง 6 เดือน',
      'ข้อมูลผู้นำเสนอหลักและผู้ร่วมวิจัย',
    ],
    requiredFieldsEn: [
      'Thai & English Abstracts',
      '6-Month Sustained Clinical Outcomes',
      'Lead Presenter & Co-author Info',
    ],
    requiredDocsTh: [
      'แบบฟอร์มบทคัดย่อ HA National Forum',
      'โปสเตอร์วิชาการ (A0 PDF)',
      'หนังสือรับรองจริยธรรม / การเผยแพร่',
    ],
    requiredDocsEn: [
      'HA National Forum Abstract Form',
      'Academic Poster (A0 PDF)',
      'Ethics / Publication Clearance Letter',
    ],
    eligibilityNoteTh: 'แนะนำสำหรับผลงานระดับ Innovative หรือคะแนนประเมิน 80+ คะแนน',
    eligibilityNoteEn: 'Recommended for Innovative level or projects scoring 80+',
    active: true,
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'thailand-smart-hospital-2026',
    scope: 'external',
    organizerTh: 'สำนักงานนวัตกรรมแห่งชาติ (NIA) ร่วมกับกระทรวงสาธารณสุข',
    organizerEn: 'National Innovation Agency (NIA) & Ministry of Public Health',
    title: 'Thailand Healthcare Innovation & Smart Hospital Award 2026',
    descriptionTh:
      'รางวัลนวัตกรรมสุขภาพระดับประเทศสำหรับสถานพยาบาลที่นำเทคโนโลยีดิจิทัล AI หรือเครื่องมือทางการแพทย์ยุคใหม่มาเพิ่มประสิทธิภาพการรักษาและคุณภาพชีวิตผู้ป่วยอย่างยั่งยืน',
    descriptionEn:
      'National healthcare award recognizing hospitals leveraging digital tech, AI, or modern medical tools to sustainably improve care efficiency and patient outcomes.',
    openDateTh: '1 มี.ค. 2569',
    closeDateTh: '30 เม.ย. 2569',
    openDateEn: '1 Mar 2026',
    closeDateEn: '30 Apr 2026',
    requiredFieldsTh: [
      'สถาปัตยกรรมระบบ / นวัตกรรมเทคโนโลยี',
      'ผลกระทบเชิงเศรษฐกิจและคุณภาพชีวิตผู้ป่วย',
      'แผนความยั่งยืนและสิทธิ์ทรัพย์สินทางปัญญา',
    ],
    requiredFieldsEn: [
      'System Architecture / Tech Innovation',
      'Economic & Patient QoL Impact',
      'Sustainability & IP Plan',
    ],
    requiredDocsTh: [
      'ข้อเสนอโครงการ NIA Smart Hospital',
      'วิดีโอสาธิตการใช้งาน (ลิงก์ 3 นาที)',
      'ผลทดสอบความปลอดภัยข้อมูล (PDPA)',
    ],
    requiredDocsEn: [
      'NIA Smart Hospital Proposal',
      '3-Minute Demo Video Link',
      'Data Privacy & PDPA Compliance Summary',
    ],
    eligibilityNoteTh: 'เหมาะสำหรับผลงานที่มีองค์ประกอบด้าน Digital / AI / Smart Workflow',
    eligibilityNoteEn: 'Ideal for Digital, AI, or Smart Workflow innovations',
    active: true,
    updatedAt: '2026-03-01T09:00:00.000Z',
  },
];

const CONTEST_VENUES_STORAGE_KEY = 'designqc_admin_contest_venues_v1';

export function loadContestVenues(): ContestVenue[] {
  try {
    const raw = localStorage.getItem(CONTEST_VENUES_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTEST_VENUES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CONTEST_VENUES;
  } catch {
    return DEFAULT_CONTEST_VENUES;
  }
}

export function saveContestVenues(venues: ContestVenue[]): void {
  try {
    localStorage.setItem(CONTEST_VENUES_STORAGE_KEY, JSON.stringify(venues));
  } catch {
    // Ignore storage quota errors
  }
}
