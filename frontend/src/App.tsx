import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { InfinityLoader } from './components/InfinityLoader';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { installGlobalClickSound } from './lib/sound';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { CareersPage } from './pages/CareersPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const WorkSphereApp = lazy(() =>
  import('./worksphere/WorkSphereApp').then((m) => ({ default: m.WorkSphereApp }))
);

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#ffffff] dark:bg-[#0a0a0a] text-sm text-slate-500 dark:text-slate-400">
      Loading workspace...
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

const PUBLIC_WEBSITE_PATHS = new Set(['/', '/about', '/services', '/careers', '/contact']);

const ORGANIC_BLOBS = [
  '48% 52% 44% 56% / 54% 46% 52% 48%',
  '56% 44% 58% 42% / 46% 55% 45% 54%',
  '44% 56% 50% 50% / 58% 42% 54% 46%',
  '52% 48% 42% 58% / 48% 56% 44% 52%',
];

interface BurnState {
  key: number;
  x: number;
  y: number;
  duration: number;
  rotation: number;
  blob: string;
}

function PaperBurnTransition() {
  const { pathname } = useLocation();
  const { dark } = useTheme();
  const reduced = useReducedMotion();
  const isFirst = useRef(true);
  const lastClickRef = useRef<{ x: number; y: number }>({ x: 50, y: 45 });
  const [burn, setBurn] = useState<BurnState | null>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const x = window.innerWidth > 0 ? (e.clientX / window.innerWidth) * 100 : 50;
      const y = window.innerHeight > 0 ? (e.clientY / window.innerHeight) * 100 : 45;
      lastClickRef.current = { x, y };
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (reduced) return;
    if (!PUBLIC_WEBSITE_PATHS.has(pathname)) {
      setBurn(null);
      return;
    }

    const duration = 1.8 + Math.random() * 0.9; // 1.8s–2.7s organic smooth timing
    const rotation = (Math.random() - 0.5) * 44; // subtle random angle drift
    const blob = ORGANIC_BLOBS[Math.floor(Math.random() * ORGANIC_BLOBS.length)];

    setBurn({
      key: Date.now(),
      x: lastClickRef.current.x,
      y: lastClickRef.current.y,
      duration,
      rotation,
      blob,
    });
  }, [pathname, reduced]);

  const veilColor = dark ? 'rgba(10, 10, 10, 0.68)' : 'rgba(255, 252, 246, 0.72)';
  const ringGradient = dark
    ? 'radial-gradient(circle, transparent 52%, rgba(56,189,248,0.34) 60%, rgba(79,70,229,0.36) 66%, rgba(42,168,140,0.28) 72%, rgba(10,10,10,0.45) 78%, transparent 84%)'
    : 'radial-gradient(circle, transparent 52%, rgba(251,191,36,0.42) 60%, rgba(251,146,60,0.32) 66%, rgba(79,70,229,0.20) 72%, rgba(241,240,238,0.5) 78%, transparent 84%)';
  const secondaryGlow = dark
    ? 'radial-gradient(circle, transparent 58%, rgba(244,114,182,0.18) 66%, transparent 76%)'
    : 'radial-gradient(circle, transparent 58%, rgba(42,168,140,0.22) 66%, transparent 76%)';

  return (
    <AnimatePresence>
      {burn !== null && (
        <motion.div
          key={burn.key}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: burn.duration, ease: [0.33, 1, 0.68, 1] }}
          onAnimationComplete={() => setBurn(null)}
          className="fixed inset-0 z-[100] pointer-events-none overflow-hidden"
        >
          {/* Soft theme-aware veil burning open from the clicked button */}
          <motion.div
            initial={{ clipPath: `circle(0% at ${burn.x}% ${burn.y}%)` }}
            animate={{ clipPath: `circle(165% at ${burn.x}% ${burn.y}%)` }}
            transition={{ duration: burn.duration * 0.94, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
            style={{
              backgroundColor: veilColor,
              WebkitMaskImage: `radial-gradient(circle at ${burn.x}% ${burn.y}%, transparent 0%, transparent 60%, black 70%, black 100%)`,
              maskImage: `radial-gradient(circle at ${burn.x}% ${burn.y}%, transparent 0%, transparent 60%, black 70%, black 100%)`,
            }}
          />

          {/* Primary organic glowing edge ring */}
          <motion.div
            initial={{ scale: 0.06, opacity: 0.95, rotate: 0 }}
            animate={{ scale: 3.6, opacity: 0, rotate: burn.rotation }}
            transition={{ duration: burn.duration * 0.96, ease: [0.22, 1, 0.36, 1] }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[55vmax] h-[55vmax]"
            style={{
              left: `${burn.x}%`,
              top: `${burn.y}%`,
              borderRadius: burn.blob,
              background: ringGradient,
              filter: 'blur(8px)',
            }}
          />

          {/* Subtle trailing secondary wisp */}
          <motion.div
            initial={{ scale: 0.04, opacity: 0.7, rotate: -burn.rotation * 0.5 }}
            animate={{ scale: 3.1, opacity: 0, rotate: burn.rotation * 0.6 }}
            transition={{ duration: burn.duration, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[50vmax] h-[50vmax]"
            style={{
              left: `${burn.x}%`,
              top: `${burn.y}%`,
              borderRadius: burn.blob,
              background: secondaryGlow,
              filter: 'blur(12px)',
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function GlobalClickSound() {
  useEffect(() => installGlobalClickSound(), []);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const routeKey =
    location.pathname === '/login' || location.pathname === '/register'
      ? location.pathname
      : 'app';

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={routeKey}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<RouteFallback />}>
                <DashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager"
          element={
            <ProtectedRoute allowedRoles={['MANAGER']}>
              <Suspense fallback={<RouteFallback />}>
                <DashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <Suspense fallback={<RouteFallback />}>
                <DashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/app/worksphere"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE']}>
              <Suspense fallback={<RouteFallback />}>
                <WorkSphereApp />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <InfinityLoader />
      <GlobalClickSound />
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <ScrollToTop />
              <PaperBurnTransition />
              <AnimatedRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
