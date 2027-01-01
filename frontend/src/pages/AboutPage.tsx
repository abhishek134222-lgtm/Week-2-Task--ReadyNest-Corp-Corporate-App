import { motion, useReducedMotion } from 'motion/react';
import { PublicLayout } from '../components/PublicLayout';
import { FounderIdCard } from '../components/FounderIdCard';
import { ParticleWatermark } from '../components/ParticleWatermark';
import { StickyCapsuleHeader } from '../components/motion/MotionPrimitives';
import { COMPANY } from '../config/company';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';

const OFFICIAL_LINKS_HEADING = 'Official Links';

const OFFICIAL_STACK_LINKS = [
  ...COMPANY.ecosystem.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    url: item.url,
    badge: 'Ecosystem Portal',
  })),
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Follow ReadyNestCorp company updates, engineering milestones, and hiring announcements.',
    url: COMPANY.links.linkedin,
    badge: 'Official Network',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    description: 'Behind-the-scenes culture, cohort highlights, and product launches at @readynest.corp.',
    url: COMPANY.links.instagram,
    badge: 'Community',
  },
];

export function AboutPage() {
  const reduced = useReducedMotion();
  return (
    <PublicLayout>
      {/* Top Hero Header with Hanging ID Card beside Institutional Stability */}
      <section className="relative overflow-x-clip border-b border-[#e6e5e2] dark:border-white/10 bg-[#ffffff] dark:bg-[#0a0a0a]">
        <ParticleWatermark text="READYNEST" yRatio={0.68} />

        <div className="relative z-10 max-w-[88rem] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 pt-[clamp(3.5rem,7vw,6.5rem)] pb-[clamp(2rem,4vw,5rem)]">
            <span className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#f1f0ee] dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border border-[#e6e5e2] dark:border-white/10 mb-5">
              About {COMPANY.name}
            </span>
            <h1 className="text-[clamp(2.25rem,5.4vw,4.75rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0a0a0a] dark:text-white max-w-4xl">
              {COMPANY.about.headline}
            </h1>
            <p className="mt-5 text-[clamp(1rem,1.4vw,1.25rem)] text-[#8d8d8d] dark:text-slate-300 max-w-2xl leading-relaxed">
              {COMPANY.about.intro}
            </p>
          </div>

          <div className="lg:col-span-5 pb-6 lg:pb-10 flex justify-center">
            <FounderIdCard />
          </div>
        </div>
      </section>

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5rem)] space-y-6">
        {/* Continuous Dual Marquee: Principles & Metrics + Trusted Partners */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] py-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-[#f1f0ee] dark:from-[#0a0a0a] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-[#f1f0ee] dark:from-[#0a0a0a] to-transparent"
            />

            {reduced ? (
              <div className="flex flex-wrap items-stretch justify-center gap-4 px-6">
                {COMPANY.about.principles.map((p) => (
                  <div
                    key={p.title}
                    className="w-[270px] rounded-[1.5rem] border border-[#e6e5e2] dark:border-white/10 bg-white dark:bg-[#141418] p-5 space-y-2"
                  >
                    <div className="inline-flex items-center gap-2 text-[#4f46e5] dark:text-indigo-400">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <h3 className="text-sm font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
                        {p.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#8d8d8d] dark:text-slate-300 leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                ))}
                {COMPANY.about.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="min-w-[175px] rounded-[1.5rem] border border-white/10 bg-[#0a0a0a] text-white p-5 flex flex-col justify-center"
                  >
                    <p className="text-2xl font-bold tracking-[-0.03em] text-[#34B295]">
                      {m.value}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <motion.div
                className="flex w-max items-stretch gap-4 px-2 will-change-transform"
                animate={{ x: ['0%', '-50%'] }}
                transition={{
                  repeat: Infinity,
                  repeatType: 'loop',
                  duration: 34,
                  ease: 'linear',
                }}
              >
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-stretch gap-4">
                    {COMPANY.about.principles.map((p) => (
                      <div
                        key={`${dup}-${p.title}`}
                        className="shrink-0 w-[280px] sm:w-[310px] rounded-[1.5rem] border border-[#e6e5e2] dark:border-white/10 bg-white dark:bg-[#141418] p-5 space-y-2 shadow-xs"
                      >
                        <div className="inline-flex items-center gap-2 text-[#4f46e5] dark:text-indigo-400">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <h3 className="text-sm font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
                            {p.title}
                          </h3>
                        </div>
                        <p className="text-xs text-[#8d8d8d] dark:text-slate-300 leading-relaxed">
                          {p.description}
                        </p>
                      </div>
                    ))}
                    {COMPANY.about.metrics.map((m) => (
                      <div
                        key={`${dup}-${m.label}`}
                        className="shrink-0 min-w-[180px] rounded-[1.5rem] border border-white/10 bg-[#0a0a0a] text-white p-5 flex flex-col justify-center shadow-xs"
                      >
                        <p className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#34B295]">
                          {m.value}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                          {m.label}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Trusted Partners Reverse Marquee */}
          <div className="relative overflow-hidden rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-white dark:bg-white/[0.03] py-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-white dark:from-[#0a0a0a] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-white dark:from-[#0a0a0a] to-transparent"
            />

            {reduced ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5 px-6">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d] mr-2">
                  Trusted Partners
                </span>
                {COMPANY.partners.map((partner) => (
                  <span
                    key={partner}
                    className="rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 px-4 py-2 text-xs font-semibold text-[#0a0a0a] dark:text-slate-200"
                  >
                    {partner}
                  </span>
                ))}
              </div>
            ) : (
              <motion.div
                className="flex w-max items-center gap-3 px-2 will-change-transform"
                animate={{ x: ['-50%', '0%'] }}
                transition={{
                  repeat: Infinity,
                  repeatType: 'loop',
                  duration: 24,
                  ease: 'linear',
                }}
              >
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-3">
                    <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#34B295] px-2">
                      Trusted Partners
                    </span>
                    {COMPANY.partners.map((partner) => (
                      <span
                        key={`${dup}-${partner}`}
                        className="shrink-0 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 px-5 py-2 text-xs font-semibold text-[#0a0a0a] dark:text-slate-200 whitespace-nowrap"
                      >
                        {partner}
                      </span>
                    ))}
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </div>

        <div className="pt-4 space-y-6">
          <StickyCapsuleHeader>
            <h2
              aria-label={OFFICIAL_LINKS_HEADING}
              className="text-[clamp(1.35rem,2.4vw,2rem)] font-bold tracking-[-0.03em] inline-flex flex-wrap justify-center drop-shadow-xs"
            >
              {reduced
                ? OFFICIAL_LINKS_HEADING
                : Array.from(OFFICIAL_LINKS_HEADING).map((ch, i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      animate={{ y: [-3, 3, -3] }}
                      transition={{
                        repeat: Infinity,
                        duration: 3.0,
                        ease: 'easeInOut',
                        delay: -(i * 0.11),
                      }}
                      className="inline-block whitespace-pre will-change-transform bg-gradient-to-b from-[#0a0a0a] to-[#4f46e5] dark:from-white dark:to-[#2aa88c] bg-clip-text text-transparent"
                    >
                      {ch}
                    </motion.span>
                  ))}
            </h2>
          </StickyCapsuleHeader>

          {/* Sticky Stacking Deck */}
          <div className="relative space-y-6 pb-8">
            {OFFICIAL_STACK_LINKS.map((item, idx) => {
              const isDarkCard = idx % 2 === 1;
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    top: `calc(9rem + ${idx * 12}px)`,
                    zIndex: 10 + idx,
                  }}
                  className={`sticky group block rounded-[2rem] border p-6 sm:p-9 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] ${
                    isDarkCard
                      ? 'bg-[#0a0a0a] text-white border-white/15 hover:border-[#34B295]/70 shadow-[0_18px_45px_rgba(0,0,0,0.28)]'
                      : 'bg-[#f1f0ee] dark:bg-[#141418] text-[#0a0a0a] dark:text-white border-[#e6e5e2] dark:border-white/15 hover:border-[#4f46e5]/60 dark:hover:border-indigo-400/60 shadow-[0_16px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-semibold tracking-[0.14em] text-[#34B295]">
                          0{idx + 1}
                        </span>
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full border ${
                            isDarkCard
                              ? 'border-white/15 bg-white/10 text-slate-200'
                              : 'border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.02em]">
                        {item.name}
                      </h3>
                      <p
                        className={`text-sm leading-relaxed ${
                          isDarkCard ? 'text-slate-300' : 'text-[#8d8d8d] dark:text-slate-300'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 self-start sm:self-center">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors ${
                          isDarkCard
                            ? 'bg-white text-[#0a0a0a] group-hover:bg-[#34B295] group-hover:text-white'
                            : 'bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] group-hover:bg-[#4f46e5] group-hover:text-white'
                        }`}
                      >
                        <span>{item.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
