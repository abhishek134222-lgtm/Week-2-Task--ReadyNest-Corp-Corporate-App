import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  Briefcase,
  Building2,
  Home,
  LayoutDashboard,
  Layers,
  LogIn,
  Mail,
  Moon,
  Sun,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useIsTouch } from './motion/MotionPrimitives';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/about', label: 'About', icon: Building2 },
  { to: '/services', label: 'Services', icon: Layers },
  { to: '/careers', label: 'Careers', icon: Briefcase },
  { to: '/contact', label: 'Contact', icon: Mail },
];

function DockLink({
  item,
  active,
  mouseX,
}: {
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
  mouseX: MotionValue<number>;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useReducedMotion();
  const isTouch = useIsTouch();

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const scaleRaw = useTransform(distance, [-120, 0, 120], [1, 1.18, 1]);
  const scale = useSpring(scaleRaw, { stiffness: 320, damping: 24 });
  const Icon = item.icon;

  return (
    <Link
      ref={ref}
      to={item.to}
      className={`relative px-3.5 py-2 rounded-full text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        active
          ? 'text-slate-950 dark:text-white'
          : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
      }`}
    >
      {active && (
        <motion.span
          layoutId="dock-pill"
          transition={
            reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }
          }
          className="absolute inset-0 rounded-full bg-indigo-500/15 dark:bg-sky-400/20 border border-indigo-500/25 dark:border-sky-400/30"
        />
      )}
      <motion.span
        style={reduced || isTouch ? undefined : { scale }}
        className="relative z-10 inline-flex items-center gap-1.5 origin-bottom"
      >
        <Icon className="w-4 h-4" />
        <span>{item.label}</span>
      </motion.span>
    </Link>
  );
}

export function NavbarDock() {
  const { pathname } = useLocation();
  const { user, dashboardPath, serverStatus } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const mouseX = useMotionValue(Infinity);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl">
            <Logo />
          </Link>

          {/* Desktop macOS-style Top Dock */}
          <nav
            aria-label="Main navigation"
            onMouseMove={(e) => mouseX.set(e.clientX)}
            onMouseLeave={() => mouseX.set(Infinity)}
            className="hidden md:flex items-center gap-1 rounded-full px-2 py-1 border border-slate-200/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 backdrop-blur-xl shadow-sm"
          >
            {NAV_ITEMS.map((item) => (
              <DockLink
                key={item.to}
                item={item}
                active={pathname === item.to}
                mouseX={mouseX}
              />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {serverStatus === 'waking' && (
              <span
                title="Connecting to backend server in background"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium bg-amber-100/90 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/60 dark:border-amber-500/30"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Waking server
              </span>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-white/15 bg-white/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                to={dashboardPath()}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 shadow-sm transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
                active
                  ? 'text-indigo-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
