import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import { COMPANY } from '../config/company';
import { Building2, UserCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow={`About ${COMPANY.name}`}
        title="Apps and software, jobs, internships, and e-commerce."
        subtitle="An overview of ReadyNestCorp and its leadership."
      />

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-sky-400">
            <Building2 className="w-5 h-5" />
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">Company Overview</h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {COMPANY.name} works across apps and software, jobs, internships, and e-commerce. Alongside our public offerings and learning initiatives, we operate an internal workspace for team coordination, attendance, and leave management.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 sm:p-8 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {COMPANY.founder.title}
            </p>
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">
              {COMPANY.founder.name}
            </h2>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
