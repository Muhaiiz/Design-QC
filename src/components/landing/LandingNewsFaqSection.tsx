import { ChevronRight, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface NewsItem {
  id: string;
  day: string;
  monthYear: string;
  title: string;
  enTitle: string;
  excerpt: string;
  enExcerpt: string;
  body: string;
  enBody: string;
  thumbnail: string;
}

const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'news-1',
    day: '15',
    monthYear: 'ธ.ค. 68',
    title: 'ประกาศกำหนดการส่งผลงานพัฒนาคุณภาพ ประจำปี 2569',
    enTitle: '2026 Quality Improvement Project Submission Schedule',
    excerpt: 'เชิญชวนหน่วยงานส่งผลงานภายในวันที่ 31 มกราคม 2569 ...',
    enExcerpt: 'Departments are invited to submit abstracts by January 31, 2026...',
    body: 'ศูนย์พัฒนาคุณภาพ โรงพยาบาลกรุงเทพภูเก็ต เปิดรับลงทะเบียนและส่งบทคัดย่อโครงการพัฒนาคุณภาพ (PLAN) ประจำปีงบประมาณ 2569 ผ่านระบบ BPK Innovation Conceptual ตั้งแต่วันนี้จนถึงวันที่ 31 มกราคม 2569 โดยเปิดรับครบทั้ง 4 ประเภทโครงการ ได้แก่ Simple / Innovative, CQI-Intermediate, CQI-Stronger และ R2R / Research',
    enBody:
      'Bangkok Hospital Phuket Quality Center is now accepting 2026 quality improvement project abstracts (PLAN) through BPK Innovation Conceptual until January 31, 2026 across all four project categories.',
    thumbnail: '/assets/landing/repo-digital.jpg',
  },
  {
    id: 'news-2',
    day: '10',
    monthYear: 'ธ.ค. 68',
    title: 'กิจกรรมอบรม “การพัฒนานวัตกรรมด้วย AI”',
    enTitle: 'Workshop: Healthcare Innovation with AI',
    excerpt: 'อบรมเชิงปฏิบัติการ วันที่ 20 ธันวาคม 2568 ...',
    enExcerpt: 'Hands-on workshop scheduled for December 20, 2025...',
    body: 'ขอเชิญบุคลากรทุกหน่วยงานเข้าร่วมอบรมเชิงปฏิบัติการหัวข้อ “การประยุกต์ใช้ AI เพื่อการพัฒนากระบวนการคุณภาพและนวัตกรรมโรงพยาบาล” ณ ห้องประชุมใหญ่ อาคาร 2 เพื่อเสริมทักษะการวิเคราะห์ปัญหา การออกแบบตัวชี้วัด และการสรุปผลลัพธ์โครงการอย่างเป็นระบบ',
    enBody:
      'Join our hands-on workshop on applying AI to hospital quality improvement and workflow innovation at Main Conference Room, Building 2.',
    thumbnail: '/assets/landing/repo-coaching.jpg',
  },
  {
    id: 'news-3',
    day: '01',
    monthYear: 'ธ.ค. 68',
    title: 'ประกาศผลรางวัล ผลงานนวัตกรรม ประจำปี 2568',
    enTitle: '2025 Annual Innovation Awards Announcement',
    excerpt: 'ขอแสดงความยินดีกับทีมที่ได้รับรางวัล ...',
    enExcerpt: 'Congratulations to all winning quality improvement teams...',
    body: 'ศูนย์พัฒนาคุณภาพขอแสดงความยินดีกับหน่วยงานและทีมสหสาขาวิชาชีพที่ได้รับรางวัลจากเวที BPK Quality & Innovation Award และเวทีระดับประเทศ HA National Forum สามารถตรวจสอบรายชื่อผลงานที่ได้รับรางวัลและศึกษาผลงานต้นแบบได้ในส่วน “รางวัลที่ได้รับ” และ “คลังผลงานคุณภาพ”',
    enBody:
      'Congratulations to all clinical and support teams recognized at the BPK Quality & Innovation Award and HA National Forum. Explore winning showcases in the Awards and Repository sections.',
    thumbnail: '/assets/landing/repo-showcase.jpg',
  },
];

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    q: 'BPK Innovation Conceptual คืออะไร?',
    enQ: 'What is BPK Innovation Conceptual?',
    a: 'แพลตฟอร์มกลางของศูนย์พัฒนาคุณภาพ โรงพยาบาลกรุงเทพภูเก็ต สำหรับส่งผลงานพัฒนาคุณภาพ ติดตามสถานะตามวงจร PDCA (Plan → Do → Study → Closed) รับคำแนะนำจาก Working Team ส่งผลงานเข้าประกวด และเผยแพร่คลังผลงานต้นแบบ',
    enA: 'The central Quality Center platform of Bangkok Hospital Phuket for submitting, coaching, tracking PDCA quality projects, submitting to contests, and sharing completed best practices.',
  },
  {
    id: 'faq-2',
    q: 'ใครสามารถส่งโครงการได้?',
    enQ: 'Who is eligible to submit a project?',
    a: 'บุคลากรทุกหน่วยงานของโรงพยาบาลกรุงเทพภูเก็ต ทั้งสายการแพทย์ การพยาบาล สหวิชาชีพ และสายสนับสนุน สามารถเข้าสู่ระบบด้วยบัญชีผู้ใช้งานของโรงพยาบาลเพื่อส่งแผนงานโครงการได้ทันที',
    enA: 'All Bangkok Hospital Phuket staff—clinical, nursing, allied health, and support departments—can sign in and submit quality improvement projects.',
  },
  {
    id: 'faq-3',
    q: 'ขั้นตอนการส่งโครงการมีอะไรบ้าง?',
    enQ: 'What are the project submission steps?',
    a: 'ดำเนินการตามวงจร PDCA 4 ขั้นตอน ได้แก่ 1) PLAN ส่งบทคัดย่อ/แผนงานให้ Working Team พิจารณา 2) DO ดำเนินโครงการและส่งผลงานฉบับเต็ม 3) STUDY รับการประเมินผลและ Coaching 4) CLOSED ส่งไฟล์สมบูรณ์เพื่อปิดโครงการและต่อยอดส่งประกวด',
    enA: 'Projects follow 4 sequential PDCA stages: 1) PLAN abstract submission & screening, 2) DO implementation & full report, 3) STUDY evaluation & coaching, and 4) CLOSED final deliverable & contest readiness.',
  },
  {
    id: 'faq-4',
    q: 'สามารถแก้ไขเอกสารหลังส่งได้หรือไม่?',
    enQ: 'Can I edit documents after submitting?',
    a: 'สามารถแก้ไขและอัปโหลดไฟล์เวอร์ชันใหม่ได้เมื่อโครงการอยู่ในสถานะ “ร่าง (Draft)” หรือเมื่อ Working Team / Admin ส่งกลับให้ปรับปรุงเพิ่มเติม โดยระบบจะบันทึกประวัติเอกสารทุกเวอร์ชันไว้อย่างครบถ้วน',
    enA: 'Yes. You can update documents while in Draft status or whenever Working Team/Admin requests revisions. Every document version is preserved automatically.',
  },
];

