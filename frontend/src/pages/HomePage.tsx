import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Code2, GraduationCap, ShoppingBag } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  MagneticButton,
  StaggerItem,
  StaggerList,
  TiltCard,
} from '../components/motion/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { COMPANY } from '../config/company';

const AREA_ICONS = [Code2, Briefcase, GraduationCap, ShoppingBag];

export function HomePage() {
  const { user, dashboardPath } = useAuth();

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow={COMPANY.name}
        title="Apps and software, jobs, internships, and e-commerce."
        subtitle="ReadyNestCorp brings together software engineering, career opportunities, internship programs, and e-commerce under one roof."
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/services">
            <MagneticButton className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-colors">
              <span>Explore Services</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </Link>
          <Link
            to="/careers"
            className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            View Open Roles
          </Link>
          {user && (
            <Link
              to={dashboardPath()}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold border border-indigo-300 dark:border-sky-400/30 bg-indigo-50 dark:bg-sky-950/40 text-indigo-700 dark:text-sky-300"
            >
              Open {user.role.charAt(0) + user.role.slice(1).toLowerCase()} Panel
            </Link>
          )}
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white mb-6">
            What We Do
          </h2>
          <StaggerList className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {COMPANY.workAreas.map((area, idx) => {
              const Icon = AREA_ICONS[idx % AREA_ICONS.length];
              return (
                <StaggerItem key={area.id}>
                  <TiltCard className="h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 shadow-sm">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {area.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {area.description}
                    </p>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </div>
      </section>
    </PublicLayout>
  );
}
