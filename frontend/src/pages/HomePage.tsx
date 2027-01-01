import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, Briefcase, ChevronLeft, ChevronRight, Code2, GraduationCap, ShoppingBag } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  MagneticButton,
  ScrollReveal,
} from '../components/motion/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { COMPANY } from '../config/company';
import { TechMarquee } from '../components/TechMarquee';
import { ReadyNestHeroLogo } from '../components/ReadyNestHeroLogo';

const AREA_ICONS = [Code2, Briefcase, GraduationCap, ShoppingBag];

export function HomePage() {
  const { user, dashboardPath } = useAuth();
  const reduced = useReducedMotion();
  const [hoveredSvcId, setHoveredSvcId] = useState<string | null>(null);
  const [activeAreaIdx, setActiveAreaIdx] = useState<number | null>(null);
  const servicesOuterRef = useRef<HTMLDivElement>(null);
  const servicesViewportRef = useRef<HTMLDivElement>(null);
  const servicesTrackRef = useRef<HTMLDivElement>(null);
  const [maxScrollX, setMaxScrollX] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!servicesViewportRef.current || !servicesTrackRef.current) return;
      const overflow =
        servicesTrackRef.current.scrollWidth - servicesViewportRef.current.clientWidth;
      setMaxScrollX(Math.max(0, overflow));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (servicesViewportRef.current) ro.observe(servicesViewportRef.current);
    if (servicesTrackRef.current) ro.observe(servicesTrackRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: servicesOuterRef,
    offset: ['start 22%', 'end 78%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 55,
    damping: 28,
    mass: 0.7,
  });
  const trackX = useTransform(smoothProgress, [0, 1], [0, -maxScrollX]);

  const scrollServices = (dir: 'left' | 'right') => {
    if (reduced) {
      servicesViewportRef.current?.scrollBy({
        left: dir === 'left' ? -310 : 310,
        behavior: 'smooth',
      });
      return;
    }
    window.scrollBy({
      top: dir === 'left' ? -340 : 340,
      behavior: 'smooth',
    });
  };

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow={COMPANY.hero.eyebrow}
        title={COMPANY.hero.title}
        subtitle={COMPANY.hero.subtitle}
        watermark="READYNEST"
        watermarkYRatio={0.78}
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5.5rem)] space-y-[clamp(3.5rem,7vw,6rem)]">
        {/* About Statement & Interactive ReadyNest Logo */}
        <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                <span className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#f1f0ee] dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border border-[#e6e5e2] dark:border-white/10">
                  About {COMPANY.name}
                </span>
                <h2 className="text-[clamp(1.75rem,3.4vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
                  {COMPANY.about.intro}
                </h2>
                <p className="text-sm sm:text-base text-[#8d8d8d] dark:text-slate-300 leading-relaxed max-w-2xl">
                  {COMPANY.about.overview}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/services">
                  <MagneticButton className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm transition-colors">
                    <span>Explore Services</span>
                    <ArrowRight className="w-4 h-4" />
                  </MagneticButton>
                </Link>
                <Link
                  to="/careers"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#e6e5e2] dark:hover:bg-white/15 transition-colors"
                >
                  View Open Roles
                </Link>
                {user && (
                  <Link
                    to={dashboardPath()}
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-[#4f46e5]/30 bg-indigo-50 dark:bg-indigo-950/40 text-[#4f46e5] dark:text-indigo-300"
                  >
                    Open {user.role.charAt(0) + user.role.slice(1).toLowerCase()} Panel
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <ReadyNestHeroLogo />
            </div>
          </div>
        </ScrollReveal>

        {/* Key Metrics Strip */}
        <ScrollReveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {COMPANY.stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-6 sm:p-7"
              >
                <p className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#8d8d8d]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </ScrollReveal>

        {/* Overlapping 50-50 Floating Cards for the Four Work Areas */}
        <ScrollReveal className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#e6e5e2] dark:border-white/10 pb-4">
            <h2 className="text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
              Four Work Areas
            </h2>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d]">
              01 — 04
            </span>
          </div>

          <div
            onMouseLeave={() => setActiveAreaIdx(null)}
            className="relative flex flex-col md:flex-row items-center justify-center py-6 md:py-10 px-2"
          >
            {COMPANY.workAreas.map((area, idx) => {
              const Icon = AREA_ICONS[idx % AREA_ICONS.length];
              const isActive = activeAreaIdx === idx;
              const anyActive = activeAreaIdx !== null;
              const restRotations = [-3, -1, 1.5, 3];
              const restY = [0, -8, 4, -6];

              // Gently part adjacent cards when one is hovered so it comes forward cleanly
              const pushX =
                anyActive && !isActive
                  ? idx < activeAreaIdx!
                    ? -22
                    : 22
                  : 0;

              return (
                <motion.div
                  key={area.id}
                  tabIndex={0}
                  onMouseEnter={() => setActiveAreaIdx(idx)}
                  onFocus={() => setActiveAreaIdx(idx)}
                  onClick={() => setActiveAreaIdx(isActive ? null : idx)}
                  initial={false}
                  animate={
                    reduced
                      ? undefined
                      : {
                          y: isActive
                            ? -20
                            : [restY[idx], restY[idx] - 7, restY[idx]],
                          x: isActive ? 0 : pushX,
                          rotate: isActive ? 0 : restRotations[idx],
                          scale: isActive ? 1.07 : anyActive ? 0.95 : 1,
                          opacity: anyActive && !isActive ? 0.72 : 1,
                        }
                  }
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : isActive
                        ? { type: 'spring', stiffness: 260, damping: 22 }
                        : {
                            y: {
                              repeat: Infinity,
                              duration: 3.4 + idx * 0.45,
                              ease: 'easeInOut',
                            },
                            x: { type: 'spring', stiffness: 220, damping: 24 },
                            rotate: { type: 'spring', stiffness: 220, damping: 24 },
                            scale: { type: 'spring', stiffness: 240, damping: 24 },
                            opacity: { duration: 0.25 },
                          }
                  }
                  style={{ zIndex: isActive ? 40 : 10 + idx }}
                  className={`relative shrink-0 w-[280px] sm:w-[300px] lg:w-[320px] min-h-[270px] rounded-[2rem] border p-7 flex flex-col justify-between gap-8 cursor-pointer select-none will-change-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    idx > 0 ? '-mt-32 md:mt-0 md:-ml-[150px] lg:-ml-[160px]' : ''
                  } ${
                    isActive
                      ? 'bg-[#0a0a0a] text-white border-[#34B295]/70 shadow-[0_28px_64px_rgba(0,0,0,0.55)]'
                      : 'bg-[#0a0a0a]/95 text-white border-white/15 shadow-[0_16px_38px_rgba(0,0,0,0.35)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-[#4f46e5]/20 text-indigo-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold tracking-[0.14em] text-[#8d8d8d]">
                      0{idx + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold tracking-[-0.02em] text-white">
                      {area.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {area.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </ScrollReveal>

        {/* Continuous Languages & Technologies Strip */}
        <ScrollReveal>
          <TechMarquee />
        </ScrollReveal>

        {/* Vertical-Scroll-Linked Sideways Compact Services & Platforms */}
        <div
          ref={servicesOuterRef}
          className={reduced ? 'space-y-5' : 'relative min-h-[220vh]'}
        >
          <div className={reduced ? 'space-y-5' : 'sticky top-24 space-y-5'}>
            <div className="flex items-center justify-between gap-4 border-b border-[#e6e5e2] dark:border-white/10 pb-4">
              <h2 className="text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
                Services &amp; Platforms
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollServices('left')}
                  aria-label="Scroll services left"
                  className="p-2 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#e6e5e2] dark:hover:bg-white/20 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollServices('right')}
                  aria-label="Scroll services right"
                  className="p-2 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#e6e5e2] dark:hover:bg-white/20 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <Link
                  to="/services"
                  className="ml-1 text-sm font-semibold text-[#4f46e5] dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>All services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div
              ref={servicesViewportRef}
              className={
                reduced
                  ? 'relative overflow-x-auto py-8 -my-8'
                  : 'relative overflow-hidden py-8 -my-8'
              }
            >
              {/* Soft blurred backdrop when a service card pops out */}
              {!reduced && (
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: hoveredSvcId ? 1 : 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-0 z-10 rounded-[2rem] backdrop-blur-[5px] bg-white/25 dark:bg-black/35"
                />
              )}

              <motion.div
                ref={servicesTrackRef}
                style={reduced ? undefined : { x: trackX }}
                className="relative z-20 flex items-stretch gap-4 w-max px-2 will-change-transform"
              >
                {COMPANY.services.map((svc, idx) => {
                  const isHovered = hoveredSvcId === svc.id;
                  const anyHovered = hoveredSvcId !== null;
                  return (
                    <motion.div
                      key={svc.id}
                      onMouseEnter={() => setHoveredSvcId(svc.id)}
                      onMouseLeave={() => setHoveredSvcId(null)}
                      animate={
                        reduced
                          ? undefined
                          : {
                              scale: isHovered ? 1.1 : anyHovered ? 0.96 : 1,
                              y: isHovered ? -10 : 0,
                              opacity: anyHovered && !isHovered ? 0.45 : 1,
                              filter: anyHovered && !isHovered ? 'blur(4px)' : 'blur(0px)',
                            }
                      }
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      style={{ zIndex: isHovered ? 30 : 1 }}
                      className={`relative shrink-0 w-[260px] sm:w-[290px] rounded-[1.5rem] border p-5 flex flex-col justify-between gap-4 will-change-transform transition-[border-color,box-shadow,background-color] duration-400 ${
                        isHovered
                          ? 'border-[#4f46e5]/60 dark:border-indigo-400/60 bg-white/95 dark:bg-[#141418]/95 backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.7)]'
                          : 'border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4f46e5] dark:text-indigo-400">
                            {svc.category}
                          </span>
                          <span className="text-[11px] font-semibold tracking-[0.14em] text-[#8d8d8d]">
                            0{idx + 1}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white leading-snug">
                          {svc.title}
                        </h3>
                        <p className="text-xs text-[#8d8d8d] dark:text-slate-300 leading-relaxed">
                          {svc.summary}
                        </p>
                      </div>

                      <Link
                        to={svc.internalTo}
                        className="self-start inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border border-[#e6e5e2] dark:border-white/20 bg-white dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#0a0a0a] hover:text-white dark:hover:bg-white dark:hover:text-[#0a0a0a] transition-colors"
                      >
                        <span>{svc.linkLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
