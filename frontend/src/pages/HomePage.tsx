import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react';
import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import {
  AccordionItem,
  MagneticButton,
  StaggerItem,
  StaggerList,
  TiltCard,
} from '../components/motion/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: Layers,
    title: 'Enterprise Software Engineering',
    description:
      'Resilient backend APIs, modular web applications, and clean data architectures tailored for long-term maintainability.',
  },
  {
    icon: Users,
    title: 'Workforce & Operations Systems',
    description:
      'Structured team coordination, daily attendance tracking, and role-governed leave workflows built for clarity.',
  },
  {
    icon: ShieldCheck,
    title: 'Security-First Delivery',
    description:
      'Server-enforced permissions, strong cryptographic session controls, and auditable administrative workflows.',
  },
];

const FAQS = [
  {
    q: 'How does ReadyNestCorp structure project delivery?',
    a: 'Every engagement is organized around dedicated engineering teams, clear milestone tracking, and transparent status reporting.',
  },
  {
    q: 'How do candidates apply for open roles?',
    a: 'Open positions are listed on our Careers page. Applicants verify their email with Google Sign-In and submit an HTTPS resume link.',
  },
  {
    q: 'How do employees access the internal portal?',
    a: 'Employees can sign in using the Login button or request an employee account, which is activated once approved by an Admin or Manager.',
  },
];

export function HomePage() {
  const { user, dashboardPath } = useAuth();

  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="ReadyNestCorp"
        title="Reliable technology and structured operations for modern organizations."
        subtitle="We design, build, and operate dependable software platforms while keeping teams aligned through transparent workforce tools."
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
            Core Capabilities
          </h2>
          <StaggerList className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <StaggerItem key={cap.title}>
                  <TiltCard className="h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 shadow-sm">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {cap.description}
                    </p>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </div>

        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Unified Corporate Workspace
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              ReadyNestCorp combines our public corporate presence with a role-governed internal workspace for administrators, managers, and employees.
            </p>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Server-verified attendance &amp; leave workflows</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Team-scoped project visibility and management</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Direct enquiry and verified hiring pipelines</span>
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Frequently Asked Questions
            </h3>
            {FAQS.map((item) => (
              <AccordionItem key={item.q} title={item.q}>
                {item.a}
              </AccordionItem>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
