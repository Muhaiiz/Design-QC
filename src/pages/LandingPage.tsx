import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Megaphone,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { BTN } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { PDCA_STEPS_META } from '../utils/workflowEngine';

const GOVERNANCE_RULES = [
  {
    icon: Sparkles,
    title: 'อ่านเอกสารบทคัดย่ออัตโนมัติด้วย AI',
    enTitle: 'AI-Assisted Document Auto-Fill',
    description:
      'รองรับไฟล์ PDF และ Word (.docx/.doc) ช่วยดึงชื่อโครงการ หน่วยงาน รายชื่อสมาชิก และสรุปสาระสำคัญให้อัตโนมัติ',
    enDescription:
      'Supports PDF and Word (.docx/.doc) to extract project metadata, team members, and executive summaries automatically.',
  },
  {
    icon: MessageSquareText,
    title: 'เน้น Coaching มากกว่าการให้คะแนน',
    enTitle: 'Coaching-First Over Scoring',
    description:
      'ไม่มีการให้คะแนนตัวเลขหรือจัดอันดับผลงาน มุ่งเน้นการตรวจสอบคุณภาพและให้ข้อเสนอแนะเชิงสร้างสรรค์ระดับหน้าเอกสาร',
    enDescription:
      'No numeric scores or rankings—focused on quality screening and constructive page-level coaching feedback.',
  },
  {
    icon: Lock,
    title: 'ควบคุมลำดับ Workflow อย่างเคร่งครัด',
    enTitle: 'Strict Sequential Workflow Control',
    description:
      'ห้ามข้ามขั้นตอนของวงจร PDCA และห้ามส่งผลงานฉบับเต็มก่อนที่แผนงานจะผ่านการพิจารณาจาก Working Team',
    enDescription:
      'PDCA steps cannot be skipped, and full submissions remain locked until the plan is approved.',
  },
  {
    icon: Calendar,
    title: 'ติดตามสถานะและนัดหมายครบวงจร',
    enTitle: 'End-to-End Tracking & Scheduling',
    description:
      'ตรวจสอบความคืบหน้าได้แบบเรียลไทม์ พร้อมระบบจัดเก็บเอกสารฉบับสมบูรณ์และประวัติการทบทวนทุก Cycle',
    enDescription:
      'Real-time progress tracking with organized final deliverables and full revision history across every cycle.',
  },
];

const HERO_SLIDES = [
  {
    id: 'pdca-lifecycle',
    imageUrl: '/src/assets/images/hero_navy_red_pdca_1795077553232.jpg',
    imageAlt:
      'ภาพกราฟิกศูนย์พัฒนาคุณภาพโรงพยาบาลและวงจร PDCA โทนสีน้ำเงินเข้ม แดงสด และขาว',
    enImageAlt:
      'Hospital Quality Center and PDCA cycle illustration in deep navy, crimson, and white',
    title: 'PDCA 4-Step Quality Lifecycle',
    enTitle: 'PDCA 4-Step Quality Lifecycle',
    subtitle: 'Plan → Do → Study → Closed',
    enSubtitle: 'Plan → Do → Study → Closed',
    badge: '',
    enBadge: '',
    headline: '',
    enHeadline: '',
    body: '',
    enBody: '',
    linkTo: '',
    linkLabel: '',
    enLinkLabel: '',
    accent: 'navy' as const,
  },
  {
    id: 'announcement-submission-2569',
    imageUrl: '/src/assets/images/announcement_submission_2569.jpg',
    imageAlt: 'ภาพประกาศเปิดรับส่งบทคัดย่อโครงการพัฒนาคุณภาพ ประจำปี 2569',
    enImageAlt: '2026 Quality Improvement Project Submission Announcement',
    title: 'ประกาศเปิดรับผลงานคุณภาพ ประจำปี 2569',
    enTitle: '2026 Quality Project Submissions Open',
    subtitle: 'CQI · Kaizen · Lean · Innovation · R2R',
    enSubtitle: 'CQI · Kaizen · Lean · Innovation · R2R',
    badge: 'ประกาศสำคัญ',
    enBadge: 'Announcement',
    headline: 'เปิดรับส่งบทคัดย่อโครงการพัฒนาคุณภาพ ประจำปี 2569',
    enHeadline: '2026 Quality Improvement Abstract Submissions Now Open',
    body: 'ส่งบทคัดย่อ Step 1 ผ่านระบบได้แล้ววันนี้ พร้อมรับคำแนะนำแบบ Coaching',
    enBody: 'Submit Step 1 abstracts online and receive Coaching feedback.',
    linkTo: '/login',
    linkLabel: 'ส่งผลงานเลย',
    enLinkLabel: 'Submit Project',
    accent: 'crimson' as const,
  },
  {
    id: 'announcement-coaching-schedule',
    imageUrl: '/src/assets/images/announcement_coaching_schedule.jpg',
    imageAlt: 'ภาพกำหนดการนำเสนอผลงานและคลินิก Coaching ศูนย์พัฒนาคุณภาพ',
    enImageAlt: 'Quality Center Presentation and Coaching Schedule',
    title: 'กำหนดการนำเสนอและคลินิก Coaching',
    enTitle: 'Presentation & Coaching Schedule',
    subtitle: 'ตรวจสอบสถานะ · นัดหมายนำเสนอ',
    enSubtitle: 'Check Status · Presentation Slots',
    badge: 'กำหนดการ',
    enBadge: 'Schedule',
    headline: 'ติดตามวันนัดหมายนำเสนอแผน (Step 1) และฉบับสมบูรณ์ (Step 4)',
    enHeadline: 'Track Plan (Step 1) & Final (Step 4) Presentation Schedules',
    body: 'ค้นหาด้วยรหัสโครงการเพื่อตรวจสอบสถานะและดาวน์โหลดเอกสาร PDF',
    enBody: 'Search by project code to check status and download PDF documents.',
    linkTo: '/status',
    linkLabel: 'เช็คสถานะผลงาน',
    enLinkLabel: 'Check Status',
    accent: 'navy' as const,
  },
];

