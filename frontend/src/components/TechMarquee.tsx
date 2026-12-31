import { motion, useReducedMotion } from 'motion/react';

interface TechItem {
  name: string;
  color: string;
  badge: string;
}

const TECH_ITEMS: TechItem[] = [
  { name: 'Java 25', color: '#EA580C', badge: 'JV' },
  { name: 'Spring Boot', color: '#16A34A', badge: 'SB' },
  { name: 'React', color: '#0284C7', badge: 'RC' },
  { name: 'TypeScript', color: '#2563EB', badge: 'TS' },
  { name: 'Tailwind CSS', color: '#0D9488', badge: 'TW' },
  { name: 'PostgreSQL', color: '#1D4ED8', badge: 'PG' },
  { name: 'Python', color: '#CA8A04', badge: 'PY' },
  { name: 'Docker', color: '#0369A1', badge: 'DK' },
  { name: 'Node.js', color: '#15803D', badge: 'ND' },
  { name: 'DevOps & Cloud', color: '#4F46E5', badge: 'CL' },
];

function TechChip({ item }: { item: TechItem }) {
  return (
    <div className="shrink-0 inline-flex items-center gap-3 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-white/[0.06] px-4 py-2 shadow-xs">
      <span
        aria-hidden="true"
        style={{ backgroundColor: item.color }}
        className="w-7 h-7 rounded-full text-white text-[11px] font-bold tracking-tight inline-flex items-center justify-center shrink-0"
      >
        {item.badge}
      </span>
      <span className="text-sm font-semibold tracking-[-0.01em] text-[#0a0a0a] dark:text-white whitespace-nowrap">
        {item.name}
      </span>
    </div>
  );
}

export function TechMarquee() {
  const reduced = useReducedMotion();
  const track = [...TECH_ITEMS, ...TECH_ITEMS];

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d]">
          Languages &amp; Technologies
        </p>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-[#f1f0ee] dark:from-[#0a0a0a] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-[#f1f0ee] dark:from-[#0a0a0a] to-transparent"
        />

        {reduced ? (
          <div className="flex flex-wrap items-center justify-center gap-3 px-6">
            {TECH_ITEMS.map((item) => (
              <TechChip key={item.name} item={item} />
            ))}
          </div>
        ) : (
          <motion.div
            className="flex w-max items-center gap-4 px-2"
            animate={{ x: ['0%', '-50%'] }}
            transition={{
              repeat: Infinity,
              repeatType: 'loop',
              duration: 28,
              ease: 'linear',
            }}
          >
            {track.map((item, idx) => (
              <TechChip key={`${item.name}-${idx}`} item={item} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
