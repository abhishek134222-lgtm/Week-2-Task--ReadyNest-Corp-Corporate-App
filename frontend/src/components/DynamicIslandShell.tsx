import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/**
 * Reusable Dynamic Island header capsule matching NavbarDock's visual design
 * and expand/collapse timing. Dropdown menus that need to escape the pill
 * bounds should be placed in `trailingOutside` so they are never clipped.
 */
export function DynamicIslandShell({
  leading,
  actions,
  trailingOutside,
  defaultOpen = false,
  collapseDelayMs = 3500,
}: {
  leading: ReactNode;
  actions: ReactNode;
  trailingOutside?: ReactNode;
  defaultOpen?: boolean;
  collapseDelayMs?: number;
}) {
  const reduced = useReducedMotion();
  const [islandOpen, setIslandOpen] = useState(defaultOpen);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openIsland = () => {
    clearCloseTimer();
    setIslandOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setIslandOpen(false);
      closeTimerRef.current = null;
    }, collapseDelayMs);
  };

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <div className="sticky top-3 z-40 w-full px-3 flex justify-center pointer-events-none">
      <div
        onMouseEnter={openIsland}
        onMouseMove={openIsland}
        onMouseLeave={scheduleClose}
        onFocus={openIsland}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            scheduleClose();
          }
        }}
        className="pointer-events-auto relative flex items-center max-w-[calc(100vw-1.5rem)]"
      >
        <motion.div
          layout={!reduced}
          transition={
            reduced
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 190, damping: 26, mass: 0.9 }
          }
          className={`relative overflow-hidden rounded-full h-13 flex items-center border border-white/15 bg-[#0a0a0a]/90 backdrop-blur-2xl backdrop-saturate-180 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_14px_38px_rgba(0,0,0,0.42)] transition-[padding,gap] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            islandOpen ? 'px-2.5 sm:px-3.5 gap-2.5 sm:gap-4' : 'px-2.5 gap-2.5'
          }`}
        >
          {/* Subtle top specular reflection */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-[45%] rounded-full bg-gradient-to-b from-white/[0.16] to-transparent"
          />

          {/* Leading brand / logo */}
          <div
            onClick={() => {
              if (islandOpen) {
                scheduleClose();
              } else {
                openIsland();
              }
            }}
            className="relative z-10 shrink-0 flex items-center gap-2 cursor-pointer"
          >
            {leading}
          </div>

          {/* Pulsing indicator dot when collapsed */}
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: islandOpen ? 0 : 1,
              scale: islandOpen ? 0.2 : 1,
              width: islandOpen ? 0 : 8,
            }}
            transition={{ duration: reduced ? 0.08 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 h-2 shrink-0 rounded-full bg-[#2aa88c] shadow-[0_0_8px_rgba(42,168,140,0.9)] ${
              islandOpen ? 'pointer-events-none -ml-2' : 'mr-0.5 animate-pulse'
            }`}
          />

          {/* Expandable actions inside the island */}
          <AnimatePresence initial={false}>
            {islandOpen && (
              <motion.div
                key="island-actions"
                initial={reduced ? { opacity: 0 } : { opacity: 0, width: 0, x: -10, scale: 0.94 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, width: 'auto', x: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0, x: -10, scale: 0.94 }}
                transition={
                  reduced
                    ? { duration: 0.1 }
                    : {
                        width: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
                        x: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                        scale: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                      }
                }
                className="relative z-10 flex items-center gap-1.5 sm:gap-2 overflow-hidden whitespace-nowrap"
              >
                {actions}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Optional unclipped slot (e.g. dropdown menus or mobile menu button) */}
        {trailingOutside && <div className="relative z-20 shrink-0">{trailingOutside}</div>}
      </div>
    </div>
  );
}

