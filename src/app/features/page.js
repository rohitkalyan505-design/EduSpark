import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Features | EduSpark",
  description: "Explore EduSpark's planned learning modules and available platform foundations.",
};

const PLANNED_MODULES = [
  {
    title: "Smart Examination Preparation Library",
    status: "Planned module",
    description:
      "A structured library for previous-year papers, important questions, step-by-step answers and topic practice. Every item is planned to display whether it is an official paper, faculty-provided material or independent practice.",
  },
  {
    title: "AI Academic Early-Support Engine",
    status: "Planned module",
    description:
      "Deterministic topic-level analysis based on practice attempts. It is planned to highlight repeated mistakes, show progress trends and recommend revision priorities without sending student data to paid external AI services.",
  },
  {
    title: "AI Personal Learning & Study Planner",
    status: "Planned module",
    description:
      "An editable personal timetable planned to combine official exam dates, personal study milestones, revision priorities and realistic daily study limits with breaks.",
  },
];

const AVAILABLE_FOUNDATIONS = [
  "Firebase Authentication with email verification and password recovery",
  "Server-verified sessions with role-based access for students, faculty and administrators",
  "Administrator-managed academic catalog: institutions, departments, programmes, regulations, years, semesters, subjects, offerings, units and topics",
  "Protected student, faculty and administrator dashboard foundations",
];

const NOT_AVAILABLE_YET = [
  "Question paper uploads and examination resource management",
  "Practice assessments and scoring",
  "Early-Support recommendations and progress charts",
  "Study plan generation and study task tracking",
  "Online payments and access entitlement activation",
];

export default function FeaturesPage() {
  return (
    <PublicPageShell
      eyebrow="Features"
      title="Built in phases, with honest status labels"
      description="EduSpark separates what works today from what is planned. No module is presented as complete before it has been implemented and tested."
    >
      <section>
        <h2 className="text-xl font-bold text-primary">Planned core modules</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {PLANNED_MODULES.map((module) => (
            <article
              key={module.title}
              className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5"
            >
              <span className="self-start rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
                {module.status}
              </span>
              <h3 className="mt-3 text-base font-bold text-primary">{module.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{module.description}</p>
              <p className="mt-4 text-xs font-semibold text-slate-500">
                Not available yet
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
          <h2 className="text-base font-bold text-primary">Available now</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            {AVAILABLE_FOUNDATIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="text-base font-bold text-primary">Not available yet</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            {NOT_AVAILABLE_YET.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Create student account
        </Link>
        <Link
          href="/how-it-works"
          className="rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          How it works
        </Link>
      </div>
    </PublicPageShell>
  );
}
