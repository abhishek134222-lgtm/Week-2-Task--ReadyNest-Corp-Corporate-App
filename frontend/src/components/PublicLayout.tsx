import { lazy, Suspense, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { NavbarDock } from './NavbarDock';
import { Footer } from './Footer';
import { useIsTouch } from './motion/MotionPrimitives';

const StormBackground = lazy(() => import('./StormBackground'));

export function ParallaxPageHeader({
  eyebrow,
  title,
  subtitle,
  watermark,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  watermark?: string;
}) {
  const reduced = useReducedMotion();
  const isTouch = useIsTouch();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 260], [0, -28]);
  const opacity = useTransform(scrollY, [0, 220], [1, 0.45]);

  return (
    <section className="relative overflow-hidden border-b border-white/10">
      {watermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 flex justify-center overflow-hidden"
        >
          <span className="font-extrabold tracking-[-0.06em] leading-none text-[clamp(4.5rem,18vw,16rem)] text-white/[0.04] whitespace-nowrap">
            {watermark}
          </span>
        </div>
      )}
      <motion.div
        style={reduced || isTouch ? undefined : { y, opacity }}
        className="relative z-10 max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3.5rem,7vw,6.5rem)]"
      >
        <span className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] bg-white/10 text-indigo-300 border border-white/15 backdrop-blur-md mb-6">
          {eyebrow}
        </span>
        <h1 className="text-[clamp(2.25rem,5.4vw,4.75rem)] font-bold leading-[1.03] tracking-[-0.035em] text-white max-w-5xl">
          {title}
        </h1>
        <p className="mt-5 text-[clamp(1rem,1.4vw,1.25rem)] text-slate-300 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </motion.div>
    </section>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#06070c] text-slate-100">
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.28),_#06070c_65%)]"
          />
        }
      >
        <StormBackground />
      </Suspense>
      <div className="relative z-10 flex-1 flex flex-col">
        <NavbarDock />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
