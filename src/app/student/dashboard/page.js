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

const STUDENT_MODULE_CARDS = [
  {
    key: "library",
    title: "Examination Preparation Library",
    href: "/student/library",
    description: "Browse subjects, syllabus units, topics, and published study resources.",
  },
  {
    key: "subjects",
    title: "My Subjects",
    href: "/student/subjects",
    description: "View subject offerings configured for your department and semester.",
  },
  {
    key: "practice",
    title: "Practice & Assessments",
    href: "/student/practice",
    description: "Attempt published practice questions and review your scores.",
  },
  {
    key: "progress",
    title: "Academic Early-Support",
    href: "/student/progress",
    description: "Review topic-level mastery, weak areas, and revision recommendations.",
  },
  {
    key: "planner",
    title: "Study Planner",
    href: "/student/planner",
    description: "Generate and track personalized study tasks around your schedule.",
  },
  {
    key: "bookmarks",
    title: "Bookmarks",
    href: "/student/bookmarks",
    description: "Access your saved questions and study materials.",
  },
];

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

  const profileComplete = Boolean(state.context.studentProfile);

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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-primary">Academic overview</h2>
              <p className="mt-1 text-sm text-slate-600">
                Your verified academic placement for CMR Engineering College.
              </p>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              {profileComplete ? "Profile complete" : "Onboarding pending"}
            </span>
          </div>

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
              No academic profile details are available yet.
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

        <section>
          <h2 className="text-lg font-bold text-primary">Study modules</h2>
          <p className="mt-1 text-sm text-slate-600">
            Select a module to browse available resources or manage your preparation.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STUDENT_MODULE_CARDS.map((module) => (
              <Link
                key={module.key}
                href={module.href}
                className="flex flex-col rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <h3 className="text-base font-bold text-primary">{module.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {module.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
