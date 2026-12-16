import Link from "next/link";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";

const CORE_MODULES = [
  {
    number: "01",
    title: "Smart Examination Preparation Library",
    description:
      "Organized academic navigation by department, regulation, B.Tech year, semester, subject and unit. Bring question papers, important questions, explanations and topic practice into one place.",
  },
  {
    number: "02",
    title: "AI Academic Early-Support Engine",
    description:
      "Planned deterministic analysis of practice results at topic level to surface repeated mistakes, track progress over time and highlight syllabus areas that need revision.",
  },
  {
    number: "03",
    title: "AI Personal Learning & Study Planner",
    description:
      "Planned scheduling that converts exam dates, available study hours and revision priorities into realistic, editable daily and weekly study plans.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Create your account",
    text: "Register with email and password, then verify your email address through Firebase Authentication.",
  },
  {
    step: "2",
    title: "Select academic context",
    text: "Choose your department, programme, regulation, year and semester from the active catalog configured by administrators.",
  },
  {
    step: "3",
    title: "Find structured resources",
    text: "Navigate authorized study materials by subject, unit and topic once the Examination Library is available.",
  },
  {
    step: "4",
    title: "Practice and review",
    text: "Use topic practice and mock assessments with clear source labels once the assessment features are available.",
  },
  {
    step: "5",
    title: "Identify weak topics",
    text: "See topic-level early-support signals and repeated mistakes instead of relying on guesswork.",
  },
  {
    step: "6",
    title: "Plan, revise and reassess",
    text: "Turn priorities into a realistic study plan, complete sessions and reassess to track improvement.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Is EduSpark an official CMR Engineering College system?",
    answer:
      "No. CMR Engineering College is the initial institutional scope, but this build does not claim official adoption, endorsement or verified institutional data. Authorized college data must be entered deliberately by administrators.",
  },
  {
    question: "Which parts are available now?",
    answer:
      "Account registration and sign-in, role-based access, administrator academic catalog management and role dashboard foundations are implemented. The Examination Library, Early-Support Engine and Study Planner are planned modules and are clearly labelled as coming soon.",
  },
  {
    question: "How are official papers different from practice questions?",
    answer:
      "When the Examination Library is released, every item will show its source: official paper, faculty-provided material or independent practice. Practice content will never be presented as an official university paper.",
  },
  {
    question: "How does faculty access work?",
    answer:
      "Faculty request access through the faculty request page. An administrator must review and approve the request, and an approved faculty account remains limited to assigned subjects. Faculty cannot approve or publish their own content.",
  },
  {
    question: "Is the ₹59 pricing active?",
    answer:
      "The planned pricing is a fixed ₹59 one-time access fee with no subscription. Payments are not enabled in this build, so no payment is collected and no entitlement is activated from browser input.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary focus:shadow"
      >
        Skip to main content
      </a>
      <main id="main-content" className="flex-1">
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
                Structured exam preparation, early gap detection, and focused study
                planning in one workspace.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                EduSpark is an academic platform for B.Tech students, faculty and
                administrators. It connects a shared academic structure, role-based
                access and planned learning modules so study materials, topic support
                and revision planning can work together.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Create student account
                </Link>
                <Link
                  href="/features"
                  className="rounded-lg border border-border-subtle bg-surface px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Explore Features
                </Link>
                <Link
                  href="/login"
                  className="text-sm font-semibold text-accent underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Sign in to your workspace
                </Link>
              </div>
            </div>
          </div>
        </section>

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
                These modules are planned for later phases. Each one is designed to share
                the same academic structure and role-based access so practice performance
                can inform revision priorities and study schedules.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {CORE_MODULES.map((mod) => (
                <article
                  key={mod.number}
                  className="flex flex-col rounded-xl border border-border-subtle bg-background p-6 shadow-xs transition-colors hover:border-accent/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
                      Planned module
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {mod.number}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-primary">{mod.title}</h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                  <p className="mt-4 text-xs font-semibold text-slate-500">
                    Coming in a later phase
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-b border-border-subtle bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                The Student Journey
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                How EduSpark Works
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Steps 1 and 2 use the account and academic foundations available now.
                Steps 3 to 6 describe planned study modules and are not active yet.
              </p>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl border border-border-subtle bg-surface p-5"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
                  >
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-primary">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="coverage" className="border-b border-border-subtle bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
              <div>
                <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                  Academic Coverage
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                  Built for all four B.Tech years and every semester
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  EduSpark supports Years 1–4 and Semesters 1–8 without hardcoding one
                  regulation or one department. The actual institution, departments,
                  programmes, regulations, subjects and syllabus are configured by
                  administrators from authorized institutional data.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  No official CMR Engineering College department list, regulation, subject
                  or syllabus is preloaded in this repository.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-background p-5">
                  <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                    Years
                  </p>
                  <p className="mt-2 text-2xl font-bold text-primary">1–4</p>
                  <p className="mt-1 text-sm text-slate-600">
                    First year through final year.
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-background p-5">
                  <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                    Semesters
                  </p>
                  <p className="mt-2 text-2xl font-bold text-primary">1–8</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Two semesters for each academic year.
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-background p-5 sm:col-span-2">
                  <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                    Academic Structure
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Institution → Department → Academic Programme → Regulation →
                    Academic Year → Semester → Subject → Subject Offering → Syllabus
                    Unit → Topic.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="border-b border-border-subtle bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_0.8fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                  Proposed Access Model
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                  One-time access. No subscription.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  The proposed pricing is a single ₹59 payment for the B.Tech course.
                  Payments are not enabled yet, so this page does not collect money and no
                  checkout is active. Final entitlement duration and payment operations
                  will be confirmed before any real payment is introduced.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/register"
                    className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Create student account
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-lg border border-border-subtle bg-background px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Login
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-accent/25 bg-background p-6 text-center">
                <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                  Proposed one-time price
                </p>
                <p className="mt-2 text-5xl font-bold tracking-tight text-primary">₹59</p>
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  No recurring subscription
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Payment collection is not active in this build.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                Common Questions
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-8 grid gap-3 lg:grid-cols-2">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-xl border border-border-subtle bg-background p-5 open:border-accent/40"
                >
                  <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    {item.question}
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