function SpotlightBentoCard({
  variant = 'light',
  delay = 0,
  className,
  children,
}: {
  variant?: 'dark' | 'light';
  delay?: number;
  className: string;
  children: ReactNode;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPos({ x, y, active: true });
  };

  const gradient =
    variant === 'dark'
      ? `radial-gradient(240px circle at ${pos.x}% ${pos.y}%, rgba(255,255,255,0.16), rgba(147,197,253,0.08) 40%, transparent 78%)`
      : `radial-gradient(240px circle at ${pos.x}% ${pos.y}%, rgba(186,230,253,0.34), rgba(219,234,254,0.18) 45%, transparent 78%)`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, active: false }))}
      className={className}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 blur-md transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: gradient,
        }}
      />
      {children}
    </motion.div>
  );
}

export function LandingPage() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser } = useQuality();
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [spotlight, setSpotlight] = useState({ x: 50, y: 40, active: false });
  const [stageSpotlight, setStageSpotlight] = useState({ x: 50, y: 50, active: false });

  const handleHeroMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const handleStageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setStageSpotlight({ x, y, active: true });
  };

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  useEffect(() => {
    if (isPaused || HERO_SLIDES.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const goToPrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goToNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const goToSlide = (index: number) => {
    setActiveSlide(index);
  };

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin/dashboard'
      : currentUser.role === 'judge'
        ? '/judge/dashboard'
        : '/user/dashboard'
    : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-navy-950">
      {/* Sticky Top Navbar */}
      <PublicNavbar active="home" />

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
          className="relative overflow-hidden bg-gradient-to-br from-[#08162C] via-[#112B54] to-[#1C437D] text-white"
        >
          {/* Mouse-follow Interactive Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,255,255,0.13), transparent 70%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-crimson-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-0 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="flex flex-col justify-center lg:col-span-5"
              >
                <p className="text-sm tracking-wide sm:text-[15px]">
                  <span className="font-bold text-white drop-shadow-xs">
                    {t('โรงพยาบาลกรุงเทพภูเก็ต', 'Bangkok Hospital Phuket')}
                  </span>
                  <span className="mx-2 font-bold text-crimson-400">/</span>
                  <span className="font-semibold text-sky-300">
                    {t('ศูนย์พัฒนาคุณภาพ', 'Quality Center')}
                  </span>
                </p>

                <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[40px] lg:leading-[1.18] [text-wrap:balance]">
                  {t(
                    'ระบบบริหารจัดการการส่งผลงานพัฒนาคุณภาพ',
                    'Quality Improvement Project Management System',
                  )}
                </h1>

                <p className="mt-4 text-sm leading-relaxed text-navy-100/85 sm:text-base">
                  {t(
                    'รองรับกระบวนการส่งผลงานคุณภาพโรงพยาบาล ตามวงจร PDCA 4 ขั้นตอนอย่างเป็นระบบ ตั้งแต่การส่งบทคัดย่อ การให้คำแนะนำแบบ Coaching ไปจนถึงการปิดโครงการสมบูรณ์',
                    'Designed for hospital quality improvement projects through a structured 4-step PDCA lifecycle—from abstract submission and coaching to project closure.',
                  )}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(dashboardPath)}
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-white px-5 py-2.5 text-center text-sm font-semibold text-navy-950 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-navy-50 active:scale-[0.985]"
                  >
                    <span>
                      {currentUser
                        ? t('ไปยังพื้นที่ทำงานของฉัน', 'Go to My Workspace')
                        : t('เข้าใช้งานระบบ', 'Get Started')}
                    </span>
                  </button>
                  <Link
                    to="/status"
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-all duration-150 hover:border-white/50 hover:bg-white/15 active:scale-[0.985]"
                  >
                    <Search className="h-4 w-4 text-sky-300" aria-hidden="true" />
                    <span>{t('เช็คสถานะผลงาน', 'Check Project Status')}</span>
                  </Link>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
                className="relative lg:col-span-7"
              >
                {/* Floating Ambient Shadow */}
                <motion.div
                  aria-hidden="true"
                  animate={{ scale: [1, 0.93, 1], opacity: [0.5, 0.3, 0.5] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -bottom-5 left-1/2 h-8 w-[84%] -translate-x-1/2 rounded-full bg-black/70 blur-2xl"
                />

                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  onMouseEnter={() => setIsPaused(true)}
                  onMouseLeave={() => setIsPaused(false)}
                  onFocus={() => setIsPaused(true)}
                  onBlur={() => setIsPaused(false)}
                  className="group relative"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white shadow-[0_32px_70px_-15px_rgba(0,0,0,0.65)] sm:aspect-[16/11]">
                    {HERO_SLIDES.map((slide, slideIdx) => {
                      const showImage = Boolean(slide.imageUrl) && !failedSlides[slide.id];
                      const isActive = slideIdx === activeSlide;
                      return (
                        <div
                          key={slide.id}
                          aria-hidden={!isActive}
                          className={`absolute inset-0 h-full w-full transition-all duration-700 ease-out ${
                            isActive
                              ? 'z-10 scale-100 opacity-100'
                              : 'pointer-events-none z-0 scale-[1.02] opacity-0'
                          }`}
                        >
                          {showImage ? (
                            <img
                              src={slide.imageUrl}
                              alt={lang === 'en' ? slide.enImageAlt : slide.imageAlt}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : slide.headline ? (
                            <div
                              className={`relative flex h-full w-full flex-col justify-between p-6 text-white sm:p-7 ${
                                slide.accent === 'crimson'
                                  ? 'bg-gradient-to-br from-navy-950 via-[#251329] to-crimson-800'
                                  : 'bg-gradient-to-br from-navy-950 via-navy-900 to-[#183B73]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                                  <Megaphone className="h-3.5 w-3.5 text-crimson-300" aria-hidden="true" />
                                  {lang === 'en' ? slide.enBadge : slide.badge}
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-white/70">
                                  Quality Center
                                </span>
                              </div>

                              <div className="my-auto py-2">
                                <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">
                                  {lang === 'en' ? slide.enHeadline : slide.headline}
                                </h3>
                                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-navy-100/90 sm:text-sm">
                                  {lang === 'en' ? slide.enBody : slide.body}
                                </p>
                              </div>

                              {slide.linkTo && (
                                <div>
                                  <Link
                                    to={slide.linkTo}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-navy-950 shadow-sm transition-colors hover:bg-navy-50"
                                  >
                                    <span>{lang === 'en' ? slide.enLinkLabel : slide.linkLabel}</span>
                                    <ArrowRight className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                                  </Link>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-navy-50 p-8 text-center">
                              <span className="text-base font-bold text-navy-950">
                                Quality Center PDCA
                              </span>
                              <span className="mt-1 text-xs font-semibold text-crimson-600">
                                Plan · Do · Study · Closed
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Prev / Next Controls */}
                    <button
                      type="button"
                      onClick={goToPrevSlide}
                      aria-label={t('สไลด์ก่อนหน้า', 'Previous slide')}
                      className="absolute top-1/2 left-2.5 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-navy-900 shadow-[0_4px_14px_rgba(15,37,71,0.14)] backdrop-blur-md transition-all hover:bg-white focus-visible:outline-2 focus-visible:outline-navy-900 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goToNextSlide}
                      aria-label={t('สไลด์ถัดไป', 'Next slide')}
                      className="absolute top-1/2 right-2.5 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-navy-900 shadow-[0_4px_14px_rgba(15,37,71,0.14)] backdrop-blur-md transition-all hover:bg-white focus-visible:outline-2 focus-visible:outline-navy-900 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {/* Dots Indicator */}
                    <div
                      className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
                      role="tablist"
                      aria-label={t('เลือกสไลด์ประกาศ', 'Select announcement slide')}
                    >
                      {HERO_SLIDES.map((slide, index) => (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={index === activeSlide}
                          aria-label={lang === 'en' ? slide.enTitle : slide.title}
                          onClick={() => goToSlide(index)}
                          className={`h-1.5 cursor-pointer rounded-full transition-all ${
                            index === activeSlide
                              ? 'w-5 bg-navy-950'
                              : 'w-1.5 bg-navy-950/25 hover:bg-navy-950/50'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 4-Step PDCA Workflow Overview (Interactive Split-Stage Showcase) */}
        <section id="workflow" className="border-b border-navy-100 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-wider text-crimson-600">
                  {t('มาตรฐานกระบวนการคุณภาพ', 'Quality Process Standard')}
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                  {t('Workflow การดำเนินงาน 4 ขั้นตอน (PDCA)', '4-Step PDCA Workflow')}
                </h2>
                <p className="mt-2 text-sm text-slate-600 sm:text-base">
                  {t(
                    'คลิกเลือกแต่ละขั้นตอนเพื่อดูรายละเอียดกระบวนการทำงานและเงื่อนไขการผ่านสู่ขั้นถัดไป',
                    'Select each stage to explore the workflow steps and sequential gate requirements.',
                  )}
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50 px-3.5 py-1.5 text-xs font-semibold text-navy-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                {t('ควบคุมลำดับขั้นตอนทีละขั้น', 'Sequential Gate Control')}
              </span>
            </div>

            {(() => {
              const activeMeta =
                PDCA_STEPS_META.find((s) => s.step === activeWorkflowStep) ?? PDCA_STEPS_META[0];
              const activeSubSteps = (lang === 'en' ? activeMeta.enSubtitle : activeMeta.subtitle)
                .split(' → ')
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                  {/* Left: Interactive Vertical Step List */}
                  <div className="flex flex-col justify-between gap-3 lg:col-span-5">
                    {PDCA_STEPS_META.map((step) => {
                      const isActive = activeWorkflowStep === step.step;
                      return (
                        <button
                          key={step.step}
                          type="button"
                          onClick={() => setActiveWorkflowStep(step.step)}
                          className={`group relative flex w-full cursor-pointer items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                            isActive
                              ? 'border-navy-300 bg-[#EEF4FC] text-navy-950 shadow-[0_10px_24px_-14px_rgba(15,37,71,0.22)] ring-1 ring-navy-900/5'
                              : 'border-slate-200/80 bg-white text-navy-950 hover:border-navy-200 hover:bg-[#F8FAFD]'
                          }`}
                        >
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold transition-colors ${
                              isActive
                                ? 'bg-crimson-600 text-white shadow-xs'
                                : 'bg-slate-100 text-navy-700 group-hover:bg-navy-100 group-hover:text-navy-900'
                            }`}
                          >
                            0{step.step}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                                isActive ? 'text-crimson-600' : 'text-slate-400 group-hover:text-navy-600'
                              }`}
                            >
                              {step.code}
                            </p>
                            <p className="mt-0.5 truncate text-sm font-bold text-navy-950 sm:text-base">
                              {lang === 'en' ? step.enTitle : step.title}
                            </p>
                          </div>
                          <ArrowRight
                            className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'translate-x-0.5 text-navy-700'
                                : 'text-slate-300 group-hover:translate-x-0.5 group-hover:text-navy-600'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Soft Light-Navy Detail Stage */}
                  <div
                    onMouseMove={handleStageMouseMove}
                    onMouseLeave={() => setStageSpotlight((prev) => ({ ...prev, active: false }))}
                    className="relative flex overflow-hidden rounded-3xl border border-navy-200/75 bg-gradient-to-br from-[#F5F9FF] via-[#EDF3FC] to-[#E5EEFA] p-7 text-navy-950 shadow-[0_20px_50px_-24px_rgba(15,37,71,0.18)] sm:p-9 lg:col-span-7"
                  >
                    {/* Compact Mouse-follow Soft Glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 blur-md transition-opacity duration-300"
                      style={{
                        opacity: stageSpotlight.active ? 1 : 0,
                        background: `radial-gradient(240px circle at ${stageSpotlight.x}% ${stageSpotlight.y}%, rgba(255,255,255,0.48), rgba(186,230,253,0.14) 40%, transparent 78%)`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-navy-200/35 blur-3xl"
                    />

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeMeta.step}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="relative z-10 flex w-full flex-col justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full border border-crimson-200/70 bg-white/90 px-3.5 py-1 font-mono text-xs font-bold text-crimson-600 shadow-2xs">
                              {activeMeta.code}
                            </span>
                            <span className="font-mono text-xs font-semibold text-navy-600/80 tabular-nums">
                              {t(
                                `ขั้นตอนที่ ${activeMeta.step} จาก 4`,
                                `Stage ${activeMeta.step} of 4`,
                              )}
                            </span>
                          </div>

                          <h3 className="mt-5 text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                            {lang === 'en' ? activeMeta.enTitle : activeMeta.title}
                          </h3>

                          {/* Sub-steps flow grid */}
                          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {activeSubSteps.map((item, i) => (
                              <div
                                key={item}
                                className="group flex items-start gap-3 rounded-2xl border border-white bg-white/90 p-4 shadow-[0_4px_14px_-8px_rgba(15,37,71,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-300 hover:bg-gradient-to-r hover:from-white hover:to-[#EEF4FC] hover:shadow-[0_12px_24px_-12px_rgba(15,37,71,0.22)]"
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-navy-100 font-mono text-xs font-bold text-navy-800 transition-all duration-200 group-hover:scale-110 group-hover:bg-crimson-600 group-hover:text-white">
                                  {i + 1}
                                </span>
                                <span className="text-xs leading-relaxed font-medium text-navy-900 transition-colors duration-200 group-hover:text-navy-950 sm:text-sm">
                                  {item}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-navy-200/60 pt-5">
                          <div className="flex items-center gap-2">
                            {PDCA_STEPS_META.map((s) => (
                              <button
                                key={s.step}
                                type="button"
                                aria-label={s.code}
                                onClick={() => setActiveWorkflowStep(s.step)}
                                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                                  s.step === activeWorkflowStep
                                    ? 'w-7 bg-navy-800'
                                    : s.step < activeWorkflowStep
                                      ? 'w-3 bg-emerald-500/75'
                                      : 'w-2 bg-navy-200 hover:bg-navy-400'
                                }`}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveWorkflowStep((prev) => (prev <= 1 ? 4 : prev - 1))
                              }
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-navy-200/80 bg-white text-navy-800 shadow-2xs transition-colors hover:bg-navy-50"
                              aria-label={t('ขั้นตอนก่อนหน้า', 'Previous stage')}
                            >
                              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveWorkflowStep((prev) => (prev >= 4 ? 1 : prev + 1))
                              }
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-navy-200/80 bg-white text-navy-800 shadow-2xs transition-colors hover:bg-navy-50"
                              aria-label={t('ขั้นตอนถัดไป', 'Next stage')}
                            >
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* System Governance & Capabilities (Modern Bento Grid) */}
        <section id="rules" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-600">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ธรรมาภิบาลและมาตรฐาน', 'Governance & Standards')}</span>
                </div>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                  {t('หลักการควบคุมคุณภาพและจุดเด่นของระบบ', 'Quality Control Principles & Capabilities')}
                </h2>
              </div>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                {t('ออกแบบเพื่อการทำงานร่วมกันระหว่างทีมคุณภาพและหน่วยงาน', 'Built for seamless collaboration between quality teams and departments')}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Bento Card 1: Featured Dark Card — AI Auto-Fill */}
              <SpotlightBentoCard
                variant="dark"
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#08162C] via-[#112B54] to-[#1C437D] p-7 text-white shadow-[0_24px_50px_-20px_rgba(9,24,48,0.45)] transition-transform duration-200 hover:-translate-y-1 lg:col-span-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-sky-400/15 blur-3xl transition-opacity group-hover:opacity-90"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-300 backdrop-blur-xs">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-200">
                      AI Auto-Fill
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-white sm:text-xl">
                    {lang === 'en' ? GOVERNANCE_RULES[0].enTitle : GOVERNANCE_RULES[0].title}
                  </h3>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-navy-100/85 sm:text-sm">
                    {lang === 'en' ? GOVERNANCE_RULES[0].enDescription : GOVERNANCE_RULES[0].description}
                  </p>
                </div>

                {/* Mini AI Extraction Preview */}
                <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
                  <span className="rounded-lg bg-crimson-500/90 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                    PDF / DOCX
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  {[
                    t('ชื่อโครงการ', 'Project Title'),
                    t('หน่วยงาน', 'Department'),
                    t('รายชื่อทีม', 'Team Members'),
                    t('บทสรุป', 'Executive Summary'),
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/95 ring-1 ring-white/10"
                    >
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>
              </SpotlightBentoCard>

              {/* Bento Card 2: Coaching-First */}
              <SpotlightBentoCard
                delay={0.06}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-navy-200/80 bg-white p-7 shadow-[0_6px_24px_-12px_rgba(9,24,48,0.1)] transition-all duration-200 hover:-translate-y-1 hover:border-navy-300 hover:shadow-[0_20px_40px_-18px_rgba(9,24,48,0.18)] lg:col-span-5"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-crimson-50 text-crimson-600 ring-1 ring-crimson-200/70 transition-colors group-hover:bg-crimson-600 group-hover:text-white">
                      <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-crimson-50 px-3 py-1 font-mono text-[11px] font-semibold text-crimson-700">
                      Coaching-First
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy-950">
                    {lang === 'en' ? GOVERNANCE_RULES[1].enTitle : GOVERNANCE_RULES[1].title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {lang === 'en' ? GOVERNANCE_RULES[1].enDescription : GOVERNANCE_RULES[1].description}
                  </p>
                </div>

                {/* Mini Comment Bubble Preview */}
                <div className="relative z-10 mt-5 rounded-2xl border border-navy-100 bg-[#F6F8FB]/90 p-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-navy-900">Working Team · Page 4</span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-crimson-600 ring-1 ring-crimson-200/60">
                      Coaching
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {t(
                      '“แนะนำเพิ่มข้อมูลเปรียบเทียบตัวชี้วัดก่อนและหลังปรับปรุงให้ชัดเจนขึ้น”',
                      '“Consider adding a before/after KPI comparison chart for clarity.”',
                    )}
                  </p>
                </div>
              </SpotlightBentoCard>

              {/* Bento Card 3: Strict Sequential Workflow */}
              <SpotlightBentoCard
                delay={0.1}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-navy-200/80 bg-white p-7 shadow-[0_6px_24px_-12px_rgba(9,24,48,0.1)] transition-all duration-200 hover:-translate-y-1 hover:border-navy-300 hover:shadow-[0_20px_40px_-18px_rgba(9,24,48,0.18)] lg:col-span-5"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-900 ring-1 ring-navy-200/70 transition-colors group-hover:bg-navy-950 group-hover:text-white">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-navy-50 px-3 py-1 font-mono text-[11px] font-semibold text-navy-800">
                      Gate Control
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy-950">
                    {lang === 'en' ? GOVERNANCE_RULES[2].enTitle : GOVERNANCE_RULES[2].title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {lang === 'en' ? GOVERNANCE_RULES[2].enDescription : GOVERNANCE_RULES[2].description}
                  </p>
                </div>

                {/* Mini Sequential Gate Strip */}
                <div className="relative z-10 mt-5 flex items-center gap-1.5">
                  {[
                    { label: 'Plan', open: true },
                    { label: 'Do', open: true },
                    { label: 'Study', open: false },
                    { label: 'Closed', open: false },
                  ].map((gate) => (
                    <span
                      key={gate.label}
                      className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 font-mono text-[11px] font-bold ${
                        gate.open
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {gate.open ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3 w-3" aria-hidden="true" />
                      )}
                      {gate.label}
                    </span>
                  ))}
                </div>
              </SpotlightBentoCard>

              {/* Bento Card 4: End-to-End Tracking & Scheduling */}
              <SpotlightBentoCard
                delay={0.14}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-navy-200/80 bg-white p-7 shadow-[0_6px_24px_-12px_rgba(9,24,48,0.1)] transition-all duration-200 hover:-translate-y-1 hover:border-navy-300 hover:shadow-[0_20px_40px_-18px_rgba(9,24,48,0.18)] lg:col-span-7"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 transition-colors group-hover:bg-sky-600 group-hover:text-white">
                      <Calendar className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-sky-50 px-3 py-1 font-mono text-[11px] font-semibold text-sky-700">
                      Real-time Tracking
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy-950">
                    {lang === 'en' ? GOVERNANCE_RULES[3].enTitle : GOVERNANCE_RULES[3].title}
                  </h3>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {lang === 'en' ? GOVERNANCE_RULES[3].enDescription : GOVERNANCE_RULES[3].description}
                  </p>
                </div>

                {/* Mini Feature Pills */}
                <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
                  {[
                    t('ติดตามสถานะเรียลไทม์', 'Real-time Status'),
                    t('บันทึกประวัติทุก Cycle', 'Full Cycle History'),
                    t('คลังเอกสารฉบับสมบูรณ์', 'Final PDF Repository'),
                  ].map((pill) => (
                    <span
                      key={pill}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-navy-100 bg-[#F6F8FB]/90 px-3 py-1.5 text-xs font-semibold text-navy-800"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />
                      {pill}
                    </span>
                  ))}
                </div>
              </SpotlightBentoCard>
            </div>
          </div>
        </section>

        {/* Bottom Professional CTA Strip */}
        <section className="pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#091830] via-[#0F2547] to-[#173768] p-8 text-white shadow-[0_24px_60px_-20px_rgba(9,24,48,0.45)] sm:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-crimson-600/20 blur-3xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Bangkok Hospital Phuket · Quality Center
                  </p>
                  <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {t(
                      'พร้อมส่งผลงานพัฒนาคุณภาพหรือติดตามความคืบหน้า?',
                      'Ready to Submit or Track Quality Projects?',
                    )}
                  </h2>
                  <p className="mt-2 text-sm text-navy-100/85">
                    {t(
                      'เข้าสู่ระบบเพื่อส่งแผนงาน PDCA ของหน่วยงาน หรือดูสถิติภาพรวมผลงานที่ปิดโครงการแล้วได้ทันที',
                      'Sign in to submit your department PDCA plan, or view closed project analytics on the public dashboard.',
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(dashboardPath)}
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl bg-white px-5 py-2.5 text-center text-sm font-bold text-navy-950 shadow-sm transition-all hover:bg-navy-50"
                  >
                    <span>{currentUser ? t('เปิดพื้นที่ทำงาน', 'Open Workspace') : t('เข้าสู่ระบบ', 'Sign In')}</span>
                  </button>
                  <Link
                    to="/dashboard"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/20"
                  >
                    <BarChart3 className="h-4 w-4 text-sky-300" aria-hidden="true" />
                    <span>{t('แดชบอร์ดภาพรวม', 'Overview Dashboard')}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Deep Navy Institutional Footer */}
      <footer className="border-t border-navy-900 bg-navy-950 py-8 text-navy-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandLogo variant="footer" />
          <p className="text-xs text-navy-300">
            {t(
              'ศูนย์พัฒนาคุณภาพ โรงพยาบาลกรุงเทพภูเก็ต · ระบบบริหารจัดการผลงาน PDCA',
              'Bangkok Hospital Phuket Quality Center · PDCA Project Management System',
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
