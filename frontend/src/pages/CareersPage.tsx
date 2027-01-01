import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Briefcase, MapPin, Search, CheckCircle2, AlertTriangle, ExternalLink, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  AccordionItem,
  GlassModal,
  ProgressButton,
  ScrollReveal,
  SkeletonBlock,
  StickyCapsuleHeader,
} from '../components/motion/MotionPrimitives';
import { apiFetch, ApiError, waitForBackendReady } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { COMPANY } from '../config/company';
import type { JobOpening } from '../types';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';

interface FeaturedPosition {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  leadName: string;
  description: string;
  requirements: string;
}

const FEATURED_POSITIONS: FeaturedPosition[] = [
  {
    id: 'feat-fullstack',
    title: 'Full Stack Engineer (Java & React)',
    department: 'Software Engineering',
    location: 'Zirakpur, Punjab',
    employmentType: 'FULL_TIME',
    leadName: 'Aarav Sharma',
    description:
      'Build scalable Spring Boot APIs and modern React interfaces powering ReadyNestCorp enterprise products and internal platforms.',
    requirements:
      '• Proficiency in Java / Spring Boot & TypeScript / React\n• Experience with PostgreSQL and REST API design\n• Strong focus on clean architecture and testing',
  },
  {
    id: 'feat-cloud',
    title: 'Cloud & DevOps Engineer',
    department: 'Cloud Operations',
    location: 'Chandigarh (Hybrid)',
    employmentType: 'FULL_TIME',
    leadName: 'Priya Nair',
    description:
      'Manage production deployments, container orchestration, monitoring, and 99.99% uptime infrastructure across cloud environments.',
    requirements:
      '• Hands-on experience with Docker, CI/CD pipelines, and Linux\n• Familiarity with cloud networking, TLS, and observability\n• Automated infrastructure provisioning mindset',
  },
  {
    id: 'feat-ai',
    title: 'AI & Automation Engineer',
    department: 'Cognitive Systems',
    location: 'Mohali, Punjab',
    employmentType: 'FULL_TIME',
    leadName: 'Ananya Iyer',
    description:
      'Design and integrate LLM workflows, intelligent analytics, and automated business pipelines across client and internal ecosystems.',
    requirements:
      '• Strong Python & API integration skills\n• Experience building agentic or retrieval workflows\n• Ability to ship reliable production automation',
  },
  {
    id: 'feat-data',
    title: 'Data Analytics Specialist',
    department: 'Business Intelligence',
    location: 'Remote (India)',
    employmentType: 'FULL_TIME',
    leadName: 'Rohan Verma',
    description:
      'Transform operational and e-commerce datasets into clear dashboards, forecasting models, and actionable executive reporting.',
    requirements:
      '• Strong SQL, Python/Pandas, and data visualization skills\n• Experience designing clean KPI metrics and reporting pipelines\n• Clear communication with product and leadership teams',
  },
];

function decodeJwtPayload(token: string): { email?: string; name?: string } {
  try {
    const part = token.split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as { email?: string; name?: string };
  } catch {
    return {};
  }
}

