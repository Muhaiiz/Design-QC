import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  Megaphone,
  MessageSquareText,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { PublicNavbar } from '../components/ui/PublicNavbar';
import { BTN } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { PDCA_STEPS_META } from '../utils/workflowEngine';

const GOVERNANCE_RULES = [
  {
    icon: MessageSquareText,
    title: 'เน้น Coaching มากกว่าการให้คะแนน',
    enTitle: 'Coaching-First Over Scoring',
    description:
      'ไม่มีการให้คะแนนตัวเลขหรือจัดอันดับผลงาน มุ่งเน้นการตรวจสอบคุณภาพและให้ข้อเสนอแนะเชิงสร้างสรรค์',
    enDescription:
      'No numeric scores or rankings—focused on quality screening and constructive coaching feedback.',
  },
  {
    icon: Lock,
    title: 'ควบคุมลำดับ Workflow อย่างเคร่งครัด',
    enTitle: 'Strict Sequential Workflow Control',
    description:
      'ห้ามข้ามขั้นตอนของวงจร PDCA และห้ามส่งผลงานฉบับเต็มก่อนที่บทคัดย่อจะผ่านการพิจารณา',
    enDescription:
      'PDCA steps cannot be skipped, and full submissions are locked until the abstract is approved.',
  },
  {
    icon: Calendar,
    title: 'แยกตารางนัดหมายนำเสนอชัดเจน',
    enTitle: 'Separate Presentation Scheduling',
    description:
      'แยกการนัดหมายนำเสนอแผนงาน (Step 1) และการนำเสนอผลงานสุดท้าย (Step 4) ออกจากกันอย่างเป็นระบบ',
    enDescription:
      'Plan presentations (Step 1) and final presentations (Step 4) are scheduled independently.',
  },
  {
    icon: Layers,
    title: 'จัดเก็บข้อมูลต่อเนื่องในระบบสาธิต',
    enTitle: 'Persistent Demo Storage',
    description:
      'จัดเก็บข้อมูลใน LocalStorage คงอยู่เมื่อ Refresh หน้าเว็บ และสามารถรีเซ็ตกลับเป็นค่าเริ่มต้นได้ทุกเมื่อ',
    enDescription:
      'Data persists in LocalStorage across page refreshes and can be reset to defaults anytime.',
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

const LOOP_SLIDES = [HERO_SLIDES[HERO_SLIDES.length - 1], ...HERO_SLIDES, HERO_SLIDES[0]];

export function LandingPage() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { lang, t } = useLanguage();
  const { currentUser, projects } = useQuality();
  const [trackIndex, setTrackIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  useEffect(() => {
    if (isTransitioning) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [isTransitioning]);

  useEffect(() => {
    if (isPaused || HERO_SLIDES.length <= 1) return;
    const timer = window.setInterval(() => {
      setIsTransitioning(true);
      setTrackIndex((prev) => (prev >= HERO_SLIDES.length + 1 ? prev : prev + 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const activeSlide =
    trackIndex === 0
      ? HERO_SLIDES.length - 1
      : trackIndex === HERO_SLIDES.length + 1
        ? 0
        : trackIndex - 1;
  const currentSlide = HERO_SLIDES[activeSlide];

  const goToPrevSlide = () => {
    if (trackIndex <= 0) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => prev - 1);
  };

  const goToNextSlide = () => {
    if (trackIndex >= HERO_SLIDES.length + 1) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => prev + 1);
  };

  const goToSlide = (index: number) => {
    setIsTransitioning(true);
    setTrackIndex(index + 1);
  };

  const handleTrackTransitionEnd = () => {
    if (trackIndex === 0) {
      setIsTransitioning(false);
      setTrackIndex(HERO_SLIDES.length);
    } else if (trackIndex === HERO_SLIDES.length + 1) {
      setIsTransitioning(false);
      setTrackIndex(1);
    }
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
        <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-[#132E59] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-crimson-600/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-0 h-72 w-72 rounded-full bg-navy-500/20 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col justify-center lg:col-span-5">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-navy-100 backdrop-blur-xs">
                  <span className="h-2 w-2 rounded-full bg-crimson-500" aria-hidden="true" />
                  <span>
                    {t(
                      'ศูนย์พัฒนาคุณภาพโรงพยาบาล · PDCA Quality Center',
                      'Hospital Quality Center · PDCA Management System',
                    )}
                  </span>
                </div>

                <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[40px] lg:leading-[1.2] [text-wrap:balance]">
                  {t(
                    'ระบบบริหารจัดการการส่งผลงานพัฒนาคุณภาพ',
                    'Quality Improvement Project Management System',
                  )}
                </h1>

                <p className="mt-4 text-sm leading-relaxed text-navy-100/85 sm:text-base">
                  {t(
                    'รองรับกระบวนการส่งผลงานคุณภาพโรงพยาบาล (CQI, Kaizen, Lean, Innovation, R2R) ตามวงจร PDCA 4 ขั้นตอนอย่างเป็นระบบ ตั้งแต่การส่งบทคัดย่อ การกลั่นกรอง การให้คำแนะนำแบบ Coaching ไปจนถึงการนัดหมายนำเสนอและปิดโครงการ',
                    'Designed to support hospital quality projects (CQI, Kaizen, Lean, Innovation, R2R) through a structured 4-step PDCA lifecycle—from abstract submission, screening, and coaching to presentation scheduling and project closure.',
                  )}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-navy-950 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-navy-50 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span>{t('เข้าใช้งานระบบ', 'Get Started')}</span>
                    <ArrowRight className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                  </button>
                  <Link
                    to="/status"
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-all duration-150 hover:border-white/50 hover:bg-white/15 active:scale-[0.985]"
                  >
                    <Search className="h-4 w-4 text-crimson-300" aria-hidden="true" />
                    <span>{t('ค้นหาเช็คสถานะผลงาน', 'Check Project Status')}</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div
                  onMouseEnter={() => setIsPaused(true)}
                  onMouseLeave={() => setIsPaused(false)}
                  onFocus={() => setIsPaused(true)}
                  onBlur={() => setIsPaused(false)}
                  className="group overflow-hidden rounded-2xl border border-white/20 bg-white p-2.5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.55)]"
                >
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-navy-50">
                    <div
                      onTransitionEnd={handleTrackTransitionEnd}
                      className={`flex h-full w-full ${
                        isTransitioning ? 'transition-transform duration-500 ease-out' : ''
                      }`}
                      style={{ transform: `translateX(-${trackIndex * 100}%)` }}
                    >
                      {LOOP_SLIDES.map((slide, slideIdx) => {
                        const showImage = Boolean(slide.imageUrl) && !failedSlides[slide.id];
                        return (
                          <div
                            key={`${slide.id}-${slideIdx}`}
                            className="relative h-full w-full shrink-0"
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
                    </div>

                    {/* Prev / Next Controls */}
                    <button
                      type="button"
                      onClick={goToPrevSlide}
                      aria-label={t('สไลด์ก่อนหน้า', 'Previous slide')}
                      className="absolute top-1/2 left-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-navy-950/55 text-white backdrop-blur-xs transition-all hover:bg-navy-950/80 focus-visible:outline-2 focus-visible:outline-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goToNextSlide}
                      aria-label={t('สไลด์ถัดไป', 'Next slide')}
                      className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-navy-950/55 text-white backdrop-blur-xs transition-all hover:bg-navy-950/80 focus-visible:outline-2 focus-visible:outline-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {/* Dots Indicator */}
                    <div
                      className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-navy-950/45 px-2.5 py-1 backdrop-blur-xs"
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
                              ? 'w-5 bg-white'
                              : 'w-1.5 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-2.5 pt-2.5 pb-1 text-xs text-navy-700">
                    <span className="truncate font-semibold text-navy-900">
                      {lang === 'en' ? currentSlide.enTitle : currentSlide.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-medium text-slate-400 tabular-nums">
                      {activeSlide + 1} / {HERO_SLIDES.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step PDCA Workflow Overview */}
        <section id="workflow" className="border-b border-navy-100 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-bold text-crimson-600">
                  {t('มาตรฐานกระบวนการคุณภาพ', 'Quality Process Standard')}
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                  {t('Workflow การดำเนินงาน 4 ขั้นตอน (PDCA)', '4-Step PDCA Workflow')}
                </h2>
                <p className="mt-2 text-sm text-slate-600 sm:text-base">
                  {t(
                    'ระบบควบคุมลำดับขั้นตอนอย่างเคร่งครัด ไม่สามารถข้ามขั้นตอนได้ พร้อมบันทึกประวัติทุกการแก้ไข',
                    'Strict sequential gate control prevents skipping steps and logs every revision.',
                  )}
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-crimson-600" aria-hidden="true" />
                Sequential Gate Control
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PDCA_STEPS_META.map((step) => (
                <div
                  key={step.step}
                  className="group flex flex-col justify-between rounded-2xl border border-navy-200/80 bg-[#F9FBFD] p-6 transition-all duration-150 hover:border-navy-300 hover:bg-white hover:shadow-[0_10px_28px_-14px_rgba(9,24,48,0.18)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 font-mono text-xs font-bold text-white">
                        0{step.step}
                      </span>
                      <span className="rounded-md bg-crimson-50 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-700">
                        {step.code}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-navy-950">
                      {lang === 'en' ? step.enTitle : step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {lang === 'en' ? step.enSubtitle : step.subtitle}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-navy-100 pt-3 font-mono text-[11px] font-semibold text-navy-600">
                    <span>{t(`ขั้นตอนที่ ${step.step} / 4`, `Step ${step.step} / 4`)}</span>
                    <span className="h-1.5 w-12 overflow-hidden rounded-full bg-navy-100">
                      <span
                        className="block h-full rounded-full bg-crimson-600"
                        style={{ width: `${step.step * 25}%` }}
                      />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* System Governance & Rules */}
        <section id="rules" className="py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-crimson-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('ธรรมาภิบาลและข้อกำหนด', 'Governance & Standards')}</span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
                {t('หลักการควบคุมคุณภาพและข้อกำหนดของระบบ', 'Quality Control Principles & System Rules')}
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {GOVERNANCE_RULES.map((rule) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={rule.title}
                    className="flex items-start gap-4 rounded-2xl border border-navy-200/80 bg-white p-5 shadow-2xs"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-900 ring-1 ring-navy-200/70">
                      <Icon className="h-4 w-4 text-crimson-600" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-navy-950">
                        {lang === 'en' ? rule.enTitle : rule.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {lang === 'en' ? rule.enDescription : rule.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Deep Navy Institutional Footer */}
      <footer className="border-t border-navy-900 bg-navy-950 py-7 text-navy-200">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandLogo variant="footer" />
          <p className="text-xs text-navy-300">
            {t(
              `รองรับ Desktop, Tablet และ Mobile · ข้อมูลจำลอง ${projects.length} โครงการ`,
              `Responsive Desktop, Tablet & Mobile · ${projects.length} Demo Projects`,
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
