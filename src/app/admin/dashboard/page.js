import Link from "next/link";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicOverviewCounts } from "@/server/repositories/academicAdminRepository";
import { listFacultyRequests } from "@/server/repositories/userRepository";
import { listProfilesForAdmin, listResources, listQuestions, listAssessments } from "@/server/repositories/contentRepository";

export const instant = false;

export const metadata = {
  title: "Admin Dashboard | EduSpark",
};

export default async function AdminDashboardPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context } = state;

  let stats = null;
  try {
    const [overview, pendingRequests, profiles, pendingRes, pendingQ, pendingA] =
      await Promise.all([
        getAcademicOverviewCounts(),
        listFacultyRequests({ status: "pending" }),
        listProfilesForAdmin({}),
        listResources({ status: "pending_review" }),
        listQuestions({ status: "pending_review" }),
        listAssessments({ status: "pending_review" }),
      ]);
    stats = {
      institutions: overview.institutions?.active ?? 0,
      departments: overview.departments?.active ?? 0,
      subjects: overview.subjects?.active ?? 0,
      pendingFaculty: pendingRequests.length,
      pendingContent: pendingRes.length + pendingQ.length + pendingA.length,
      users: profiles.length,
    };
  } catch {
    stats = null;
  }

  const cards = [
    {
      href: "/admin/academics",
      title: "Academic management",
      description:
        "Manage institutions, departments, programmes, regulations, years, semesters, subjects, units, and topics.",
      badge: stats ? `${stats.departments} departments` : null,
    },
    {
      href: "/admin/faculty-requests",
      title: "Faculty requests",
      description: "Review, approve, or reject faculty requests and assign authorized subjects.",
      badge: stats ? `${stats.pendingFaculty} pending` : null,
    },
    {
      href: "/admin/subject-requests",
      title: "Subject requests",
      description: "Review missing subject requests submitted by approved faculty across departments.",
      badge: null,
    },
    {
      href: "/admin/resources",
      title: "Resource management",
      description: "Upload, classify, edit, publish, or archive academic materials across departments.",
      badge: null,
    },
    {
      href: "/admin/content-approvals",
      title: "Content approval queue",
      description: "Review and publish faculty-submitted resources, questions, and assessments.",
      badge: stats ? `${stats.pendingContent} pending` : null,
    },
    {
      href: "/admin/users",
      title: "User management",
      description: "Manage student and faculty accounts and review account statuses.",
      badge: stats ? `${stats.users} accounts` : null,
    },
    {
      href: "/admin/audit-logs",
      title: "Security & audit logs",
      description: "Inspect append-only administrative and security audit records.",
      badge: null,
    },
    {
      href: "/admin/settings",
      title: "Platform settings",
      description: "Configure platform-level governance and operational parameters.",
      badge: null,
    },
  ];

  return (
    <WorkspaceShell
      title="Administrator dashboard"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/dashboard"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <div className="space-y-6">
        {stats ? (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-background p-4">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Active departments</dt>
              <dd className="mt-1 text-2xl font-bold text-primary">{stats.departments}</dd>
            </div>
            <div className="rounded-xl border border-border-subtle bg-background p-4">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Pending faculty requests</dt>
              <dd className="mt-1 text-2xl font-bold text-primary">{stats.pendingFaculty}</dd>
            </div>
            <div className="rounded-xl border border-border-subtle bg-background p-4">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Pending content reviews</dt>
              <dd className="mt-1 text-2xl font-bold text-primary">{stats.pendingContent}</dd>
            </div>
            <div className="rounded-xl border border-border-subtle bg-background p-4">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Registered profiles</dt>
              <dd className="mt-1 text-2xl font-bold text-primary">{stats.users}</dd>
            </div>
          </dl>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="flex flex-col rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-primary">{card.title}</h2>
                {card.badge ? (
                  <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {card.badge}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.description}</p>
            </Link>
          ))}
        </div>

        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Administrator access governance</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Public administrator registration is disabled. All administrative actions are
            authenticated server-side and recorded in the append-only audit log.
          </p>
        </section>
      </div>
    </WorkspaceShell>
  );
}
