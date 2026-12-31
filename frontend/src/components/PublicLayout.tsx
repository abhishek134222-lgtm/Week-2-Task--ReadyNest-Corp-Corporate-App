import type { ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { NavbarDock } from './NavbarDock';
import { Footer } from './Footer';
import { useIsTouch } from './motion/MotionPrimitives';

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
    <section className="relative overflow-hidden border-b border-[#e6e5e2] dark:border-white/10 bg-[#ffffff] dark:bg-[#0a0a0a]">
      {watermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 flex justify-center overflow-hidden"
        >
          <span className="font-extrabold tracking-[-0.06em] leading-none text-[clamp(4.5rem,18vw,16rem)] text-[#0a0a0a]/[0.04] dark:text-white/[0.04] whitespace-nowrap">
            {watermark}
          </span>
        </div>
      )}
      <motion.div
        style={reduced || isTouch ? undefined : { y, opacity }}
        className="relative z-10 max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3.5rem,7vw,6.5rem)]"
      >
        <span className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] bg-[#f1f0ee] dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border border-[#e6e5e2] dark:border-white/10 mb-6">
          {eyebrow}
        </span>
        <h1 className="text-[clamp(2.25rem,5.4vw,4.75rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0a0a0a] dark:text-white max-w-5xl">
          {title}
        </h1>
        <p className="mt-5 text-[clamp(1rem,1.4vw,1.25rem)] text-[#8d8d8d] dark:text-slate-300 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </motion.div>
    </section>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-slate-100">
      <NavbarDock />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
