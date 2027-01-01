import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface TechItem {
  name: string;
  icon: ReactNode;
}

const TECH_ITEMS: TechItem[] = [
  {
    name: 'Java',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M9 17c-2.5.7-2.5 2 0 2.5 3 .6 6.5.5 9-.2 1.2-.3 1.4-1.2.3-1.6" stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M7 11h8v3.5a4 4 0 0 1-8 0V11Z" stroke="#EA580C" strokeWidth="1.7" />
        <path d="M15 11.5h1.8a1.7 1.7 0 0 1 0 3.4H15" stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M10 8c0-1.3 1.5-1.7 1.5-3M13 8c0-1.3 1.5-1.7 1.5-3" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Spring Boot',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M19.5 4.5C13 4.5 6.5 8 5.2 14.5c-.5 2.4.8 4.5 3.3 4.8 5.5.7 10.5-3.8 11-14.8Z" fill="#16A34A" fillOpacity="0.18" stroke="#16A34A" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M6 18c2.5-3 6-5.5 11-7" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'React',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="2" fill="#0EA5E9" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="#0EA5E9" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" stroke="#0EA5E9" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" stroke="#0EA5E9" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#2563EB" />
        <path d="M6.5 11h5M9 11v6.5M14.5 12.2c.6-.5 1.7-.6 2.4-.2.5.3.7.7.7 1.1M14 16.5c.7.6 2 .8 2.9.3.8-.5.9-1.6.1-2.1l-1.9-.9c-.7-.3-.7-1.2 0-1.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M6 10c1-2.5 2.7-3.5 5-3 1.4.3 2.3 1.3 3.2 2.2 1 .9 2 1.8 3.8 1.8 2 0 3.3-1 4-3-1 2.5-2.7 3.5-5 3-1.4-.3-2.3-1.3-3.2-2.2-1-.9-2-1.8-3.8-1.8-2 0-3.3 1-4 3Z" fill="#06B6D4" />
        <path d="M2 16c1-2.5 2.7-3.5 5-3 1.4.3 2.3 1.3 3.2 2.2 1 .9 2 1.8 3.8 1.8 2 0 3.3-1 4-3-1 2.5-2.7 3.5-5 3-1.4-.3-2.3-1.3-3.2-2.2-1-.9-2-1.8-3.8-1.8-2 0-3.3 1-4 3Z" fill="#06B6D4" />
      </svg>
    ),
  },
  {
    name: 'PostgreSQL',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="6.5" rx="7" ry="3" stroke="#2563EB" strokeWidth="1.7" />
        <path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" stroke="#2563EB" strokeWidth="1.7" />
      </svg>
    ),
  },
  {
    name: 'Python',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M12 3c-3 0-3.5 1.4-3.5 3v2h4v1H6.5C4.5 9 3 10.4 3 13c0 2.5 1.2 4 3 4h1.5v-2.2c0-1.5 1.2-2.8 2.8-2.8h4.2c1.4 0 2.5-1.1 2.5-2.5V6c0-1.7-1.2-3-5-3Z" fill="#3B82F6" />
        <path d="M12 21c3 0 3.5-1.4 3.5-3v-2h-4v-1h6c2 0 3.5-1.4 3.5-4 0-2.5-1.2-4-3-4h-1.5v2.2c0 1.5-1.2 2.8-2.8 2.8H9.5C8.1 12 7 13.1 7 14.5V18c0 1.7 1.2 3 5 3Z" fill="#EAB308" />
        <circle cx="9.8" cy="5.8" r="0.8" fill="#fff" />
        <circle cx="14.2" cy="18.2" r="0.8" fill="#fff" />
      </svg>
    ),
  },
  {
    name: 'Docker',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M3 13.5h15.5c1.5 0 2.5-1 3-2-.7-.5-1.8-.6-2.5-.2-.2-1-.9-1.7-1.8-2.1-.6.8-.7 1.8-.3 2.8H3c0 3.5 2.5 6 7 6 4.8 0 8.5-2.5 9.5-6.5" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="5" y="9.5" width="2.5" height="2.2" fill="#0284C7" />
        <rect x="8.5" y="9.5" width="2.5" height="2.2" fill="#0284C7" />
        <rect x="12" y="9.5" width="2.5" height="2.2" fill="#0284C7" />
        <rect x="8.5" y="6.5" width="2.5" height="2.2" fill="#0284C7" />
      </svg>
    ),
  },
  {
    name: 'Node.js',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8Z" fill="#16A34A" fillOpacity="0.16" stroke="#16A34A" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9.5 15V9l5 6V9" stroke="#16A34A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Cloud & DevOps',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
        <path d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 6.8 9.2 3.8 3.8 0 0 0 7 18Z" fill="#4F46E5" fillOpacity="0.16" stroke="#4F46E5" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
];

function TechChip({
  item,
  index,
  animateWave = false,
}: {
  item: TechItem;
  index: number;
  animateWave?: boolean;
}) {
  return (
    <motion.div
      animate={
        animateWave
          ? {
              y: [-7, 7, -7],
              rotate: [-1.1, 1.1, -1.1],
            }
          : undefined
      }
      transition={
        animateWave
          ? {
              repeat: Infinity,
              duration: 3.8,
              ease: 'easeInOut',
              delay: -(index * 0.42),
            }
          : undefined
      }
      className="shrink-0 inline-flex items-center gap-2.5 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-white/[0.06] px-4 py-2 shadow-xs will-change-transform"
    >
      <span className="inline-flex items-center justify-center shrink-0">
        {item.icon}
      </span>
      <span className="text-sm font-semibold tracking-[-0.01em] text-[#0a0a0a] dark:text-white whitespace-nowrap">
        {item.name}
      </span>
    </motion.div>
  );
}

const HEADING_TEXT = 'Modern Tech Stack You Will Ship With';

export function TechMarquee() {
  const reduced = useReducedMotion();
  const track = [...TECH_ITEMS, ...TECH_ITEMS];

  return (
    <div className="space-y-4">
      <div className="text-center py-2">
        <h3
          aria-label={HEADING_TEXT}
          className="text-lg sm:text-2xl font-bold tracking-[-0.025em] text-[#0a0a0a] dark:text-white inline-flex flex-wrap justify-center drop-shadow-xs"
        >
          {reduced
            ? HEADING_TEXT
            : Array.from(HEADING_TEXT).map((ch, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  animate={{ y: [-3, 3, -3] }}
                  transition={{
                    repeat: Infinity,
                    duration: 3.0,
                    ease: 'easeInOut',
                    delay: -(i * 0.1),
                  }}
                  className="inline-block whitespace-pre will-change-transform bg-gradient-to-b from-[#0a0a0a] to-[#4f46e5] dark:from-white dark:to-[#2aa88c] bg-clip-text text-transparent"
                >
                  {ch}
                </motion.span>
              ))}
        </h3>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] py-8">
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
            {TECH_ITEMS.map((item, idx) => (
              <TechChip key={item.name} item={item} index={idx} />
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
              <TechChip
                key={`${item.name}-${idx}`}
                item={item}
                index={idx}
                animateWave
              />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
