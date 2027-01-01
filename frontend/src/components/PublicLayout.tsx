import type { ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { NavbarDock } from './NavbarDock';
import { Footer } from './Footer';
import { ParticleWatermark } from './ParticleWatermark';
import { ScrollProgressBar } from './motion/MotionPrimitives';

export function ParallaxPageHeader({
  eyebrow,
  title,
  subtitle,
  watermark = 'READYNEST',
  watermarkYRatio,
  extraBottomPadding = false,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  watermark?: string;
  watermarkYRatio?: number;
  extraBottomPadding?: boolean;
}) {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 260], [0, -28]);
  const opacity = useTransform(scrollY, [0, 220], [1, 0.45]);

  return (
    <section className="relative overflow-hidden border-b border-[#e6e5e2] dark:border-white/10 bg-[#ffffff] dark:bg-[#0a0a0a]">
      {watermark && <ParticleWatermark text={watermark} yRatio={watermarkYRatio} />}
      <motion.div
        style={reduced ? undefined : { y, opacity }}
        className={`relative z-10 max-w-[88rem] mx-auto px-4 sm:px-8 pt-[clamp(2.25rem,4.5vw,4.5rem)] ${
          extraBottomPadding
            ? 'pb-[clamp(7.5rem,12vw,11.5rem)]'
            : 'pb-[clamp(3.5rem,7vw,6.5rem)]'
        }`}
      >
        <span className="-mt-2 mb-7 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] bg-[#f1f0ee] dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border border-[#e6e5e2] dark:border-white/10">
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

export function PublicLayout({
  children,
  hideFooter = false,
}: {
  children: ReactNode;
  hideFooter?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-slate-100">
      <ScrollProgressBar />
      <NavbarDock />
      <main className="flex-1">{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}
