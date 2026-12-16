import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "About | EduSpark",
  description: "Learn about EduSpark's purpose, scope and phased development.",
};

export default function AboutPage() {
  return (
    <PublicPageShell
      eyebrow="About EduSpark"
      title="One academic workspace for every department and every B.Tech year"
      description="EduSpark brings structured examination preparation, early academic support and practical study planning into one role-based platform. It is being built in controlled phases so each foundation is secure and testable before the next module is added."
    >
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold text-primary">Why EduSpark exists</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              B.Tech students often collect question papers, notes and revision material
              from many disconnected sources. It can be difficult to know which subject,
              unit or topic needs attention before an examination. EduSpark is designed
              around one shared academic structure so resources, practice and planning
              can refer to the same department, regulation, year, semester and subject.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-primary">The three planned modules</h2>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
              <li className="rounded-xl border border-border-subtle bg-surface p-4">
                <strong className="text-primary">Smart Examination Preparation Library</strong>{" "}
                — organized papers, important questions, explanations and topic practice
                with clear source labels. This module is planned for a later phase.
              </li>
              <li className="rounded-xl border border-border-subtle bg-surface p-4">
                <strong className="text-primary">AI Academic Early-Support Engine</strong>{" "}
                — deterministic topic-level analysis of practice results, repeated
                mistakes and progress. This module is planned for a later phase.
              </li>
              <li className="rounded-xl border border-border-subtle bg-surface p-4">
                <strong className="text-primary">AI Personal Learning &amp; Study Planner</strong>{" "}
                — editable study schedules based on exam dates, available hours and
                revision priorities. This module is planned for a later phase.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-primary">Current stage</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Account registration, Firebase sign-in, role-based access and administrator
              academic catalog management are implemented. Student, faculty and
              administrator dashboard foundations are being established. The three study
              modules and payments are not active yet.
            </p>
          </section>
        </div>

        <aside className="rounded-xl border border-border-subtle bg-surface p-6">
          <h2 className="text-base font-bold text-primary">Institution scope</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            CMR Engineering College, Hyderabad is the initial intended institutional
            scope. This is a development scope only: EduSpark does not claim official
            adoption, endorsement or verified institutional data.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            No department names, regulations, subjects or syllabi are invented or
            preloaded. Authorized academic data must be entered by administrators through
            the controlled catalog interface.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Create account
            </Link>
            <Link
              href="/features"
              className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              View features
            </Link>
          </div>
        </aside>
      </div>
    </PublicPageShell>
  );
}
