import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Code2, ExternalLink, GraduationCap, ShoppingBag } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  GlassModal,
  StaggerItem,
  StaggerList,
  TiltCard,
} from '../components/motion/MotionPrimitives';
import { COMPANY } from '../config/company';

type ServiceConfig = (typeof COMPANY.services)[number];

const SERVICE_ICONS = [Code2, GraduationCap, BookOpen, ShoppingBag];

export function ServicesPage() {
  const [selected, setSelected] = useState<ServiceConfig | null>(null);

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="Services"
        title="Software development, internships, training courses, and e-commerce."
        subtitle="Explore our core offerings or follow the links below for dedicated portals."
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COMPANY.services.map((svc, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
            return (
              <StaggerItem key={svc.id}>
                <TiltCard className="h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{svc.title}</h2>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {svc.summary}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelected(svc)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-sky-400 hover:underline focus:outline-none"
                    >
                      <span>View details</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {'externalUrl' in svc ? (
                      <a
                        href={svc.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-sky-400"
                      >
                        <span>{svc.linkLabel}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <Link
                        to={svc.internalTo}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-sky-400"
                      >
                        <span>{svc.linkLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerList>
      </section>

      <GlassModal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ''}
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selected.details}
            </p>
            <div className="pt-2">
              {'externalUrl' in selected ? (
                <a
                  href={selected.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <span>{selected.linkLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  to={selected.internalTo}
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <span>{selected.linkLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </GlassModal>
    </PublicLayout>
  );
}
