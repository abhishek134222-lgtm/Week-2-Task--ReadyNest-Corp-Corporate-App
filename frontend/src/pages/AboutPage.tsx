import { PublicLayout, ParallaxPageHeader } from '../components/PublicLayout';
import { StaggerItem, StaggerList } from '../components/motion/MotionPrimitives';
import { Compass, Lock, Workflow } from 'lucide-react';

const PRINCIPLES = [
  {
    icon: Compass,
    title: 'Clarity Over Complexity',
    body: 'We design systems with predictable behavior, clean interfaces, and straightforward workflows for every role.',
  },
  {
    icon: Lock,
    title: 'Accountability & Security',
    body: 'Every action in our platform is authenticated, role-verified on the server, and structured to protect organizational data.',
  },
  {
    icon: Workflow,
    title: 'Sustainable Engineering',
    body: 'We prioritize maintainable codebases, automated testing, and responsive performance across desktop and mobile devices.',
  },
];

export function AboutPage() {
  return (
    <PublicLayout>
      <ParallaxPageHeader
        eyebrow="About ReadyNestCorp"
        title="Engineering dependable systems for everyday corporate operations."
        subtitle="ReadyNestCorp is focused on building practical enterprise software, structured team workflows, and transparent digital experiences."
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 sm:p-8 space-y-4">
          <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Our Mission</h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            Organizations run best when engineering delivery and internal operations share a single, reliable foundation. ReadyNestCorp brings together project execution, team coordination, attendance, and hiring into one cohesive platform.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-5">
            Operating Principles
          </h2>
          <StaggerList className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRINCIPLES.map((p) => {
              const Icon = p.icon;
              return (
                <StaggerItem key={p.title}>
                  <div className="h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {p.body}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </div>
      </section>
    </PublicLayout>
  );
}