export function CareersPage() {
  const { pushToast } = useToast();
  const reduced = useReducedMotion();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState<string>('');
  const [applicantName, setApplicantName] = useState<string>('');
  const [resumeUrl, setResumeUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch<JobOpening[]>('/api/public/jobs', { skipAuthHandler: true });
        if (active) setJobs(data);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof ApiError ? err.message : 'Unable to load open roles right now.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedJob || !GOOGLE_CLIENT_ID || idToken) return;

    const renderGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          if (res.credential) {
            setIdToken(res.credential);
            const payload = decodeJwtPayload(res.credential);
            if (payload.email) setVerifiedEmail(payload.email);
            if (payload.name && !applicantName) setApplicantName(payload.name);
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        width: 300,
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogle();
      return;
    }

    const existing = document.getElementById('google-gsi-script') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', renderGoogle);
      return () => existing.removeEventListener('load', renderGoogle);
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderGoogle;
    document.head.appendChild(script);
  }, [selectedJob, idToken, applicantName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.department.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q)
    );
  }, [jobs, query]);

  const filteredFeatured = useMemo(() => {
    // Only show static fallback roles if the database has 0 openings
    if (jobs.length > 0) return [];
    const q = query.trim().toLowerCase();
    if (!q) return FEATURED_POSITIONS;
    return FEATURED_POSITIONS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.leadName.toLowerCase().includes(q)
    );
  }, [jobs.length, query]);

  const totalCount = filtered.length + filteredFeatured.length;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const source =
      jobs.length > 0
        ? jobs.map((j) => ({
            id: `db-${j.id}`,
            title: j.title,
            department: j.department,
            location: j.location,
          }))
        : FEATURED_POSITIONS.map((p) => ({
            id: p.id,
            title: p.title,
            department: p.department,
            location: p.location,
          }));
    return source
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [jobs, query]);

  const openApplyModal = (job: JobOpening) => {
    setSelectedJob(job);
    setIdToken(null);
    setVerifiedEmail('');
    setApplicantName('');
    setResumeUrl('');
    setApplyError(null);
  };

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    if (!idToken) {
      setApplyError('Please verify your email with Continue with Google first.');
      return;
    }
    if (!resumeUrl.trim().startsWith('https://')) {
      setApplyError('Resume link must start with https://');
      return;
    }
    setApplyError(null);
    setSubmitting(true);
    try {
      let targetJobId: number | null = selectedJob.id > 0 ? selectedJob.id : null;

      // If user clicked a featured fallback role while the server was waking up,
      // wait for readiness and resolve the live job ID or submit via enquiry API.
      if (targetJobId === null) {
        const ready = await waitForBackendReady({ timeoutMs: 90_000 });
        if (!ready) {
          throw new ApiError(
            'Backend server is waking up. Please try again in a moment.',
            0,
            { isNetworkError: true, isTimeout: true }
          );
        }
        const liveJobs = await apiFetch<JobOpening[]>('/api/public/jobs', {
          skipAuthHandler: true,
        });
        setJobs(liveJobs);
        const matched = liveJobs.find(
          (j) => j.title.trim().toLowerCase() === selectedJob.title.trim().toLowerCase()
        );
        if (matched) {
          targetJobId = matched.id;
        }
      }

      if (targetJobId !== null) {
        await apiFetch(`/api/public/jobs/${targetJobId}/apply`, {
          method: 'POST',
          body: JSON.stringify({
            idToken,
            resumeUrl: resumeUrl.trim(),
            applicantName: applicantName.trim() || undefined,
          }),
          skipAuthHandler: true,
        });
      } else {
        await apiFetch('/api/public/contact', {
          method: 'POST',
          body: JSON.stringify({
            name: applicantName.trim() || verifiedEmail,
            email: verifiedEmail,
            subject: `Application: ${selectedJob.title}`,
            message: `Role: ${selectedJob.title}\nVerified Google Email: ${verifiedEmail}\nResume: ${resumeUrl.trim()}`,
          }),
          skipAuthHandler: true,
        });
      }

      pushToast({
        title: 'Application submitted',
        description: `Applied to ${selectedJob.title} as ${verifiedEmail}.`,
        variant: 'success',
      });
      setSelectedJob(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit application.';
      setApplyError(msg);
      pushToast({ title: 'Application failed', description: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="Careers"
        title="Build reliable systems with ReadyNestCorp."
        subtitle="Explore open positions across our engineering and operations teams."
        watermarkYRatio={0.78}
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(2.5rem,5vw,4rem)] space-y-6">
        <ScrollReveal>
          <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-[#0a0a0a] dark:text-slate-200">
            Looking for an internship? Visit the ReadyNestCorp internship portal.
          </p>
          <a
            href={COMPANY.links.internship}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white"
          >
            <span>internship.readynest.in</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          </div>
        </ScrollReveal>

        <StickyCapsuleHeader>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <h2 className="text-[clamp(1.25rem,2.2vw,1.85rem)] font-bold tracking-[-0.03em] bg-gradient-to-b from-[#0a0a0a] to-[#4f46e5] dark:from-white dark:to-[#2aa88c] bg-clip-text text-transparent">
              Open Positions {!loading && `(${totalCount})`}
            </h2>

            <div className="flex items-center justify-center">
            <motion.div
              layout={!reduced}
              transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 28 }}
              className="relative flex items-center"
            >
              <AnimatePresence mode="wait" initial={false}>
                {searchOpen ? (
                  <motion.div
                    key="search-input"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, width: 140, scale: 0.96 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, width: 280, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, width: 140, scale: 0.96 }}
                    transition={
                      reduced
                        ? { duration: 0.1 }
                        : { type: 'spring', stiffness: 360, damping: 28 }
                    }
                    className="relative"
                  >
                    <div className="flex items-center gap-2 rounded-full border border-[#4f46e5]/40 dark:border-indigo-400/40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-4 py-2 shadow-sm overflow-hidden max-w-[calc(100vw-2rem)]">
                      <Search className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400 shrink-0" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        autoFocus
                        value={query}
                        onFocus={() => setSuggestionsOpen(true)}
                        onBlur={() => setTimeout(() => setSuggestionsOpen(false), 150)}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setSuggestionsOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setQuery('');
                            setSuggestionsOpen(false);
                            setSearchOpen(false);
                          }
                        }}
                        placeholder="Search role, department..."
                        aria-label="Search open positions"
                        className="bg-transparent text-sm focus:outline-none w-full min-w-0 text-[#0a0a0a] dark:text-white placeholder:text-[#8d8d8d]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (query) {
                            setQuery('');
                            setSuggestionsOpen(false);
                            searchInputRef.current?.focus();
                          } else {
                            setSuggestionsOpen(false);
                            setSearchOpen(false);
                          }
                        }}
                        aria-label={query ? 'Clear search' : 'Close search'}
                        className="p-0.5 rounded-full text-[#8d8d8d] hover:text-[#0a0a0a] dark:hover:text-white transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Matching Role Suggestions Dropdown */}
                    <AnimatePresence>
                      {suggestionsOpen && suggestions.length > 0 && (
                        <motion.ul
                          role="listbox"
                          aria-label="Matching role suggestions"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute left-0 right-0 mt-2 rounded-2xl border border-[#e6e5e2] dark:border-white/15 bg-white/95 dark:bg-[#141418]/95 backdrop-blur-xl shadow-[0_18px_40px_rgba(0,0,0,0.16)] dark:shadow-[0_18px_40px_rgba(0,0,0,0.6)] p-1.5 z-50 max-h-60 overflow-y-auto"
                        >
                          {suggestions.map((item) => (
                            <li key={item.id}>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setQuery(item.title);
                                  setSuggestionsOpen(false);
                                }}
                                className="w-full text-left rounded-xl px-3 py-2 hover:bg-[#f1f0ee] dark:hover:bg-white/10 transition-colors"
                              >
                                <p className="text-xs font-semibold text-[#0a0a0a] dark:text-white truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-[#8d8d8d] truncate">
                                  {item.department} &bull; {item.location}
                                </p>
                              </button>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ) : (
                  <motion.button
                    key="search-trigger"
                    type="button"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    transition={
                      reduced
                        ? { duration: 0.1 }
                        : { type: 'spring', stiffness: 400, damping: 26 }
                    }
                    whileHover={reduced ? undefined : { scale: 1.03 }}
                    whileTap={reduced ? undefined : { scale: 0.96 }}
                    onClick={() => setSearchOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-white/85 dark:bg-[#141418]/85 backdrop-blur-xl px-4 py-2 text-sm font-medium hover:bg-[#e6e5e2] dark:hover:bg-white/10 transition-colors shadow-sm"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search roles</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
          </div>
        </StickyCapsuleHeader>

        {loading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
          </div>
        ) : totalCount === 0 ? (
          <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-8 text-center text-sm text-[#8d8d8d]">
            No open positions match your search right now. Check back soon or reach out via Contact.
          </div>
        ) : (
          <div className="relative space-y-6 pt-4 pb-10">
            {loadError && (
              <div className="rounded-[2rem] border border-amber-300/80 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-950/40 p-4 text-xs text-amber-800 dark:text-amber-200">
                {loadError} Showing featured roles below.
              </div>
            )}

            {filtered.map((job, idx) => {
              const isDarkCard = idx % 2 === 1;
              return (
                <div
                  key={job.id}
                  style={{
                    top: `calc(14.5rem + ${idx * 12}px)`,
                    zIndex: 10 + idx,
                  }}
                  className={`sticky rounded-[2rem] border p-6 sm:p-8 space-y-4 transition-[transform,box-shadow] duration-300 ${
                    isDarkCard
                      ? 'bg-[#0a0a0a] text-white border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.28)]'
                      : 'bg-[#f1f0ee] dark:bg-[#141418] text-[#0a0a0a] dark:text-white border-[#e6e5e2] dark:border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.02em]">
                        {job.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#8d8d8d]">
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          {job.department}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {job.location}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 font-semibold border ${
                            isDarkCard
                              ? 'bg-white/10 text-[#34B295] border-white/15'
                              : 'bg-white dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border-[#e6e5e2] dark:border-white/10'
                          }`}
                        >
                          {job.employmentType.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openApplyModal(job)}
                      className="shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm"
                    >
                      Apply Now
                    </button>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      isDarkCard ? 'text-slate-300' : 'text-[#0a0a0a]/80 dark:text-slate-300'
                    }`}
                  >
                    {job.description}
                  </p>

                  {job.requirements && (
                    <AccordionItem title="Role Requirements">
                      <p className="whitespace-pre-line">{job.requirements}</p>
                    </AccordionItem>
                  )}
                </div>
              );
            })}

            {filteredFeatured.map((pos, fIdx) => {
              const idx = filtered.length + fIdx;
              const isDarkCard = idx % 2 === 1;
              return (
                <div
                  key={pos.id}
                  style={{
                    top: `calc(14.5rem + ${idx * 12}px)`,
                    zIndex: 10 + idx,
                  }}
                  className={`sticky rounded-[2rem] border p-6 sm:p-8 space-y-4 transition-[transform,box-shadow] duration-300 ${
                    isDarkCard
                      ? 'bg-[#0a0a0a] text-white border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.28)]'
                      : 'bg-[#f1f0ee] dark:bg-[#141418] text-[#0a0a0a] dark:text-white border-[#e6e5e2] dark:border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.02em]">
                        {pos.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#8d8d8d]">
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          {pos.department}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {pos.location}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isDarkCard ? 'text-slate-200' : 'text-[#0a0a0a] dark:text-slate-200'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#2aa88c]" />
                          Lead: {pos.leadName}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 font-semibold border ${
                            isDarkCard
                              ? 'bg-white/10 text-[#34B295] border-white/15'
                              : 'bg-white dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 border-[#e6e5e2] dark:border-white/10'
                          }`}
                        >
                          {pos.employmentType.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openApplyModal({
                          id: -(fIdx + 1),
                          title: pos.title,
                          department: pos.department,
                          location: pos.location,
                          employmentType: pos.employmentType,
                          description: pos.description,
                          requirements: pos.requirements,
                          status: 'OPEN',
                          createdAt: '',
                        })
                      }
                      className="shrink-0 inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm cursor-pointer"
                    >
                      Apply Now
                    </button>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      isDarkCard ? 'text-slate-300' : 'text-[#0a0a0a]/80 dark:text-slate-300'
                    }`}
                  >
                    {pos.description}
                  </p>

                  <AccordionItem title="Role Requirements">
                    <p className="whitespace-pre-line">{pos.requirements}</p>
                  </AccordionItem>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <GlassModal
        open={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Apply: ${selectedJob.title}` : 'Apply'}
      >
        {selectedJob && (
          <form onSubmit={handleApply} className="space-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Applying verifies your email via Google and does not create a portal account. One application per email per role.
            </p>

            {!GOOGLE_CLIENT_ID ? (
              <div className="rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/50 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Google Sign-In is not configured</p>
                  <p className="mt-0.5">
                    Set <code>VITE_GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_ID</code> to enable job applications.
                  </p>
                </div>
              </div>
            ) : !idToken ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Step 1: Verify your email with Google
                </p>
                <div ref={googleBtnRef} className="min-h-[44px]" />
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 p-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>Verified Google email: <strong>{verifiedEmail}</strong></span>
              </div>
            )}

            {applyError && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {applyError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Resume Link (HTTPS required)
              </label>
              <input
                type="url"
                required
                pattern="https://.*"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <ProgressButton
              type="submit"
              loading={submitting}
              loadingText="Submitting..."
              disabled={!idToken || !GOOGLE_CLIENT_ID}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white"
            >
              Submit Application
            </ProgressButton>
          </form>
        )}
      </GlassModal>
    </PublicLayout>
  );
}

