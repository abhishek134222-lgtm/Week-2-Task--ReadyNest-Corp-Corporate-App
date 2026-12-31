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

      <section className="max-w-[88rem] mx-auto px-4 sm:px-8 py-[clamp(3rem,6vw,5rem)]">
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COMPANY.services.map((svc, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
            return (
              <StaggerItem key={svc.id}>
                <TiltCard className="h-full rounded-[2rem] border border-[#e6e5e2] dark:border-white/10 bg-[#f1f0ee] dark:bg-white/[0.04] p-7 sm:p-9 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-11 h-11 rounded-2xl bg-[#4f46e5]/12 text-[#4f46e5] dark:text-indigo-400 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold tracking-[0.14em] text-[#8d8d8d]">
                        0{idx + 1}
                      </span>
                    </div>
                    <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0a0a0a] dark:text-white">
                      {svc.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#8d8d8d] dark:text-slate-300 leading-relaxed">
                      {svc.summary}
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-[#e6e5e2] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelected(svc)}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-white dark:bg-white/10 border border-[#e6e5e2] dark:border-white/15 text-[#0a0a0a] dark:text-white hover:border-[#4f46e5] focus:outline-none"
                    >
                      <span>View details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    {'externalUrl' in svc ? (
                      <a
                        href={svc.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] hover:opacity-90"
                      >
                        <span>{svc.linkLabel}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <Link
                        to={svc.internalTo}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-[#4f46e5] text-white hover:bg-indigo-600"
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
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white"
                >
                  <span>{selected.linkLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  to={selected.internalTo}
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-600 text-white"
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
