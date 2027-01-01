import { useState, type FormEvent } from 'react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import { ProgressButton, ScrollReveal } from '../components/motion/MotionPrimitives';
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
    <PublicLayout hideFooter>
      <ParallaxPageHeader
        eyebrow="Institutional Interface"
        title="Connect with Intelligence."
        subtitle={`Initiate a strategic protocol for your digital expansion with ${COMPANY.name}.`}
        watermarkYRatio={0.78}
        extraBottomPadding
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 pt-[clamp(3rem,6vw,5rem)] pb-28 lg:pb-[clamp(3rem,6vw,5rem)] grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScrollReveal className="h-fit order-2 lg:order-1">
          <div className="rounded-[2rem] border border-white/10 bg-[#0a0a0a] text-white p-7 sm:p-9 space-y-6 h-fit">
          <h2 className="text-xl font-bold tracking-[-0.02em]">Office &amp; Channels</h2>
          <div className="space-y-4 text-sm text-slate-300">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-1" />
              <span>{COMPANY.contact.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
              <a href={`mailto:${COMPANY.contact.email}`} className="hover:underline">
                {COMPANY.contact.email}
              </a>
            </div>
            <div className="pt-4 border-t border-white/10 flex flex-col gap-2.5 text-xs font-semibold">
              {COMPANY.ecosystem.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-indigo-300 hover:text-white"
                >
                  <span>{item.name} — {item.url.replace('https://', '')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ))}
              <a
                href={COMPANY.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-300 hover:text-white"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={COMPANY.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-indigo-300 hover:text-white"
              >
                <span>Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.08} className="lg:col-span-2 order-1 lg:order-2">
          <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-7 sm:p-10">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-bold text-[#0a0a0a] dark:text-white">
                Thank you for reaching out
              </h2>
              <p className="text-sm text-[#8d8d8d] dark:text-slate-300">
                Your enquiry has been logged and assigned for review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 rounded-full px-5 py-2.5 text-sm font-semibold bg-[#4f46e5] text-white hover:bg-indigo-600"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0a0a0a] dark:text-slate-200 mb-2">
                <Mail className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400" />
                <span>Send an Enquiry</span>
              </div>

              {error && (
                <div className="rounded-2xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0a0a0a] dark:text-slate-300 mb-1.5">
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
                    className="w-full rounded-2xl border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0a0a0a] dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-2xl border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0a0a0a] dark:text-slate-300 mb-1.5">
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
                  className="w-full rounded-2xl border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0a0a0a] dark:text-slate-300 mb-1.5">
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
                  className="w-full rounded-2xl border border-[#e6e5e2] dark:border-white/15 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                />
              </div>

              <ProgressButton
                type="submit"
                loading={submitting}
                loadingText="Sending..."
                className="w-full sm:w-auto rounded-full px-7 py-3 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm"
              >
                Send Enquiry
              </ProgressButton>
            </form>
          )}
          </div>
        </ScrollReveal>
      </section>
    </PublicLayout>
  );
}
