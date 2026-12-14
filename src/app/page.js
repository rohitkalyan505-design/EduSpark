import SiteHeader from "@/components/layout/SiteHeader";

const CORE_MODULES = [
  {
    number: "01",
    title: "Smart Examination Preparation Library",
    badge: "Module 1",
    description:
      "Organized academic navigation by department, regulation, B.Tech year, semester, subject, and unit—bringing question papers, important questions, explanations, and topic practice into one place.",
  },
  {
    number: "02",
    title: "AI Academic Early-Support Engine",
    badge: "Module 2",
    description:
      "Analyzes practice results at the topic level to surface repeated mistakes, track progress over time, and highlight syllabus areas that need revision before examinations.",
  },
  {
    number: "03",
    title: "AI Personal Learning & Study Planner",
    badge: "Module 3",
    description:
      "Converts upcoming examination dates, available study hours, and Early-Support revision priorities into realistic, editable daily and weekly study timetables.",
  },
];

const PLATFORM_PILLARS = [
  {
    label: "Academic Scope",
    value: "All 4 B.Tech Years · All Semesters · Dynamic Departments & Regulations",
  },
  {
    label: "Initial Institution",
    value: "CMR Engineering College",
  },
  {
    label: "Access Model",
    value: "₹59 Fixed One-Time Access Fee (No Recurring Subscription)",
  },
];

/**
 * Minimal Phase 2 EduSpark homepage introducing the platform and its three modules.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero / Overview */}
        <section
          id="overview"
          className="border-b border-border-subtle bg-background py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs font-semibold tracking-wide text-accent">
                One Platform. Every Department. Every B.Tech Year.
              </span>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-primary sm:text-5xl">
                Structured exam preparation, early gap detection, and focused
                study planning in one workspace.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                EduSpark helps B.Tech students replace scattered study materials
                with a unified academic platform—connecting verified examination
                resources, topic-level performance insights, and adaptable daily
                study schedules.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#modules"
                  className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#122e59]"
                >
                  View Core Modules
                </a>
                <a
                  href="#approach"
                  className="rounded-lg border border-border-subtle bg-surface px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-accent/40"
                >
                  Platform Overview
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Modules */}
        <section
          id="modules"
          className="border-b border-border-subtle bg-surface py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                Integrated Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                Three Core Modules Working Together
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Each module shares one academic structure and student profile so
                practice performance directly informs revision priorities and
                daily schedules.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {CORE_MODULES.map((mod) => (
                <article
                  key={mod.number}
                  className="flex flex-col rounded-xl border border-border-subtle bg-background p-6 shadow-xs transition-colors hover:border-accent/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
                      {mod.badge}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {mod.number}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-primary">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Approach Summary */}
        <section id="approach" className="bg-background py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-4 rounded-xl border border-border-subtle bg-surface p-6 sm:grid-cols-3 sm:p-8">
              {PLATFORM_PILLARS.map((item) => (
                <div key={item.label} className="space-y-1">
                  <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                    {item.label}
                  </p>
                  <p className="text-sm font-semibold text-primary">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-background py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-medium text-primary">
            EduSpark · Initial Foundation Build (Phase 2)
          </p>
          <p>One Platform. Every Department. Every B.Tech Year.</p>
        </div>
      </footer>
    </div>
  );
}
