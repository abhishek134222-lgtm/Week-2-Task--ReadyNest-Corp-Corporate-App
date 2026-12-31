import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Code2, ExternalLink, GraduationCap, ShoppingBag } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  MagneticButton,
  StaggerItem,
  StaggerList,
  TiltCard,
} from '../components/motion/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { COMPANY } from '../config/company';
import { TechMarquee } from '../components/TechMarquee';
import { ReadyNestHeroLogo } from '../components/ReadyNestHeroLogo';

const AREA_ICONS = [Code2, Briefcase, GraduationCap, ShoppingBag];

export function HomePage() {
  const { user, dashboardPath } = useAuth();

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow={COMPANY.name}
        title="Apps and software, jobs, internships, and e-commerce."
        subtitle="ReadyNestCorp builds applications and software while connecting talent with jobs, internships, and learning."
        watermark="READYNEST"
      />

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5.5rem)] space-y-[clamp(3.5rem,7vw,6rem)]">
        {/* About Statement & Interactive ReadyNest Logo */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d]">
                About ReadyNestCorp
              </p>
              <h2 className="text-[clamp(1.75rem,3.4vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
                One organization spanning software engineering, career openings, practical internships, and e-commerce.
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/services">
                <MagneticButton className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white shadow-sm transition-colors">
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
              </Link>
              <Link
                to="/careers"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-[#e6e5e2] dark:border-white/15 bg-[#f1f0ee] dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#e6e5e2] dark:hover:bg-white/15 transition-colors"
              >
                View Open Roles
              </Link>
              {user && (
                <Link
                  to={dashboardPath()}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-[#4f46e5]/30 bg-indigo-50 dark:bg-indigo-950/40 text-[#4f46e5] dark:text-indigo-300"
                >
                  Open {user.role.charAt(0) + user.role.slice(1).toLowerCase()} Panel
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <ReadyNestHeroLogo />
          </div>
        </div>

        {/* Black Cards for the Four Work Areas */}
        <div className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#e6e5e2] dark:border-white/10 pb-4">
            <h2 className="text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
              Four Work Areas
            </h2>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8d8d8d]">
              01 — 04
            </span>
          </div>

          <StaggerList className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {COMPANY.workAreas.map((area, idx) => {
              const Icon = AREA_ICONS[idx % AREA_ICONS.length];
              return (
                <StaggerItem key={area.id}>
                  <TiltCard className="h-full rounded-[2rem] border border-white/10 bg-[#0a0a0a] text-white p-7 flex flex-col justify-between gap-8 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-2xl bg-[#4f46e5]/20 text-indigo-300 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold tracking-[0.14em] text-[#8d8d8d]">
                        0{idx + 1}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.02em] text-white">
                        {area.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                        {area.description}
                      </p>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </div>

        {/* Continuous Languages & Technologies Strip */}
        <TechMarquee />

        {/* Service Rows */}
        <div className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#e6e5e2] dark:border-white/10 pb-4">
            <h2 className="text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold tracking-[-0.03em] text-[#0a0a0a] dark:text-white">
              Services &amp; Platforms
            </h2>
            <Link
              to="/services"
              className="text-sm font-semibold text-[#4f46e5] dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              <span>All services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="divide-y divide-[#e6e5e2] dark:divide-white/10 rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] overflow-hidden">
            {COMPANY.services.map((svc, idx) => (
              <div
                key={svc.id}
                className="p-6 sm:px-8 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/60 dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-start sm:items-center gap-5">
                  <span className="text-xs font-semibold tracking-[0.14em] text-[#8d8d8d] shrink-0">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
                      {svc.title}
                    </h3>
                    <p className="text-sm text-[#8d8d8d] dark:text-slate-300 mt-1">
                      {svc.summary}
                    </p>
                  </div>
                </div>

                {'externalUrl' in svc ? (
                  <a
                    href={svc.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start md:self-center shrink-0 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] hover:opacity-90 transition-opacity"
                  >
                    <span>{svc.linkLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={svc.internalTo}
                    className="self-start md:self-center shrink-0 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold border border-[#e6e5e2] dark:border-white/20 bg-white dark:bg-white/10 text-[#0a0a0a] dark:text-white hover:bg-[#0a0a0a] hover:text-white dark:hover:bg-white dark:hover:text-[#0a0a0a] transition-colors"
                  >
                    <span>{svc.linkLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
