import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "How It Works | EduSpark",
  description: "See the six-step EduSpark student journey and current implementation status.",
};

const STEPS = [
  {
    title: "Create and verify your account",
    status: "Available",
    text: "Register with email and password, then verify your email address. Sessions are stored in secure HttpOnly cookies after server verification.",
  },
  {
    title: "Set your academic context",
    status: "Available when catalog is configured",
    text: "Choose your institution, department, programme, regulation, academic year and semester. Options come from the active catalog managed by administrators.",
  },
  {
    title: "Find resources for your subjects",
    status: "Planned",
    text: "Browse authorized papers, notes and important questions by subject, unit and topic with clear source labels.",
  },
  {
    title: "Practice and review answers",
    status: "Planned",
    text: "Attempt topic practice or mock assessments and review step-by-step explanations after submission.",
  },
  {
    title: "Identify topics that need attention",
    status: "Planned",
    text: "Review topic-level early-support signals, repeated mistakes and progress trends.",
  },
  {
    title: "Plan, revise and reassess",
    status: "Planned",
    text: "Turn revision priorities into a realistic study schedule, complete tasks and reassess to track improvement.",
  },
];

export default function HowItWorksPage() {
  return (
    <PublicPageShell
      eyebrow="How It Works"
      title="A simple loop from preparation to improvement"
      description="The first two steps use the secure account and academic foundation available now. Steps three to six describe the planned study modules."
    >
      <ol className="space-y-4">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="flex gap-4 rounded-xl border border-border-subtle bg-surface p-5"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
            >
              {index + 1}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-primary">{step.title}</h2>
                <span
                  className={
                    step.status === "Available"
                      ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                      : "rounded-full border border-border-subtle bg-background px-2.5 py-0.5 text-xs font-semibold text-slate-600"
                  }
                >
                  {step.status}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Start with student registration
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Login
        </Link>
      </div>
    </PublicPageShell>
  );
}
