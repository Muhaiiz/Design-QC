import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Globe2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { loadContestSubmissions, type VenueScope } from '../../utils/contestVenues';

interface AwardShowcaseItem {
  id: string;
  awardTitle: string;
  projectCode: string;
  projectTitle: string;
  department: string;
  venueTitle: string;
  organizer: string;
  scope: VenueScope;
  yearBe: string;
  imageUrl: string;
  note?: string;
}

const AWARD_COVER_IMAGES = [
  '/assets/landing/hero-innovation.jpg',
  '/assets/landing/repo-showcase.jpg',
  '/assets/landing/repo-coaching.jpg',
  '/assets/bangkok-hospital-phuket.webp',
  '/assets/landing/repo-digital.jpg',
  '/assets/landing/repo-pdca.jpg',
];

const FALLBACK_SHOWCASE_AWARDS: AwardShowcaseItem[] = [
  {
    id: 'award-showcase-internal-1',
    awardTitle: 'รางวัลชนะเลิศอันดับ 1 · Best Quality Innovation',
    projectCode: 'QC-2568-014',
    projectTitle: 'ระบบติดตามสัญญาณชีพและคัดกรองผู้ป่วยวิกฤตอัตโนมัติ (Smart Early Warning)',
    department: 'กลุ่มงานการพยาบาลผู้ป่วยวิกฤต (ICU)',
    venueTitle: 'BPK Quality & Innovation Award 2025',
    organizer: 'ศูนย์พัฒนาคุณภาพ โรงพยาบาลกรุงเทพภูเก็ต',
    scope: 'internal',
    yearBe: '2568',
    imageUrl: '/assets/landing/hero-innovation.jpg',
    note: 'ลดระยะเวลาตอบสนองภาวะวิกฤตลง 42% และขยายผลครบทุกหอผู้ป่วยใน',
  },
  {
    id: 'award-showcase-internal-2',
    awardTitle: 'รางวัลดีเด่น ด้านความปลอดภัยผู้ป่วย (Patient Safety)',
    projectCode: 'QC-2568-021',
    projectTitle: 'ชุดตรวจสอบยาความเสี่ยงสูงด้วยระบบ Barcode Double-Check ข้างเตียง',
    department: 'กลุ่มงานเภสัชกรรมและอายุรกรรม',
    venueTitle: 'BPK Lean & Patient Safety Challenge 2025',
    organizer: 'คณะกรรมการบริหารความเสี่ยงและความปลอดภัยผู้ป่วย (RMC)',
    scope: 'internal',
    yearBe: '2568',
    imageUrl: '/assets/landing/repo-pdca.jpg',
    note: 'ป้องกันความคลาดเคลื่อนการบริหารยาระดับ C–F ได้ 100% ตลอด 12 เดือน',
  },
  {
    id: 'award-showcase-external-1',
    awardTitle: 'รางวัลเหรียญทอง (Gold Award) ระดับประเทศ ประเภท CQI',
    projectCode: 'QC-2568-032',
    projectTitle: 'Smart ER Fast Track สำหรับผู้ป่วยโรคหลอดเลือดสมองเฉียบพลัน (Stroke)',
    department: 'แผนกฉุกเฉิน (Emergency Room)',
    venueTitle: 'Thailand Quality & Healthcare Innovation Forum 2025',
    organizer: 'สถาบันรับรองคุณภาพสถานพยาบาล (สรพ.)',
    scope: 'external',
    yearBe: '2568',
    imageUrl: '/assets/bangkok-hospital-phuket.webp',
    note: 'ลดระยะเวลา Door-to-Needle เหลือเฉลี่ย 28 นาที ต่ำกว่าเกณฑ์มาตรฐานสากล',
  },
  {
    id: 'award-showcase-external-2',
    awardTitle: 'รางวัลดีเด่น ด้านนวัตกรรมดิจิทัลและสารสนเทศสุขภาพ',
    projectCode: 'QC-2568-041',
    projectTitle: 'Clinical Quality Indicator Dashboard ติดตามตัวชี้วัดความปลอดภัยแบบเรียลไทม์',
    department: 'ศูนย์พัฒนาคุณภาพและเทคโนโลยีสารสนเทศ',
    venueTitle: 'BDMS Innovation & Quality Showcase 2025',
    organizer: 'เครือโรงพยาบาลกรุงเทพดุสิตเวชการ (BDMS)',
    scope: 'external',
    yearBe: '2568',
    imageUrl: '/assets/landing/repo-digital.jpg',
    note: 'เชื่อมโยงข้อมูล KPI ทางคลินิกกว่า 35 ตัวชี้วัด ลดเวลาจัดทำรายงาน 65%',
  },
  {
    id: 'award-showcase-internal-3',
    awardTitle: 'รางวัลชมเชย ด้านกระบวนการ Lean และลดระยะเวลารอคอย',
    projectCode: 'QC-2568-053',
    projectTitle: 'OPD Fast & Smart Queue ระบบนัดหมายและติดตามคิวรับยาผ่านมือถือ',
    department: 'กลุ่มงานผู้ป่วยนอกและเภสัชกรรม',
    venueTitle: 'BPK Quality & Innovation Award 2025',
    organizer: 'ศูนย์พัฒนาคุณภาพ โรงพยาบาลกรุงเทพภูเก็ต',
    scope: 'internal',
    yearBe: '2568',
    imageUrl: '/assets/landing/repo-coaching.jpg',
    note: 'ลดระยะเวลารอคอยเฉลี่ยของผู้ป่วยนอกลง 34% พร้อมคะแนนความพึงพอใจ 96.4%',
  },
  {
    id: 'award-showcase-external-3',
    awardTitle: 'รางวัลรองชนะเลิศอันดับ 1 ประเภท Lean Service Management',
    projectCode: 'QC-2568-067',
    projectTitle: 'การจัดการห่วงโซ่อุปทานห้องผ่าตัดและเครื่องมือแพทย์แบบ Zero-Delay',
    department: 'แผนกห้องผ่าตัดและหน่วยจ่ายกลาง (OR & CSSD)',
    venueTitle: 'National Hospital Lean & Kaizen Award 2025',
    organizer: 'สมาคมส่งเสริมคุณภาพและนวัตกรรมโรงพยาบาล',
    scope: 'external',
    yearBe: '2568',
    imageUrl: '/assets/landing/repo-showcase.jpg',
    note: 'เพิ่มความพร้อมใช้งานชุดเครื่องมือผ่าตัดทันเวลาเป็น 99.6%',
  },
];

