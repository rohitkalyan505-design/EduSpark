import Link from "next/link";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import { buildStudentDashboardView } from "@/lib/dashboard/dashboardView";

export const instant = false;

export const metadata = {
  title: "Student Dashboard | EduSpark",
};

export default async function StudentDashboardPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  let structure = null;
  let structureError = false;
  try {
    structure = await getAcademicStructureService();
  } catch {
    structureError = true;
  }

  const view = buildStudentDashboardView({
    context: state.context,
    structure,
    structureError,
  });

  return (
    <WorkspaceShell
      title={`Welcome, ${view.name}`}
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/dashboard"
      userEmail={view.email}
      userName={view.name}
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-lg font-bold text-primary">Your academic overview</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Your placement is read from your trusted student profile and the active
            academic catalog managed by administrators.
          </p>

          {view.academicContext.items.length > 0 ? (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {view.academicContext.items.map((item) => (
                <div
                  key={item.key}
                  className="rounded-lg border border-border-subtle bg-surface p-3"
                >
                  <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium break-words text-primary">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
              No academic profile details are available yet. Complete onboarding once the
              administrator catalog is configured.
            </p>
          )}

          {view.academicContext.notice ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {view.academicContext.notice}
            </p>
          ) : null}
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-lg font-bold text-primary">Access status</h2>
          <p className="mt-2 text-sm font-semibold text-slate-700">{view.access.label}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{view.access.note}</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-primary">Study modules</h2>
          <p className="mt-1 text-sm text-slate-600">
            These modules are planned for later phases. They are not active yet, and no
            marks, CGPA, attendance, upcoming exams or progress values are invented here.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {view.modules.map((module) => (
              <article
                key={module.key}
                className="flex flex-col rounded-xl border border-border-subtle bg-background p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-primary">{module.title}</h3>
                  <span className="shrink-0 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {module.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {module.description}
                </p>
                <p className="mt-4 text-xs font-semibold text-slate-500">
                  Not available yet
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-lg font-bold text-primary">Help and next steps</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Recent learning activity is not shown because assessment and study records do
            not exist yet. If your academic placement looks wrong, ask an administrator to
            review the academic catalog.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Contact and help
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              About EduSpark
            </Link>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
