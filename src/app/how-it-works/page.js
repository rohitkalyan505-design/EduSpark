import PublicPageShell from "@/components/layout/PublicPageShell";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  LayoutGridIcon,
  ShieldCheckIcon,
  TargetIcon,
  UserPlusIcon,
} from "@/components/icons/EduSparkIcons";

const STEPS = [
  {
    number: "01",
    title: "Create Account",
    description: "Register with your academic email and verify your address.",
    icon: UserPlusIcon,
  },
  {
    number: "02",
    title: "Complete Profile",
    description: "Select CMR Engineering College, department, B.Tech year and semester.",
    icon: ClipboardCheckIcon,
  },
  {
    number: "03",
    title: "Access Workspace",
    description: "Open your role-verified Student, Faculty or Admin dashboard.",
    icon: LayoutGridIcon,
  },
  {
    number: "04",
    title: "Prepare Resources",
    description: "Browse structured subjects, units and approved exam materials.",
    icon: BookOpenIcon,
  },
  {
    number: "05",
    title: "Track Progress",
    description: "Monitor topic practice, bookmarks and planned revision tasks.",
    icon: ChartBarIcon,
  },
  {
    number: "06",
    title: "Identify Learning Gaps",
    description: "Focus study time on units marked for early revision.",
    icon: TargetIcon,
  },
];

export default function HowItWorksPage() {
  return (
    <PublicPageShell
      eyebrow="Student Journey"
      title="How EduSpark Works"
      subtitle="Six clear steps from account setup to focused B.Tech examination preparation."
    >
      {/* Visual 6-step connected diagram: horizontal 6-column process on lg, responsive grid on smaller viewports */}
      <section aria-label="Six-step student workflow">
        <div className="relative rounded-2xl border border-border-subtle bg-surface/50 p-5 sm:p-7">
          <div
            aria-hidden="true"
            className="hidden lg:block lg:absolute lg:top-[3.6rem] lg:right-16 lg:left-16 lg:h-0.5 lg:bg-indigo-brand/20"
          />

          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.number} className="relative flex flex-col">
                  <div className="flex items-center gap-3 lg:flex-col lg:items-center lg:text-center">
                    <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-brand/20 bg-white text-indigo-brand shadow-xs">
                      <Icon className="h-6 w-6" />
                      <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">
                        {step.number}
                      </span>
                    </span>

                    <div className="lg:mt-3">
                      <h2 className="text-sm font-semibold text-primary">{step.title}</h2>
                      <p className="mt-1 text-xs leading-relaxed text-text-muted">
                        {step.description}
                      </p>
                    </div>
                  </div>

                  {index < STEPS.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="hidden lg:flex lg:absolute lg:top-5 lg:-right-3.5 lg:z-20 lg:h-5 lg:w-5 lg:items-center lg:justify-center lg:rounded-full lg:border lg:border-indigo-brand/20 lg:bg-white lg:text-indigo-brand"
                    >
                      <ArrowRightIcon className="h-3 w-3" />
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Role clarity row */}
      <section className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-border-subtle bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-lavender text-indigo-brand">
              <BookOpenIcon className="h-4 w-4" />
            </span>
            <h2 className="text-base font-semibold text-primary">For Students</h2>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
            Once academic onboarding is saved, only approved materials matching your department, year
            and semester appear inside your library.
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-lavender text-indigo-brand">
              <ShieldCheckIcon className="h-4 w-4" />
            </span>
            <h2 className="text-base font-semibold text-primary">For Faculty & Review</h2>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
            Faculty accounts require administrator verification before submitting materials, ensuring
            all published study content remains institution-approved.
          </p>
        </div>
      </section>
    </PublicPageShell>
  );
}
