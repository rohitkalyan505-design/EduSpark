import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Departments | EduSpark",
  description: "Understand EduSpark's dynamic department, regulation and semester structure.",
};

const HIERARCHY = [
  "Institution",
  "Department",
  "Academic Programme",
  "Regulation",
  "Academic Year",
  "Semester",
  "Subject",
  "Subject Offering",
  "Syllabus Unit",
  "Topic",
];

export default function DepartmentsPage() {
  return (
    <PublicPageShell
      eyebrow="Academic Structure"
      title="Departments, regulations and semesters are configured, not invented"
      description="EduSpark uses a dynamic academic catalog. No CMR Engineering College department names, regulations, subject codes or syllabi are hardcoded in the application."
    >
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-6">
          <section>
            <h2 className="text-xl font-bold text-primary">One shared hierarchy</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Every subject and study resource will be connected through the same
              academic structure. Administrators configure the structure from authorized
              institutional data through the protected academic catalog.
            </p>
            <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              {HIERARCHY.map((item, index) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 font-medium text-primary">
                    {item}
                  </span>
                  {index < HIERARCHY.length - 1 ? (
                    <span aria-hidden="true" className="text-slate-400">
                      →
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="text-xl font-bold text-primary">B.Tech years and semesters</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              The structure supports all four B.Tech years and eight semesters:
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-slate-700">
                <strong className="text-primary">Year 1:</strong> Semesters 1 and 2
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-slate-700">
                <strong className="text-primary">Year 2:</strong> Semesters 3 and 4
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-slate-700">
                <strong className="text-primary">Year 3:</strong> Semesters 5 and 6
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-slate-700">
                <strong className="text-primary">Year 4:</strong> Semesters 7 and 8
              </div>
            </div>
          </section>
        </div>

        <aside className="rounded-xl border border-border-subtle bg-surface p-6">
          <h2 className="text-base font-bold text-primary">Catalog status</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            The academic catalog is empty until an administrator enters authorized
            records. Registration and faculty request forms show an honest empty state
            when no active catalog exists.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            CMR Engineering College is the initial intended institution, but this build
            does not claim official adoption or verified college data.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Login
            </Link>
          </div>
        </aside>
      </div>
    </PublicPageShell>
  );
}