function extractYearBe(dateStr?: string): string {
  if (!dateStr) return '2569';
  const y = new Date(dateStr).getFullYear();
  if (Number.isNaN(y)) return '2569';
  return String(y > 2400 ? y : y + 543);
}

export function LandingAwardsSection() {
  const { t } = useLanguage();
  const [scopeFilter, setScopeFilter] = useState<'all' | VenueScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [selectedAward, setSelectedAward] = useState<AwardShowcaseItem | null>(null);

  const awards = useMemo<AwardShowcaseItem[]>(() => {
    const subs = loadContestSubmissions();
    const liveAwarded: AwardShowcaseItem[] = subs
      .filter((s) => s.resultStatus === 'awarded' || s.resultStatus === 'shortlisted')
      .map((s, idx) => ({
        id: s.id,
        awardTitle:
          s.awardTitle?.trim() ||
          (s.resultStatus === 'awarded'
            ? 'รางวัลผลงานคุณภาพดีเด่น'
            : 'ผ่านการคัดเลือกรอบสุดท้าย (Finalist)'),
        projectCode: s.projectCode,
        projectTitle: s.projectTitle,
        department: s.department,
        venueTitle: s.venueTitle,
        organizer: s.venueOrganizer,
        scope: s.venueScope,
        yearBe: extractYearBe(s.updatedAt || s.submittedAt),
        imageUrl: AWARD_COVER_IMAGES[idx % AWARD_COVER_IMAGES.length],
        note: s.resultNote,
      }));

    const existingCodes = new Set(liveAwarded.map((item) => item.projectCode));
    const merged = [...liveAwarded];
    for (const fallback of FALLBACK_SHOWCASE_AWARDS) {
      if (!existingCodes.has(fallback.projectCode)) {
        merged.push(fallback);
        existingCodes.add(fallback.projectCode);
      }
    }
    return merged;
  }, []);

  const filteredAwards = useMemo(() => {
    if (scopeFilter === 'all') return awards;
    return awards.filter((a) => a.scope === scopeFilter);
  }, [awards, scopeFilter]);

  const totalSlides = filteredAwards.length;
  const safeIndex = totalSlides > 0 ? ((activeIndex % totalSlides) + totalSlides) % totalSlides : 0;
  const prevIndex = totalSlides > 0 ? (safeIndex - 1 + totalSlides) % totalSlides : 0;
  const nextIndex = totalSlides > 0 ? (safeIndex + 1) % totalSlides : 0;

  const currentItem = filteredAwards[safeIndex];
  const prevItem = totalSlides > 1 ? filteredAwards[prevIndex] : undefined;
  const nextItem = totalSlides > 2 ? filteredAwards[nextIndex] : totalSlides === 2 ? filteredAwards[nextIndex] : undefined;

  const goPrev = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const goNext = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  return (
    <section id="awards" className="scroll-mt-24 py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0A1F44] sm:text-[28px]">
              <span
                aria-hidden="true"
                className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
              />
              <span>{t('รางวัลที่ได้รับ', 'Awards & Recognition')}</span>
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {t(
                'ผลงานคุณภาพและนวัตกรรมที่ได้รับรางวัลเชิดชูเกียรติทั้งระดับโรงพยาบาลและระดับประเทศ',
                'Quality improvement and innovation achievements recognized at hospital and national stages.',
              )}
            </p>
          </div>

          {/* Scope Filter Pills */}
          <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#DCE5F0] bg-[#FFFFFF] p-1 shadow-[0_6px_18px_-8px_rgba(10,31,68,0.12)]">
            {(
              [
                { id: 'all', label: t('ทั้งหมด', 'All') },
                { id: 'internal', label: t('เวทีภายใน', 'Internal') },
                { id: 'external', label: t('เวทีภายนอก', 'External') },
              ] as const
            ).map((tab) => {
              const active = scopeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setScopeFilter(tab.id);
                    setActiveIndex(0);
                    setShowAllGrid(false);
                  }}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#0A1F44] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0A1F44]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center-Stage Coverflow Carousel */}
        {totalSlides === 0 || !currentItem ? (
          <div className="mt-8 rounded-2xl border border-[#EEF2F6] bg-[#FFFFFF] p-10 text-center text-sm text-slate-500">
            {t('ยังไม่มีรายการรางวัลในหมวดหมู่นี้', 'No awards in this category yet.')}
          </div>
        ) : (
          <div className="relative mx-auto mt-8 max-w-[1140px] py-2">
            <div className="relative flex items-center justify-center">
              {/* Left Peek Card (Desktop) */}
              {prevItem && totalSlides > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t('ดูรางวัลก่อนหน้า', 'Previous award')}
                  className="group absolute left-0 z-10 hidden w-[36%] cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#FFFFFF] text-left opacity-85 shadow-[0_14px_34px_-16px_rgba(10,31,68,0.14)] transition-all duration-300 hover:opacity-100 md:block"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={prevItem.imageUrl}
                      alt={prevItem.awardTitle}
                      onError={(e) => {
                        e.currentTarget.src = '/assets/bangkok-hospital-phuket.webp';
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="border-t border-[#E6EDF5] px-4 py-3">
                    <p className="truncate text-xs font-bold text-[#0A1F44]">
                      {prevItem.awardTitle}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {prevItem.department}
                    </p>
                  </div>
                </button>
              )}

              {/* Right Peek Card (Desktop) */}
              {nextItem && totalSlides > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t('ดูรางวัลถัดไป', 'Next award')}
                  className="group absolute right-0 z-10 hidden w-[36%] cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#FFFFFF] text-left opacity-85 shadow-[0_14px_34px_-16px_rgba(10,31,68,0.14)] transition-all duration-300 hover:opacity-100 md:block"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={nextItem.imageUrl}
                      alt={nextItem.awardTitle}
                      onError={(e) => {
                        e.currentTarget.src = '/assets/bangkok-hospital-phuket.webp';
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="border-t border-[#E6EDF5] px-4 py-3">
                    <p className="truncate text-xs font-bold text-[#0A1F44]">
                      {nextItem.awardTitle}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {nextItem.department}
                    </p>
                  </div>
                </button>
              )}

              {/* Center Active Spotlight Card */}
              <div className="relative z-20 w-full md:w-[56%]">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={currentItem.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    onClick={() => setSelectedAward(currentItem)}
                    className="group relative cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#FFFFFF] shadow-[0_24px_56px_-18px_rgba(10,31,68,0.22)]"
                  >
                    <div className="relative h-[220px] w-full overflow-hidden bg-slate-100 sm:h-[280px] lg:h-[310px]">
                      <img
                        src={currentItem.imageUrl}
                        alt={currentItem.awardTitle}
                        onError={(e) => {
                          e.currentTarget.src = '/assets/bangkok-hospital-phuket.webp';
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A1F44]/60 via-[#0A1F44]/15 to-transparent"
                      />
                    </div>

                    <div className="border-t-2 border-[#0A1F44] p-5 sm:p-6">
                      {/* Top Badge Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson-200/80 bg-[#FFF5F6] px-3 py-1 text-xs font-bold text-[#C8102E]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" aria-hidden="true" />
                          <span>
                            {currentItem.scope === 'external'
                              ? t('เวทีภายนอก', 'External Award')
                              : t('เวทีภายใน', 'Internal Award')}
                          </span>
                        </span>

                        <span className="rounded-full bg-[#0A1F44] px-3 py-1 font-mono text-xs font-bold text-white tabular-nums shadow-2xs">
                          {currentItem.projectCode} · {t('ปี', 'FY')} {currentItem.yearBe}
                        </span>
                      </div>

                      {/* Award Title */}
                      <h3 className="mt-3 text-lg font-bold leading-snug text-[#C8102E] transition-colors group-hover:text-[#A60D25] sm:text-xl">
                        {currentItem.awardTitle}
                      </h3>

                      {/* Subtitle + Action Link */}
                      <div className="mt-1.5 flex items-center justify-between gap-4">
                        <p className="min-w-0 truncate text-xs text-slate-600 sm:text-sm">
                          {currentItem.projectTitle} · {currentItem.department}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#C8102E] transition-transform group-hover:translate-x-0.5">
                          <span>{t('ดูรายละเอียด', 'View Details')}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                </AnimatePresence>
              </div>

              {/* Floating Circular Left / Right Arrows */}
              {totalSlides > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={t('สไลด์ก่อนหน้า', 'Previous slide')}
                    className="absolute top-[42%] left-2 z-30 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0A1F44] shadow-[0_8px_24px_rgba(10,31,68,0.16)] transition-all hover:scale-105 hover:bg-[#0A1F44] hover:text-white md:left-[8%]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={t('สไลด์ถัดไป', 'Next slide')}
                    className="absolute top-[42%] right-2 z-30 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0A1F44] shadow-[0_8px_24px_rgba(10,31,68,0.16)] transition-all hover:scale-105 hover:bg-[#0A1F44] hover:text-white md:right-[8%]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Pagination Indicator */}
            {totalSlides > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                {filteredAwards.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Award ${idx + 1}`}
                      className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-7 bg-[#C8102E]'
                          : 'w-2 bg-slate-400/60 hover:bg-slate-500'
                      }`}
                    />
                  );
                })}
              </div>
            )}

            {/* All Awards 4-Column Grid */}
            <div className="mt-10">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#0A1F44] sm:text-lg">
                  {t('รายการรางวัลทั้งหมด', 'All Awards')} ({filteredAwards.length})
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {(showAllGrid ? filteredAwards : filteredAwards.slice(0, 4)).map((item, idx) => {
                  const isExternal = item.scope === 'external';
                  return (
                    <article
                      key={`grid-${item.id}`}
                      onClick={() => {
                        setActiveIndex(idx);
                        setSelectedAward(item);
                      }}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white shadow-[0_14px_34px_-16px_rgba(10,31,68,0.12)] transition-all duration-200 hover:-translate-y-1 hover:border-[#0A1F44]/30 hover:shadow-[0_20px_40px_-16px_rgba(10,31,68,0.18)]"
                    >
                      <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                        <img
                          src={item.imageUrl}
                          alt={item.awardTitle}
                          onError={(e) => {
                            e.currentTarget.src = '/assets/bangkok-hospital-phuket.webp';
                          }}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0A1F44]/40 to-transparent"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between border-t-2 border-[#0A1F44] p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isExternal
                                  ? 'bg-[#FFF5F6] text-[#C8102E] ring-1 ring-crimson-200/70'
                                  : 'bg-[#0A1F44]/[0.07] text-[#0A1F44] ring-1 ring-[#0A1F44]/15'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isExternal ? 'bg-[#C8102E]' : 'bg-[#0A1F44]'
                                }`}
                                aria-hidden="true"
                              />
                              <span>
                                {isExternal ? t('เวทีภายนอก', 'External') : t('เวทีภายใน', 'Internal')}
                              </span>
                            </span>
                            <span className="font-mono text-xs font-bold text-[#C8102E] tabular-nums">
                              {item.yearBe}
                            </span>
                          </div>

                          <h4 className="mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-[#0A1F44] transition-colors group-hover:text-[#C8102E]">
                            {item.awardTitle}
                          </h4>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                            {item.projectTitle}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E6EDF5] pt-3">
                          <span className="font-mono text-[11px] font-bold text-[#0A1F44]">
                            {item.projectCode}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C8102E] transition-transform group-hover:translate-x-0.5">
                            <span>{t('ดูรายละเอียด', 'Details')}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredAwards.length > 4 && (
                <div className="mt-7 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllGrid((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DCE5F0] bg-white px-6 py-2.5 text-xs font-bold text-[#0A1F44] shadow-[0_8px_20px_-8px_rgba(10,31,68,0.16)] transition-all hover:border-[#0A1F44] hover:bg-[#0A1F44] hover:text-white"
                  >
                    <span>
                      {showAllGrid
                        ? t('ย่อรายการ', 'Show less')
                        : t('ดูเพิ่มเติม', 'Show more')}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Award Detail Modal */}
      {selectedAward && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedAward(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 w-full overflow-hidden bg-slate-100">
              <img
                src={selectedAward.imageUrl}
                alt={selectedAward.awardTitle}
                onError={(e) => {
                  e.currentTarget.src = '/assets/bangkok-hospital-phuket.webp';
                }}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedAward(null)}
                aria-label={t('ปิดหน้าต่าง', 'Close')}
                className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-navy-950 shadow-sm hover:bg-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#C8102E] px-3 py-1 text-xs font-bold text-white shadow-sm">
                {selectedAward.scope === 'external' ? (
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {selectedAward.projectCode} · {t('ปี', 'FY')} {selectedAward.yearBe}
                </span>
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-bold text-[#C8102E]">{selectedAward.awardTitle}</h3>
              <p className="mt-1.5 text-sm font-bold text-[#0A1F44]">
                {selectedAward.projectTitle}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {selectedAward.venueTitle} · {selectedAward.department}
              </p>
              {selectedAward.note && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {selectedAward.note}
                </p>
              )}
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedAward(null)}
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
