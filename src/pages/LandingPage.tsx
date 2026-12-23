import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Lightbulb,
  LogIn,
  Mail,
  MapPin,
  Phone,
  Settings,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LandingAwardsSection } from '../components/landing/LandingAwardsSection';
import { LandingDashboardSection } from '../components/landing/LandingDashboardSection';
import { LandingNewsFaqSection } from '../components/landing/LandingNewsFaqSection';
import { LandingRepositorySection } from '../components/landing/LandingRepositorySection';
import { LandingStatusSection } from '../components/landing/LandingStatusSection';
import { BrandLogo } from '../components/ui/BrandLogo';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import { PublicNavbar, type PublicSectionKey } from '../components/ui/PublicNavbar';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import type { QualityProject, UploadedFileMeta } from '../types/quality';
import { PDCA_STEPS_META } from '../utils/workflowEngine';

interface HeroSlide {
  id: string;
  imageUrl: string;
  badge: string;
  enBadge: string;
  headlineTop: string;
  enHeadlineTop: string;
  headlinePre: string;
  enHeadlinePre: string;
  headlineHighlight: string;
  enHeadlineHighlight: string;
  headlinePost: string;
  enHeadlinePost: string;
  subtitle: string;
  enSubtitle: string;
  objectPosition?: string;
}

const TRACKED_SECTIONS: PublicSectionKey[] = [
  'home',
  'pdca',
  'status',
  'repository',
  'dashboard',
  'awards',
];

const PDCA_NODES = [
  {
    step: 1,
    code: 'PLAN',
    label: 'วางแผนโครงการ',
    enLabel: 'Project Planning',
    icon: ClipboardList,
  },
  {
    step: 2,
    code: 'DO',
    label: 'ดำเนินงาน',
    enLabel: 'Implementation',
    icon: Settings,
  },
  {
    step: 3,
    code: 'STUDY',
    label: 'ประเมินผล',
    enLabel: 'Evaluation',
    icon: BarChart3,
  },
  {
    step: 4,
    code: 'CLOSED',
    label: 'สรุปและต่อยอด',
    enLabel: 'Close & Sustain',
    icon: Trophy,
  },
] as const;

