import { useState, type FormEvent } from 'react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import { ProgressButton } from '../components/motion/MotionPrimitives';
import { apiFetch, ApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { COMPANY } from '../config/company';
import { CheckCircle2, ExternalLink, Mail, MapPin } from 'lucide-react';

export function ContactPage() {
  const { pushToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
        skipAuthHandler: true,
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      pushToast({
        title: 'Enquiry received',
        description: 'Our team will review your message shortly.',
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to send enquiry right now.';
      setError(msg);
      pushToast({ title: 'Could not send enquiry', description: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="Contact"
        title={`Get in touch with ${COMPANY.name}.`}
        subtitle="Send an enquiry directly to our team. No account is required."
      />

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-5 h-fit">
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">Office &amp; Channels</h2>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-indigo-600 dark:text-sky-400 shrink-0 mt-1" />
              <span>{COMPANY.contact.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-indigo-600 dark:text-sky-400 shrink-0" />
              <a href={`mailto:${COMPANY.contact.email}`} className="hover:underline">
                {COMPANY.contact.email}
              </a>
            </div>
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex flex-col gap-2 text-xs font-semibold">
              <a
                href={COMPANY.links.internship}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-sky-400 hover:underline"
              >
                <span>internship.readynest.in</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={COMPANY.links.learn}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-sky-400 hover:underline"
              >
                <span>learn.readynest.in</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={COMPANY.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-sky-400 hover:underline"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={COMPANY.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-sky-400 hover:underline"
              >
                <span>Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 sm:p-8 shadow-sm">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Thank you for reaching out
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your enquiry has been logged and assigned for review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Mail className="w-4 h-4 text-indigo-600 dark:text-sky-400" />
                <span>Send an Enquiry</span>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Message
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about your enquiry (at least 10 characters)..."
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <ProgressButton
                type="submit"
                loading={submitting}
                loadingText="Sending..."
                className="w-full sm:w-auto rounded-xl px-6 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
              >
                Send Enquiry
              </ProgressButton>
            </form>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
