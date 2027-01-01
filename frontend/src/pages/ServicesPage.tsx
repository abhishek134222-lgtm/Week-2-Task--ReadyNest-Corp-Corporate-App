import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Blocks,
  BrainCircuit,
  BriefcaseBusiness,
  CloudCog,
  ExternalLink,
  RefreshCw,
  Rocket,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  ScrollReveal,
  StaggerItem,
  StaggerList,
} from '../components/motion/MotionPrimitives';
import { COMPANY } from '../config/company';

type ServiceConfig = (typeof COMPANY.services)[number];

const SERVICE_ICONS = [
  BriefcaseBusiness,
  RefreshCw,
  ShieldCheck,
  CloudCog,
  Blocks,
  BrainCircuit,
  Rocket,
];

function EcosystemSwipeStack({ reduced }: { reduced: boolean | null }) {
  const count = COMPANY.ecosystem.length;
  const [activeEcoIdx, setActiveEcoIdx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [isCompact, setIsCompact] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const step = (delta: number) => {
    setActiveEcoIdx((prev) => (prev + delta + count) % count);
  };

  // Constant smooth sideways cycling (only pauses while actively dragging)
  useEffect(() => {
    if (reduced || dragging) return;
    const id = setInterval(() => {
      setActiveEcoIdx((prev) => (prev + 1) % count);
    }, 1850);
    return () => clearInterval(id);
  }, [reduced, dragging, count]);

  const sideOffset = isCompact ? 115 : 255;

  return (
    <div className="space-y-6">
      <div className="flex justify-center pb-2">
        <div className="inline-flex items-center justify-center rounded-full px-8 sm:px-10 py-2.5 border border-[#e6e5e2] dark:border-white/15 bg-white/80 dark:bg-[#141418]/85 backdrop-blur-xl backdrop-saturate-180 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_10px_28px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_10px_28px_rgba(0,0,0,0.45)]">
          <h2 className="text-[clamp(1.35rem,2.4vw,2rem)] font-bold tracking-[-0.03em] bg-gradient-to-b from-[#0a0a0a] to-[#4f46e5] dark:from-white dark:to-[#2aa88c] bg-clip-text text-transparent">
            Ecosystem Gateways
          </h2>
        </div>
      </div>

      {/* 3-card sideways fan from stack: 1 raised above, 2 flanking sideways */}
      <div className="relative h-[290px] sm:h-[275px] w-full overflow-hidden flex items-center justify-center select-none">
        {COMPANY.ecosystem.map((item, ecoIdx) => {
          // Circular relative offset in [-2, -1, 0, 1, 2]
          let rel = (ecoIdx - activeEcoIdx + count) % count;
          if (rel > Math.floor(count / 2)) rel -= count;

          const isCenter = rel === 0;
          const isFlank = Math.abs(rel) === 1;
          const isVisible = isCenter || isFlank;

          const targetX = isCenter ? 0 : isFlank ? rel * sideOffset : rel * 28;
          const targetY = isCenter ? -10 : isFlank ? 22 : 42;
          const targetScale = isCenter ? 1 : isFlank ? 0.86 : 0.74;
          const targetRotate = isCenter ? 0 : isFlank ? rel * 4.5 : rel * 2;
          const targetOpacity = isCenter ? 1 : isFlank ? 0.88 : 0;
          const zIdx = isCenter ? 30 : isFlank ? 20 : 5;

          return (
            <motion.div
              key={item.id}
              style={{ zIndex: zIdx }}
              initial={false}
              animate={
                reduced
                  ? { opacity: isCenter ? 1 : 0, x: 0, y: 0, scale: 1 }
                  : {
                      x: targetX,
                      y: targetY,
                      scale: targetScale,
                      rotate: targetRotate,
                      opacity: targetOpacity,
                    }
              }
              transition={
                reduced
                  ? { duration: 0.1 }
                  : {
                      duration: 0.82,
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              drag={isCenter && !reduced ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.55}
              whileDrag={{ scale: 1.03 }}
              onDragStart={() => setDragging(true)}
              onDragEnd={(_, info) => {
                setDragging(false);
                if (info.offset.x < -55 || info.velocity.x < -300) {
                  step(1);
                } else if (info.offset.x > 55 || info.velocity.x > 300) {
                  step(-1);
                }
              }}
              onClick={() => {
                if (isFlank) setActiveEcoIdx(ecoIdx);
              }}
              className={`absolute w-[290px] sm:w-[370px] h-[230px] sm:h-[225px] rounded-[2rem] border p-6 sm:p-7 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.28)] will-change-transform ${
                isCenter
                  ? 'cursor-grab active:cursor-grabbing'
                  : isFlank
                    ? 'cursor-pointer'
                    : 'pointer-events-none'
              } ${
                !isVisible ? 'pointer-events-none' : ''
              } ${
                ecoIdx % 2 === 0
                  ? 'bg-[#0a0a0a] text-white border-white/15'
                  : 'bg-[#141418] text-white border-[#34B295]/35'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2aa88c]">
                    GRID.0{ecoIdx + 1}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-white">
                  {item.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center pt-2">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    if (!isCenter) e.preventDefault();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0a0a0a] hover:bg-[#34B295] hover:text-white px-4 py-2 text-xs font-semibold transition-colors"
                >
                  <span>{item.url.replace('https://', '')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Clickable cursor dots */}
      <div className="flex items-center justify-center gap-2 pt-1">
        {COMPANY.ecosystem.map((item, idx) => {
          const active = idx === activeEcoIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveEcoIdx(idx)}
              aria-label={`Show ${item.name}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                active
                  ? 'w-7 bg-[#2aa88c]'
                  : 'w-2 bg-[#8d8d8d]/40 hover:bg-[#8d8d8d]/80'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

export function ServicesPage() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const reduced = useReducedMotion();

  const selected: ServiceConfig | null =
    selectedIdx !== null ? COMPANY.services[selectedIdx] : null;
  const SelectedIcon =
    selectedIdx !== null ? SERVICE_ICONS[selectedIdx % SERVICE_ICONS.length] : null;

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx]);

  const morphTransition = reduced
    ? { duration: 0.1 }
    : { type: 'spring' as const, stiffness: 280, damping: 28, mass: 0.85 };

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="Infrastructure Suite"
        title="The Protocol."
        subtitle="A comprehensive directory of institutional business operating layers, software services, and ecosystems."
        watermarkYRatio={0.78}
      />

      <LayoutGroup id="services-shared-morph">
        <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5rem)] space-y-16">
          <ScrollReveal>
            <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {COMPANY.services.map((svc, idx) => {
                const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                return (
                  <StaggerItem key={svc.id}>
                    <motion.div
                      animate={
                        reduced
                          ? undefined
                          : { y: [-5, 5, -5] }
                      }
                      transition={
                        reduced
                          ? undefined
                          : {
                              repeat: Infinity,
                              duration: 4.8 + (idx % 3) * 0.65,
                              ease: 'easeInOut',
                              delay: -(idx * 0.7),
                            }
                      }
                      className="h-full will-change-transform"
                    >
                      <motion.div
                        layoutId={reduced ? undefined : `svc-card-${svc.id}`}
                        transition={morphTransition}
                        onClick={() => setSelectedIdx(idx)}
                        className="h-full cursor-pointer rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-7 sm:p-9 flex flex-col justify-between shadow-sm hover:border-[#4f46e5]/50 dark:hover:border-indigo-400/50 transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-6">
                            <motion.div
                              layoutId={reduced ? undefined : `svc-icon-${svc.id}`}
                              transition={morphTransition}
                              className="w-11 h-11 rounded-2xl bg-[#4f46e5]/12 text-[#4f46e5] dark:text-indigo-400 flex items-center justify-center"
                            >
                              <Icon className="w-5 h-5" />
                            </motion.div>
                            <motion.span
                              layoutId={reduced ? undefined : `svc-cat-${svc.id}`}
                              transition={morphTransition}
                              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8d8d8d]"
                            >
                              {svc.category} · 0{idx + 1}
                            </motion.span>
                          </div>
                          <motion.h2
                            layoutId={reduced ? undefined : `svc-title-${svc.id}`}
                            transition={morphTransition}
                            className="text-2xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white"
                          >
                            {svc.title}
                          </motion.h2>
                          <p className="mt-2 text-sm text-[#8d8d8d] dark:text-slate-300 leading-relaxed">
                            {svc.summary}
                          </p>
                        </div>

                        <div className="mt-8 pt-5 border-t border-[#e6e5e2] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIdx(idx);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-white dark:bg-white/10 border border-[#e6e5e2] dark:border-white/15 text-[#0a0a0a] dark:text-white hover:border-[#4f46e5] focus:outline-none"
                          >
                            <span>View details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            to={svc.internalTo}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-[#4f46e5] text-white hover:bg-indigo-600"
                          >
                            <span>{svc.linkLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </motion.div>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </ScrollReveal>

          {/* Ecosystem Gateways Toast Swipe & Stack */}
          <ScrollReveal>
            <EcosystemSwipeStack reduced={reduced} />
          </ScrollReveal>
        </section>

        {/* Shared-Element Morphed Service Detail Overlay */}
        <AnimatePresence>
          {selected && selectedIdx !== null && SelectedIcon && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.1 : 0.25 }}
                onClick={() => setSelectedIdx(null)}
                className="fixed inset-0 bg-black/50 backdrop-blur-md"
              />

              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby={`svc-morph-title-${selected.id}`}
                layoutId={reduced ? undefined : `svc-card-${selected.id}`}
                transition={morphTransition}
                className="relative z-10 w-full max-w-xl rounded-[2rem] border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-[#141418] p-7 sm:p-10 shadow-[0_28px_70px_rgba(0,0,0,0.35)]"
              >
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div className="flex items-center gap-3.5">
                    <motion.div
                      layoutId={reduced ? undefined : `svc-icon-${selected.id}`}
                      transition={morphTransition}
                      className="w-12 h-12 rounded-2xl bg-[#4f46e5]/12 text-[#4f46e5] dark:text-indigo-400 flex items-center justify-center shrink-0"
                    >
                      <SelectedIcon className="w-6 h-6" />
                    </motion.div>
                    <motion.span
                      layoutId={reduced ? undefined : `svc-cat-${selected.id}`}
                      transition={morphTransition}
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8d8d8d]"
                    >
                      {selected.category} · 0{selectedIdx + 1}
                    </motion.span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedIdx(null)}
                    aria-label="Close service details"
                    className="p-2 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#e6e5e2] dark:hover:bg-white/20 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <motion.h2
                  id={`svc-morph-title-${selected.id}`}
                  layoutId={reduced ? undefined : `svc-title-${selected.id}`}
                  transition={morphTransition}
                  className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0a0a0a] dark:text-white"
                >
                  {selected.title}
                </motion.h2>

                <motion.div
                  initial={reduced ? undefined : { opacity: 0, y: 10 }}
                  animate={reduced ? undefined : { opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: 6 }}
                  transition={{ duration: 0.25, delay: 0.08 }}
                  className="mt-4 space-y-6"
                >
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selected.details}
                  </p>

                  <div className="pt-4 border-t border-[#e6e5e2] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={selected.internalTo}
                      onClick={() => setSelectedIdx(null)}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm transition-colors"
                    >
                      <span>{selected.linkLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setSelectedIdx(null)}
                      className="rounded-full px-5 py-2.5 text-xs font-semibold border border-[#e6e5e2] dark:border-white/15 text-[#8d8d8d] hover:text-[#0a0a0a] dark:hover:text-white transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </PublicLayout>
  );
}
