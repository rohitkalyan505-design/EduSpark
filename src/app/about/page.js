import PublicPageShell from "@/components/layout/PublicPageShell";
import {
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
} from "@/components/icons/EduSparkIcons";

const PURPOSES = [
  {
    title: "Prepare",
    description: "Access organised examination preparation resources.",
    icon: BookOpenIcon,
  },
  {
    title: "Understand",
    description: "Understand topic-level strengths and areas needing revision.",
    icon: ChartBarIcon,
  },
  {
    title: "Plan",
    description: "Organise daily and weekly study activities.",
    icon: CalendarIcon,
  },
];

export default function AboutPage() {
  return (
    <PublicPageShell
      eyebrow="About"
      title="About EduSpark"
      subtitle="Focused academic preparation software built for B.Tech students and faculty."
    >
      <div className="space-y-8">
        <section className="max-w-3xl">
          <p className="text-base leading-relaxed text-text-muted sm:text-lg">
            EduSpark is an academic learning platform designed to help B.Tech students prepare for
            examinations, understand their learning progress and organise their study plans.
          </p>
        </section>

        <section aria-label="Core purposes" className="grid gap-5 md:grid-cols-3">
          {PURPOSES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border-subtle bg-white p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-primary">{item.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                  {item.description}
                </p>
              </div>
            );
          })}
        </section>

        <p className="text-sm text-text-subtle">
          EduSpark supports academic preparation and study planning alongside existing official
          college administration and examination systems.
        </p>
      </div>
    </PublicPageShell>
  );
}
