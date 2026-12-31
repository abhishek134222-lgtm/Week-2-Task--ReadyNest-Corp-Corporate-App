import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Briefcase, MapPin, Search, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  AccordionItem,
  GlassModal,
  ProgressButton,
  SkeletonBlock,
  StaggerItem,
  StaggerList,
} from '../components/motion/MotionPrimitives';
import { apiFetch, ApiError } from '../lib/api';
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
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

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
      await apiFetch(`/api/public/jobs/${selectedJob.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          idToken,
          resumeUrl: resumeUrl.trim(),
          applicantName: applicantName.trim() || undefined,
        }),
        skipAuthHandler: true,
      });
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
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(2.5rem,5vw,4rem)] space-y-6">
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
            Open Positions {!loading && `(${filtered.length})`}
          </h2>
          <div className="flex items-center gap-2">
            {searchOpen ? (
              <div className="flex items-center gap-2 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-slate-900 px-4 py-2">
                <Search className="w-4 h-4 text-[#8d8d8d]" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search role, department..."
                  className="bg-transparent text-sm focus:outline-none w-44 sm:w-56"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/5 px-4 py-2 text-sm font-medium hover:bg-[#e6e5e2] dark:hover:bg-white/10"
              >
                <Search className="w-4 h-4" />
                <span>Search roles</span>
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
          </div>
        ) : loadError ? (
          <div className="rounded-[2rem] border border-amber-300/80 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-950/40 p-5 text-sm text-amber-800 dark:text-amber-200">
            {loadError}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-8 text-center text-sm text-[#8d8d8d]">
            No open positions match your search right now. Check back soon or reach out via Contact.
          </div>
        ) : (
          <StaggerList className="space-y-4">
            {filtered.map((job) => (
              <StaggerItem key={job.id}>
                <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-6 sm:p-8 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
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
                        <span className="rounded-full px-3 py-0.5 bg-white dark:bg-white/10 text-[#4f46e5] dark:text-indigo-300 font-semibold border border-[#e6e5e2] dark:border-white/10">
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

                  <p className="text-sm text-[#0a0a0a]/80 dark:text-slate-300 leading-relaxed">
                    {job.description}
                  </p>

                  {job.requirements && (
                    <AccordionItem title="Role Requirements">
                      <p className="whitespace-pre-line">{job.requirements}</p>
                    </AccordionItem>
                  )}
                </div>
              </StaggerItem>
            ))}
          </StaggerList>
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

