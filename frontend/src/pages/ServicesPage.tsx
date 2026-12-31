import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Cloud, Database, Shield, ArrowRight } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  GlassModal,
  StaggerItem,
  StaggerList,
  TiltCard,
} from '../components/motion/MotionPrimitives';

interface ServiceItem {
  id: string;
  title: string;
  summary: string;
  details: string;
  deliverables: string[];
  icon: typeof Code2;
}

const SERVICES: ServiceItem[] = [
  {
    id: 'platform-eng',
    title: 'Custom Web & API Platforms',
    summary: 'Full-stack TypeScript and Java Spring Boot applications engineered for reliability.',
    details:
      'We architect modular backend services paired with responsive, accessible React interfaces that perform smoothly across desktop and mobile.',
    deliverables: ['RESTful API design', 'Role-based access control', 'Automated integration tests'],
    icon: Code2,
  },
  {
    id: 'data-systems',
    title: 'PostgreSQL Data Modeling',
    summary: 'Structured relational schemas and transactional integrity for business-critical workflows.',
    details:
      'From workforce attendance logs to multi-team project tracking, we design normalized schemas that keep data consistent and auditable.',
    deliverables: ['Schema design & indexing', 'Transactional validation', 'Audit-ready records'],
    icon: Database,
  },
  {
    id: 'cloud-deploy',
    title: 'Cloud Deployment & Containers',
    summary: 'Containerized Spring Boot services and edge-ready frontend builds.',
    details:
      'Clean Docker builds, environment-driven configuration, and zero-downtime health checks so applications stay resilient.',
    deliverables: ['Multi-stage Dockerfiles', 'Environment configuration', 'Health monitoring'],
    icon: Cloud,
  },
  {
    id: 'app-security',
    title: 'Application Security Hardening',
    summary: 'Stateless JWT authentication, BCrypt hashing, and server-side policy enforcement.',
    details:
      'We enforce authorization on every endpoint, rate-limit sensitive public forms, and verify external identity tokens on the server.',
    deliverables: ['Token session invalidation', 'Rate-limited endpoints', 'Server-side authorization'],
    icon: Shield,
  },
];

export function ServicesPage() {
  const [selected, setSelected] = useState<ServiceItem | null>(null);

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="Services"
        title="Focused engineering services built for production reliability."
        subtitle="Select any service below to inspect deliverables and architecture standards."
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SERVICES.map((svc) => {
            const Icon = svc.icon;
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

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setSelected(svc)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-sky-400 hover:underline focus:outline-none"
                    >
                      <span>View details</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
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
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Key Deliverables
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc list-inside">
                {selected.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2">
              <Link
                to="/contact"
                onClick={() => setSelected(null)}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <span>Start an Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </GlassModal>
    </PublicLayout>
  );
}