export function LandingPage() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser, heroBanners } = useQuality();

  const [activeSection, setActiveSection] = useState<PublicSectionKey>('home');
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [pdcaExpanded, setPdcaExpanded] = useState(false);
  const [selectedPdcaStep, setSelectedPdcaStep] = useState<number>(1);
  const [previewTarget, setPreviewTarget] = useState<{
    project: QualityProject;
    file: UploadedFileMeta;
  } | null>(null);

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin/home'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard'
    : '/login';

  // Primary photorealistic innovation slide + secondary slides
  const heroSlides = useMemo<HeroSlide[]>(() => {
    const baseSlide: HeroSlide = {
      id: 'hero-primary-innovation',
      imageUrl: '/assets/landing/hero-innovation.jpg',
      badge: 'INNOVATION FOR BETTER HEALTHCARE',
      enBadge: 'INNOVATION FOR BETTER HEALTHCARE',
      headlineTop: 'เปลี่ยนแนวคิด',
      enHeadlineTop: 'Transform Ideas',
      headlinePre: 'สู่การพัฒนา',
      enHeadlinePre: 'Into Sustainable ',
      headlineHighlight: 'คุณภาพ',
      enHeadlineHighlight: 'Quality',
      headlinePost: 'ที่ยั่งยืน',
      enHeadlinePost: ' Care',
      subtitle:
        'พื้นที่รวบรวมและบริหารจัดการผลงานพัฒนาคุณภาพของโรงพยาบาล ส่งเสริมการสร้างสรรค์นวัตกรรม เพื่อสุขภาพที่ดีกว่าในอนาคต',
      enSubtitle:
        'A unified platform for hospital quality improvement and healthcare innovation—from PDCA planning to award-winning clinical impact.',
      objectPosition: 'center right',
    };

    const secondSlide: HeroSlide = {
      id: 'hero-hospital-excellence',
      imageUrl: '/assets/bangkok-hospital-phuket.webp',
      badge: 'BANGKOK HOSPITAL PHUKET · QUALITY CENTER',
      enBadge: 'BANGKOK HOSPITAL PHUKET · QUALITY CENTER',
      headlineTop: 'มาตรฐานคุณภาพ',
      enHeadlineTop: 'Clinical Excellence',
      headlinePre: 'ขับเคลื่อนด้วย',
      enHeadlinePre: 'Powered by ',
      headlineHighlight: 'นวัตกรรม',
      enHeadlineHighlight: 'PDCA',
      headlinePost: 'องค์กร',
      enHeadlinePost: ' Innovation',
      subtitle:
        'ติดตามความคืบหน้าโครงการ รับคำแนะนำจาก Working Team และต่อยอดผลงานคุณภาพสู่เวทีประกวดระดับโรงพยาบาลและระดับประเทศ',
      enSubtitle:
        'Track every PDCA milestone, receive Working Team coaching, and elevate hospital projects to national recognition.',
      objectPosition: 'center center',
    };

    const customSlides: HeroSlide[] = heroBanners
      .filter(
        (b) =>
          b.imageUrl &&
          !b.imageUrl.includes('hero_navy_red_pdca') &&
          !b.imageUrl.includes('announcement_submission') &&
          !b.imageUrl.includes('announcement_coaching'),
      )
      .map((b) => ({
        id: b.id,
        imageUrl: b.imageUrl,
        badge: 'BPK INNOVATION CONCEPTUAL',
        enBadge: 'BPK INNOVATION CONCEPTUAL',
        headlineTop: b.title || 'เปลี่ยนแนวคิด',
        enHeadlineTop: b.title || 'Transform Ideas',
        headlinePre: 'สู่การพัฒนา',
        enHeadlinePre: 'Toward ',
        headlineHighlight: 'คุณภาพ',
        enHeadlineHighlight: 'Quality',
        headlinePost: 'ที่ยั่งยืน',
        enHeadlinePost: ' Excellence',
        subtitle:
          'พื้นที่รวบรวมและบริหารจัดการผลงานพัฒนาคุณภาพของโรงพยาบาล ส่งเสริมการสร้างสรรค์นวัตกรรม เพื่อสุขภาพที่ดีกว่าในอนาคต',
        enSubtitle:
          'Centralized hospital quality improvement platform supporting PDCA workflows and contest submissions.',
        objectPosition: 'center center',
      }));

    return [
      baseSlide,
      secondSlide,
      {
        id: 'hero-contest-stage',
        imageUrl: '/assets/landing/repo-showcase.jpg',
        badge: 'QUALITY & INNOVATION CONTEST',
        enBadge: 'QUALITY & INNOVATION CONTEST',
        headlineTop: 'ต่อยอดผลงาน',
        enHeadlineTop: 'Showcase Impact',
        headlinePre: 'สู่เวที',
        enHeadlinePre: 'Across ',
        headlineHighlight: 'ประกวด',
        enHeadlineHighlight: 'Award',
        headlinePost: 'ระดับประเทศ',
        enHeadlinePost: ' Stages',
        subtitle:
          'รองรับการส่งผลงานเข้าประกวดทั้งเวทีภายในและภายนอก พร้อมคลังผลงานคุณภาพและแดชบอร์ดสรุปผลครบในหน้าเดียว',
        enSubtitle:
          'Submit to internal and external innovation contests, explore published best practices, and monitor live analytics in one page.',
        objectPosition: 'center center',
      },
      ...customSlides,
    ];
  }, [heroBanners]);

  useEffect(() => {
    if (activeSlide >= heroSlides.length) setActiveSlide(0);
  }, [activeSlide, heroSlides.length]);

  useEffect(() => {
    if (isHeroPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isHeroPaused, heroSlides.length]);

  const scrollToSection = useCallback((sectionId: PublicSectionKey | 'about') => {
    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveSection('home');
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (TRACKED_SECTIONS.includes(sectionId as PublicSectionKey)) {
        setActiveSection(sectionId as PublicSectionKey);
      }
    }
  }, []);

  // Scroll to hash on initial mount / route change (e.g. /#dashboard, /#status, /#repository)
  useEffect(() => {
    if (!hash) return;
    const rawId = hash.replace('#', '');
    const aliasMap: Record<string, PublicSectionKey | 'about'> = {
      top: 'home',
      home: 'home',
      workflow: 'pdca',
      pdca: 'pdca',
      rules: 'about',
      about: 'about',
      awards: 'awards',
      status: 'status',
      repository: 'repository',
      dashboard: 'dashboard',
    };
    const resolved = aliasMap[rawId];
    if (!resolved) return;
    const timer = window.setTimeout(() => {
      scrollToSection(resolved);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hash, scrollToSection]);

  // Live Scroll-Spy for top navbar active crimson underline
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 140;
      if (window.scrollY < 160) {
        setActiveSection('home');
        return;
      }
      let current: PublicSectionKey = 'home';
      for (const secId of TRACKED_SECTIONS) {
        const el = document.getElementById(secId);
        if (el && el.offsetTop <= scrollPos) {
          current = secId;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const currentHero = heroSlides[activeSlide] ?? heroSlides[0];
  const activePdcaMeta =
    PDCA_STEPS_META.find((s) => s.step === selectedPdcaStep) ?? PDCA_STEPS_META[0];
  const activePdcaSubSteps = (
    lang === 'en' ? activePdcaMeta.enSubtitle : activePdcaMeta.subtitle
  )
    .split(' → ')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0A1F44]">
      {/* Sticky Single-Page Top Navigation */}
      <PublicNavbar active={activeSection} onNavigateSection={scrollToSection} />

      <main className="flex-1">
        {/* ============================================================
            1. HERO BANNER CAROUSEL (#home)
           ============================================================ */}
        <section
          id="home"
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          className="relative overflow-hidden bg-[#081A3D] text-white"
        >
          {/* Full-Bleed Background Slide Layer */}
          <div className="relative min-h-[470px] w-full sm:min-h-[520px] lg:min-h-[540px]">
            {heroSlides.map((slide, idx) => {
              const isCurrent = idx === activeSlide;
              return (
                <div
                  key={slide.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    isCurrent ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                >
                  <img
                    src={slide.imageUrl}
                    alt={lang === 'en' ? slide.enHeadlineTop : slide.headlineTop}
                    style={{ objectPosition: slide.objectPosition ?? 'center right' }}
                    className="h-full w-full object-cover"
                  />
                  {/* Smooth Navy Scrim for Crisp Left Typography */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#071838] via-[#0A2049]/92 via-44% to-[#0A2049]/15"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#071838]/75 via-transparent to-[#071838]/30"
                  />
                </div>
              );
            })}

            {/* Signature Diagonal Crimson & White Corner Ribbons (matches mockup) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-16 z-10 h-20 w-[44%] -rotate-[4deg] bg-gradient-to-r from-[#C8102E] to-[#E11D48] opacity-95"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-12 z-10 h-16 w-[46%] -rotate-[4deg] bg-[#081A3D]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-6 z-10 h-24 w-72 -rotate-[22deg] bg-[#C8102E] shadow-lg"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -bottom-12 z-10 h-24 w-72 -rotate-[22deg] bg-[#081A3D]"
            />

            {/* Hero Foreground Content */}
            <div className="relative z-20 mx-auto flex min-h-[470px] max-w-[1280px] items-center px-10 py-14 sm:min-h-[520px] sm:px-14 lg:min-h-[540px] lg:px-16">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentHero.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="max-w-xl"
                >
                  <span className="inline-block rounded-full bg-[#C8102E] px-4 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase shadow-md sm:text-xs">
                    {lang === 'en' ? currentHero.enBadge : currentHero.badge}
                  </span>

                  <h1 className="mt-5 text-3xl font-extrabold leading-[1.18] tracking-tight text-white sm:text-5xl lg:text-[52px]">
                    <span className="block">
                      {lang === 'en' ? currentHero.enHeadlineTop : currentHero.headlineTop}
                    </span>
                    <span className="mt-1 block">
                      {lang === 'en' ? currentHero.enHeadlinePre : currentHero.headlinePre}
                      <span className="text-[#EF233C]">
                        {lang === 'en'
                          ? currentHero.enHeadlineHighlight
                          : currentHero.headlineHighlight}
                      </span>
                      {lang === 'en' ? currentHero.enHeadlinePost : currentHero.headlinePost}
                    </span>
                  </h1>

                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200/95 sm:text-base">
                    {lang === 'en' ? currentHero.enSubtitle : currentHero.subtitle}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => navigate(dashboardPath)}
                      className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8102E] px-7 text-sm font-bold text-white shadow-[0_12px_28px_-6px_rgba(200,16,46,0.65)] transition-all hover:bg-[#A60D25] active:scale-[0.98]"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {currentUser
                          ? t('ไปยังพื้นที่ทำงานของฉัน', 'Go to Workspace')
                          : t('เข้าสู่ระบบ', 'Sign In')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToSection('about')}
                      className="inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/60 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-xs transition-all hover:border-white hover:bg-white/20 active:scale-[0.98]"
                    >
                      <span>{t('เรียนรู้เพิ่มเติม', 'Learn More')}</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Carousel Left / Right Circular Arrows */}
            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                  }
                  aria-label={t('สไลด์ก่อนหน้า', 'Previous slide')}
                  className="absolute top-1/2 left-3 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#0A1F44] shadow-md transition-all hover:scale-105 hover:bg-white sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                  aria-label={t('สไลด์ถัดไป', 'Next slide')}
                  className="absolute top-1/2 right-3 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#0A1F44] shadow-md transition-all hover:scale-105 hover:bg-white sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}

            {/* Carousel Pagination Dots */}
            {heroSlides.length > 1 && (
              <div
                className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5"
                role="tablist"
                aria-label={t('เลือกสไลด์', 'Select hero slide')}
              >
                {heroSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeSlide}
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 ${
                      idx === activeSlide
                        ? 'w-7 bg-[#E11D48] shadow-sm'
                        : 'w-2.5 bg-white/60 hover:bg-white'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ============================================================
            2. ABOUT SECTION (#about) — เกี่ยวกับ BPK Innovation Conceptual
           ============================================================ */}
        <section id="about" className="scroll-mt-24 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left: Hospital Building Photo with Signature Slanted Crimson Stripe */}
              <div className="relative lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-slate-100 shadow-[0_18px_40px_-20px_rgba(9,24,48,0.28)]">
                  {/* Trailing Crimson Diagonal Ribbon */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-tr from-[#C8102E] to-[#E11D48]"
                    style={{ clipPath: 'polygon(86% 0, 92% 0, 100% 100%, 94% 100%)' }}
                  />
                  <div
                    className="relative aspect-[16/10] w-full overflow-hidden"
                    style={{ clipPath: 'polygon(0 0, 88% 0, 97% 100%, 0 100%)' }}
                  >
                    <img
                      src="/assets/bangkok-hospital-phuket.webp"
                      alt="Bangkok Hospital Phuket"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Heading + Description + 3 Clean Icon Pillars */}
              <div className="lg:col-span-7">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0A1F44] sm:text-[28px]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                  />
                  <span>
                    {t(
                      'เกี่ยวกับ BPK Innovation Conceptual',
                      'About BPK Innovation Conceptual',
                    )}
                  </span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  {t(
                    'พื้นที่รวบรวมผลงานและบริหารจัดการผลงานพัฒนาคุณภาพของโรงพยาบาล เพื่อส่งเสริมการคิดค้นนวัตกรรม และพัฒนาระบบบริการสุขภาพอย่างยั่งยืน',
                    'A dedicated hub for hospital quality improvement projects—fostering clinical innovation, structured management, and continuous healthcare excellence.',
                  )}
                </p>

                <div className="mt-7 grid grid-cols-1 divide-y divide-slate-200 rounded-2xl border border-slate-100 bg-slate-50/50 py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:bg-transparent sm:border-0 sm:py-0">
                  {[
                    {
                      icon: Lightbulb,
                      title: 'Innovation',
                      desc: t('ส่งเสริมความคิดสร้างสรรค์', 'Inspiring creative solutions'),
                    },
                    {
                      icon: Settings,
                      title: 'Management',
                      desc: t('บริหารจัดการโครงการอย่างเป็นระบบ', 'Structured PDCA governance'),
                    },
                    {
                      icon: TrendingUp,
                      title: 'Quality',
                      desc: t('พัฒนาคุณภาพอย่างต่อเนื่อง', 'Continuous clinical quality'),
                    },
                  ].map((pillar) => {
                    const PillarIcon = pillar.icon;
                    return (
                      <div
                        key={pillar.title}
                        className="flex flex-col items-center px-4 py-4 text-center sm:py-2"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-crimson-50 text-[#C8102E]">
                          <PillarIcon className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-[#0A1F44]">{pillar.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{pillar.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            3. PDCA WORKFLOW SECTION (#pdca) — ขั้นตอนการพัฒนาผลงาน
           ============================================================ */}
        <section id="pdca" className="scroll-mt-24 bg-white py-4 sm:py-6">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-slate-200/80 bg-[#F3F6FB] px-6 py-8 shadow-[0_6px_26px_-16px_rgba(9,24,48,0.12)] sm:px-10 sm:py-10">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                {/* Left Title + Crimson CTA */}
                <div className="lg:col-span-4">
                  <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0A1F44] sm:text-[26px]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-6 w-1.5 -skew-x-18 rounded-xs bg-[#C8102E]"
                    />
                    <span>{t('ขั้นตอนการพัฒนาผลงาน', 'Project Workflow')}</span>
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {t(
                      'ตามแนวทาง PDCA เพื่อการพัฒนาคุณภาพอย่างยั่งยืน',
                      'Following the 4-stage PDCA methodology for sustainable quality improvement.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPdcaExpanded((prev) => !prev)}
                    className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#C8102E] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(200,16,46,0.55)] transition-all hover:bg-[#A60D25] active:scale-[0.98]"
                  >
                    <span>
                      {pdcaExpanded
                        ? t('ซ่อนรายละเอียดขั้นตอน', 'Hide Stage Details')
                        : t('ดูรายละเอียดทั้งหมด', 'View All Details')}
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${pdcaExpanded ? 'rotate-90' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Right 4 Circular Numbered PDCA Nodes */}
                <div className="lg:col-span-8">
                  <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:justify-between sm:gap-2">
                    {PDCA_NODES.map((node, idx) => {
                      const NodeIcon = node.icon;
                      const isSelected = pdcaExpanded && selectedPdcaStep === node.step;
                      return (
                        <div key={node.code} className="flex items-center justify-center sm:flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPdcaStep(node.step);
                              setPdcaExpanded(true);
                            }}
                            className="group flex cursor-pointer flex-col items-center text-center focus:outline-none"
                          >
                            <div className="relative pt-2.5">
                              {/* Top Number Badge */}
                              <span
                                className={`absolute top-0 left-1/2 z-10 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full font-mono text-xs font-bold text-white shadow-xs transition-colors ${
                                  isSelected
                                    ? 'bg-[#C8102E]'
                                    : 'bg-[#0A1F44] group-hover:bg-[#C8102E]'
                                }`}
                              >
                                {node.step}
                              </span>
                              {/* Outer Circle */}
                              <div
                                className={`flex h-20 w-20 items-center justify-center rounded-full border-[2.5px] bg-white shadow-xs transition-all duration-200 sm:h-[88px] sm:w-[88px] ${
                                  isSelected
                                    ? 'scale-105 border-[#C8102E] text-[#C8102E] shadow-md'
                                    : 'border-[#0A1F44] text-[#0A1F44] group-hover:-translate-y-0.5 group-hover:border-[#C8102E] group-hover:text-[#C8102E]'
                                }`}
                              >
                                <NodeIcon className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.8} aria-hidden="true" />
                              </div>
                            </div>

                            <span className="mt-3 text-sm font-extrabold tracking-wide text-[#0A1F44]">
                              {node.code}
                            </span>
                            <span className="mt-0.5 text-xs font-medium text-slate-600">
                              {lang === 'en' ? node.enLabel : node.label}
                            </span>
                          </button>

                          {idx < PDCA_NODES.length - 1 && (
                            <ArrowRight
                              className="mx-1 hidden h-5 w-5 shrink-0 text-slate-400 sm:block"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Expandable PDCA Step Details */}
              <AnimatePresence>
                {pdcaExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.24, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="mt-7 border-t border-slate-200/90 pt-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-full bg-[#C8102E] px-3 py-1 font-mono text-xs font-bold text-white">
                            STEP 0{activePdcaMeta.step} · {activePdcaMeta.code}
                          </span>
                          <h3 className="text-base font-bold text-[#0A1F44]">
                            {lang === 'en' ? activePdcaMeta.enTitle : activePdcaMeta.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {PDCA_NODES.map((n) => (
                            <button
                              key={n.step}
                              type="button"
                              onClick={() => setSelectedPdcaStep(n.step)}
                              className={`cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] font-bold transition-colors ${
                                selectedPdcaStep === n.step
                                  ? 'bg-[#0A1F44] text-white'
                                  : 'bg-white text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {n.code}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {activePdcaSubSteps.map((sub, i) => (
                          <div
                            key={sub}
                            className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-crimson-50 font-mono text-xs font-bold text-[#C8102E]">
                              {i + 1}
                            </span>
                            <p className="text-xs leading-relaxed font-medium text-slate-700">
                              {sub}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5 font-medium text-navy-800">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          {t(
                            'ระบบควบคุมลำดับขั้นตอนทีละขั้น (Sequential Gate) พร้อมบันทึกประวัติเอกสารทุกเวอร์ชัน',
                            'Strict sequential PDCA gate control with automatic document version history.',
                          )}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ============================================================
            4. TRACK PROJECT STATUS (#status) — เช็คสถานะผลงาน
           ============================================================ */}
        <LandingStatusSection onPreviewFile={setPreviewTarget} />

        {/* ============================================================
            5. QUALITY REPOSITORY (#repository) — คลังผลงานคุณภาพ
           ============================================================ */}
        <LandingRepositorySection onPreviewFile={setPreviewTarget} />

        {/* ============================================================
            6. ANALYTICS DASHBOARD (#dashboard) — แดชบอร์ดภาพรวม
           ============================================================ */}
        <LandingDashboardSection onJumpToSection={scrollToSection} />

        {/* ============================================================
            7. AWARDS SHOWCASE (#awards) — รางวัลที่ได้รับ
           ============================================================ */}
        <LandingAwardsSection />

        {/* ============================================================
            8. NEWS & FAQ SPLIT (#news-faq) — ข่าวสารและประกาศ + คำถามที่พบบ่อย
           ============================================================ */}
        <LandingNewsFaqSection />
      </main>

      {/* ============================================================
          9. INSTITUTIONAL DEEP NAVY FOOTER (matches reference mockup)
         ============================================================ */}
      <footer className="relative overflow-hidden bg-[#0A1D42] pt-12 pb-10 text-white">
        {/* Subtle Hospital Architectural Line-Art Silhouette (Bottom Right) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 120"
          fill="none"
          className="pointer-events-none absolute right-6 bottom-10 hidden h-28 w-72 text-white/10 lg:block"
        >
          <path
            d="M10 115V45H65V20H145V45H190V32H255V60H310V115M10 115H310M85 38H125M105 28V48M28 60H48M28 75H48M28 90H48M80 65H130M80 82H130M80 99H130M205 52H240M205 68H240M205 84H240M270 76H295M270 92H295"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Bottom Crimson & White Sweeping Diagonal Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-r from-[#C8102E] via-[#C8102E]/90 to-[#C8102E]"
          style={{ clipPath: 'polygon(0 0, 34% 100%, 66% 100%, 100% 0, 100% 100%, 0 100%)' }}
        />

        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 pb-8 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <BrandLogo variant="footer" />
              <p className="mt-4 text-sm font-medium text-slate-300">
                {t('“นวัตกรรมเพื่อสุขภาพที่ดีกว่า”', '“Innovation for Better Healthcare”')}
              </p>
            </div>

            {/* Contact Column */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-bold text-white">{t('ติดต่อเรา', 'Contact Us')}</h3>
              <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>0-7636-1111 {t('ต่อ', 'ext.')} 1234</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>quality@bpk.co.th</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{t('โรงพยาบาลกรุงเทพภูเก็ต', 'Bangkok Hospital Phuket')}</span>
                </li>
              </ul>
            </div>

            {/* Quick Links Column */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold text-white">
                {t('ลิงก์ที่น่าสนใจ', 'Quick Links')}
              </h3>
              <ul className="mt-3.5 space-y-2 text-xs text-slate-300">
                {(
                  [
                    { id: 'home', label: t('หน้าหลัก', 'Home') },
                    { id: 'pdca', label: t('ขั้นตอน PDCA', 'PDCA Workflow') },
                    { id: 'awards', label: t('รางวัลที่ได้รับ', 'Awards') },
                    { id: 'repository', label: t('คลังผลงานคุณภาพ', 'Repository') },
                    { id: 'dashboard', label: t('แดชบอร์ด', 'Dashboard') },
                  ] as const
                ).map((link) => (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(link.id)}
                      className="cursor-pointer transition-colors hover:text-white"
                    >
                      • {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Sign-in + Social */}
            <div className="flex flex-col items-start gap-4 lg:col-span-3 lg:items-end">
              <button
                type="button"
                onClick={() => navigate(dashboardPath)}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8102E] px-7 text-sm font-bold text-white shadow-md transition-all hover:bg-[#A60D25]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {currentUser
                    ? t('พื้นที่ทำงาน', 'Workspace')
                    : t('เข้าสู่ระบบ', 'Sign In')}
                </span>
              </button>

              <div className="flex items-center gap-2.5">
                {[
                  { label: 'Facebook', text: 'f' },
                  { label: 'YouTube', text: '▶' },
                  { label: 'LINE', text: 'LINE' },
                ].map((social) => (
                  <button
                    key={social.label}
                    type="button"
                    aria-label={social.label}
                    onClick={() => scrollToSection('home')}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#0A1D42] transition-transform hover:scale-105"
                  >
                    {social.text}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-white/15 pt-5 text-center text-xs text-slate-300/85">
            © 2025 Bangkok Hospital Phuket. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Shared PDF Preview Modal for Status & Repository Sections */}
      {previewTarget && (
        <PdfPreviewModal
          project={previewTarget.project}
          file={previewTarget.file}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
