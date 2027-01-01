import Link from "next/link";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import ProductShowcase from "@/components/public/ProductShowcase";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  CpuIcon,
  DatabaseIcon,
  LayoutGridIcon,
  SignalChipIcon,
  SparkNetworkIcon,
  TargetIcon,
  UserPlusIcon,
} from "@/components/icons/EduSparkIcons";

const JOURNEY_PREVIEW = [
  { step: "1", label: "Create Account", icon: UserPlusIcon },
  { step: "2", label: "Complete Profile", icon: ClipboardCheckIcon },
  { step: "3", label: "Access Workspace", icon: LayoutGridIcon },
  { step: "4", label: "Prepare Resources", icon: BookOpenIcon },
  { step: "5", label: "Track Progress", icon: ChartBarIcon },
  { step: "6", label: "Identify Learning Gaps", icon: TargetIcon },
];

const DEPARTMENTS = [
  {
    code: "CSE",
    name: "Computer Science & Engineering",
    icon: CpuIcon,
  },
  {
    code: "ECE",
    name: "Electronics & Communication Engineering",
    icon: SignalChipIcon,
  },
  {
    code: "CSM",
    name: "CSE (Artificial Intelligence & Machine Learning)",
    icon: SparkNetworkIcon,
  },
  {
    code: "CSD",
    name: "CSE (Data Science)",
    icon: DatabaseIcon,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero with live interactive workspace preview */}
        <section className="relative border-b border-border-subtle bg-gradient-to-b from-lavender/55 via-surface/50 to-white">
          <div className="bg-academic-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2 rounded-full border border-indigo-brand/20 bg-white px-3 py-1 text-xs font-semibold text-indigo-brand shadow-2xs">
                  CMR Engineering College · B.Tech Academic Platform
                </p>

                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-primary sm:text-5xl sm:leading-[1.12]">
                  One Platform. Every Department. Every{" "}
                  <span className="text-indigo-brand">B.Tech Year.</span>
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
                  One academic workspace for exam preparation, personalised study planning and
                  learning progress.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand focus-visible:ring-offset-2"
                  >
                    <UserPlusIcon className="h-4 w-4" />
                    <span>Get Started</span>
                  </Link>
                  <Link
                    href="/features"
                    className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-white px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand focus-visible:ring-offset-2"
                  >
                    <BookOpenIcon className="h-4 w-4 text-indigo-brand" />
                    <span>Explore Features</span>
                  </Link>
                </div>

                {/* Section anchor shortcuts */}
                <nav aria-label="Homepage sections" className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle/80 pt-5 text-xs font-medium text-text-muted">
                  <a href="#modules" className="transition-colors hover:text-indigo-brand">
                    Core Modules
                  </a>
                  <a href="#how-it-works" className="transition-colors hover:text-indigo-brand">
                    Student Journey
                  </a>
                  <a href="#departments" className="transition-colors hover:text-indigo-brand">
                    Departments
                  </a>
                </nav>
              </div>

              <div className="lg:col-span-6">
                <ProductShowcase />
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules — primary Smart Exam Preparation featured cleanly */}
        <section id="modules" className="scroll-mt-24 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-brand uppercase">
                  Core Workspace Modules
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                  Built around exam preparation and steady progress
                </h2>
              </div>
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-brand hover:text-primary"
              >
                <span>See visual previews</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              {/* Primary Module */}
              <article className="flex flex-col justify-between rounded-2xl border border-indigo-brand/25 bg-gradient-to-br from-lavender/65 via-white to-white p-6 shadow-xs lg:col-span-6 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                      <BookOpenIcon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-indigo-brand">
                      Primary Module
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-primary">
                    Smart Exam Preparation
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
                    Browse department, year and semester subjects, unit topics and college-approved
                    study materials in one structured library.
                  </p>
                  <ul className="mt-5 grid gap-2 text-sm text-primary sm:grid-cols-2">
                    <li className="rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs font-medium">
                      Subject & Unit Hierarchy
                    </li>
                    <li className="rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs font-medium">
                      Faculty-Submitted & Reviewed Content
                    </li>
                  </ul>
                </div>

                <div className="mt-6">
                  <Link
                    href="/features#exam-library"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-brand hover:text-primary"
                  >
                    <span>Explore Exam Library</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </article>

              {/* Supporting Modules */}
              <div className="grid gap-6 lg:col-span-6">
                <article className="rounded-2xl border border-border-subtle bg-white p-6 transition-colors hover:border-indigo-brand/30">
                  <div className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                      <ChartBarIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-primary">
                        Early Learning Support
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                        Understand topic-level strengths and gaps early so students focus revision on
                        areas needing attention.
                      </p>
                    </div>
                  </div>
                </article>

                <article className="rounded-2xl border border-border-subtle bg-white p-6 transition-colors hover:border-indigo-brand/30">
                  <div className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                      <CalendarIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-primary">
                        Personal Study Planner
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                        Organise daily and weekly study goals, set target dates and track completed
                        preparation tasks.
                      </p>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Visual Strip */}
        <section id="how-it-works" className="scroll-mt-24 border-y border-border-subtle bg-surface/70 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-brand uppercase">
                  How It Works
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                  From registration to focused exam preparation
                </h2>
              </div>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-brand hover:text-primary"
              >
                <span>View 6-step guide</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {JOURNEY_PREVIEW.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative flex items-center gap-3 rounded-xl border border-border-subtle bg-white p-4 lg:flex-col lg:items-start"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lavender text-indigo-brand">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-text-subtle">
                        0{item.step}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-primary">{item.label}</p>
                    {idx < JOURNEY_PREVIEW.length - 1 ? (
                      <ArrowRightIcon className="hidden h-4 w-4 text-accent lg:absolute lg:top-5 lg:-right-2.5 lg:block lg:rounded-full lg:bg-white" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Configured Departments */}
        <section id="departments" className="scroll-mt-24 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-brand uppercase">
                  Academic Structure
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                  CMR Engineering College · B.Tech Departments
                </h2>
              </div>
              <Link
                href="/departments"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-brand hover:text-primary"
              >
                <span>View department scope</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DEPARTMENTS.map((dept) => {
                const Icon = dept.icon;
                return (
                  <div
                    key={dept.code}
                    className="rounded-2xl border border-border-subtle bg-white p-5 transition-colors hover:border-indigo-brand/30"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {dept.code}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-primary">{dept.name}</h3>
                    <p className="mt-1 text-xs text-text-muted">Years 1–4 · Semesters 1–8</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
