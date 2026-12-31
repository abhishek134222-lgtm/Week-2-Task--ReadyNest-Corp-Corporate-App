import type { ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { NavbarDock } from './NavbarDock';
import { Footer } from './Footer';
import { useIsTouch } from './motion/MotionPrimitives';

export function ParallaxPageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const reduced = useReducedMotion();
  const isTouch = useIsTouch();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 260], [0, -28]);
  const opacity = useTransform(scrollY, [0, 220], [1, 0.45]);

  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 dark:border-white/10 bg-gradient-to-br from-indigo-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-indigo-400/15 dark:bg-indigo-500/15 blur-3xl"
      />
      <motion.div
        style={reduced || isTouch ? undefined : { y, opacity }}
        className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16"
      >
        <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-indigo-100/90 dark:bg-indigo-950/70 text-indigo-700 dark:text-sky-300 border border-indigo-200/80 dark:border-sky-400/20 mb-4">
          {eyebrow}
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white max-w-3xl">
          {title}
        </h1>
        <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </motion.div>
    </section>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <NavbarDock />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