export function LandingNewsFaqSection() {
  const { lang, t } = useLanguage();
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  const toggleAllFaqs = () => {
    setShowAllFaqs((prev) => {
      const next = !prev;
      setOpenFaqId(next ? 'all' : null);
      return next;
    });
  };

  return (
    <section id="news-faq" className="py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Left: ข่าวสารและประกาศ */}
          <div className="lg:col-span-7 lg:pr-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0A1F44] sm:text-2xl">
                  <span
                    aria-hidden="true"
                    className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                  />
                  <span>{t('ข่าวสารและประกาศ', 'News & Announcements')}</span>
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  {t('ติดตามข่าวสาร กิจกรรม และกำหนดการสำคัญ', 'Stay updated on key dates, workshops, and announcements')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNews(NEWS_ITEMS[0])}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#EEF2F6] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#0A1F44] shadow-2xs transition-colors hover:border-[#0A1F44] hover:bg-white"
              >
                <span>{t('ดูทั้งหมด', 'View All')}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#F1F5F9] rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-2 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.05)]">
              {NEWS_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedNews(item)}
                  className="group flex w-full cursor-pointer items-center gap-4 py-3.5 text-left transition-colors hover:bg-white/80 sm:rounded-xl sm:px-2.5"
                >
                  <img
                    src={item.thumbnail}
                    alt={lang === 'en' ? item.enTitle : item.title}
                    className="h-14 w-20 shrink-0 rounded-lg object-cover ring-1 ring-[#EEF2F6] sm:h-[60px] sm:w-24"
                  />
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r border-[#EEF2F6] pr-3 text-center">
                    <span className="text-xl font-extrabold leading-none text-[#0A1F44] tabular-nums">
                      {item.day}
                    </span>
                    <span className="mt-1 text-[11px] font-bold text-[#0A1F44]">
                      {item.monthYear}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-[#0A1F44] transition-colors group-hover:text-[#C8102E]">
                      {lang === 'en' ? item.enTitle : item.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {lang === 'en' ? item.enExcerpt : item.excerpt}
                    </p>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0A1F44]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: คำถามที่พบบ่อย */}
          <div className="lg:col-span-5 lg:border-l lg:border-[#EEF2F6] lg:pl-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0A1F44] sm:text-2xl">
                  <span
                    aria-hidden="true"
                    className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                  />
                  <span>{t('คำถามที่พบบ่อย', 'Frequently Asked Questions')}</span>
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  {t('คำถามสำหรับการใช้งานระบบ', 'Common questions about using the system')}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAllFaqs}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#EEF2F6] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#0A1F44] shadow-2xs transition-colors hover:border-[#0A1F44] hover:bg-white"
              >
                <span>{showAllFaqs ? t('ย่อทั้งหมด', 'Collapse') : t('ดูทั้งหมด', 'Expand All')}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              {FAQ_ITEMS.map((faq) => {
                const isOpen = openFaqId === 'all' || openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      isOpen
                        ? 'border-[#DCE3EC] bg-white shadow-sm'
                        : 'border-[#EEF2F6] bg-[#FFFFFF] hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllFaqs(false);
                        setOpenFaqId((prev) => (prev === faq.id ? null : faq.id));
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                    >
                      <span className="text-sm font-bold text-[#0A1F44]">
                        {lang === 'en' ? faq.enQ : faq.q}
                      </span>
                      <span className="shrink-0 text-[#0A1F44]">
                        {isOpen ? (
                          <Minus className="h-4 w-4 text-[#C8102E]" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#F1F5F9] px-4 py-3 text-xs leading-relaxed text-slate-600">
                        {lang === 'en' ? faq.enA : faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* News Reader Modal */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedNews(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-48 w-full overflow-hidden bg-navy-950">
              <img
                src={selectedNews.thumbnail}
                alt={lang === 'en' ? selectedNews.enTitle : selectedNews.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                aria-label={t('ปิดหน้าต่าง', 'Close')}
                className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-navy-950 shadow-sm hover:bg-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3 left-4 rounded-full bg-[#C8102E] px-3 py-1 text-xs font-bold text-white shadow-sm">
                {selectedNews.day} {selectedNews.monthYear}
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-bold text-[#0A1F44]">
                {lang === 'en' ? selectedNews.enTitle : selectedNews.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {lang === 'en' ? selectedNews.enBody : selectedNews.body}
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  className="cursor-pointer rounded-full bg-[#0A1F44] px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  {t('ปิดหน้าต่าง', 'Close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
