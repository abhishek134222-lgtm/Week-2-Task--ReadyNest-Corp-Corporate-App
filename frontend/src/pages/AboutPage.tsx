import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import { COMPANY } from '../config/company';
import { Building2, ExternalLink, Globe, UserCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow={`About ${COMPANY.name}`}
        title="Apps and software, jobs, internships, and e-commerce."
        subtitle="An overview of ReadyNestCorp and its leadership."
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5rem)] space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-7 sm:p-10 space-y-4">
            <div className="flex items-center gap-2.5 text-[#4f46e5] dark:text-indigo-400">
              <Building2 className="w-5 h-5" />
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
                Company Overview
              </h2>
            </div>
            <p className="text-base text-[#0a0a0a]/80 dark:text-slate-300 leading-relaxed">
              {COMPANY.name} works across apps and software, jobs, internships, and e-commerce. Alongside our public offerings and learning initiatives, we operate an internal workspace for team coordination, attendance, and leave management.
            </p>
          </div>

          <div className="rounded-[2rem] bg-[#0a0a0a] text-white border border-white/10 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="w-12 h-12 rounded-2xl bg-[#4f46e5]/20 text-indigo-300 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d]">
                {COMPANY.founder.title}
              </p>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-white mt-1">
                {COMPANY.founder.name}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-white dark:bg-white/[0.03] p-7 sm:p-10 space-y-5">
          <div className="flex items-center gap-2.5 text-[#4f46e5] dark:text-indigo-400">
            <Globe className="w-5 h-5" />
            <h2 className="text-xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
              Official Links
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm font-semibold">
            <a
              href={COMPANY.links.internship}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/5 px-5 py-3 flex items-center justify-between hover:border-[#4f46e5] dark:hover:border-indigo-400 transition-colors"
            >
              <span>internship.readynest.in</span>
              <ExternalLink className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400" />
            </a>
            <a
              href={COMPANY.links.learn}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/5 px-5 py-3 flex items-center justify-between hover:border-[#4f46e5] dark:hover:border-indigo-400 transition-colors"
            >
              <span>learn.readynest.in</span>
              <ExternalLink className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400" />
            </a>
            <a
              href={COMPANY.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/5 px-5 py-3 flex items-center justify-between hover:border-[#4f46e5] dark:hover:border-indigo-400 transition-colors"
            >
              <span>LinkedIn</span>
              <ExternalLink className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400" />
            </a>
            <a
              href={COMPANY.links.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/5 px-5 py-3 flex items-center justify-between hover:border-[#4f46e5] dark:hover:border-indigo-400 transition-colors"
            >
              <span>Instagram</span>
              <ExternalLink className="w-4 h-4 text-[#4f46e5] dark:text-indigo-400" />
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
