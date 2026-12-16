import Link from "next/link";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Admin Dashboard | EduSpark",
};

export default async function AdminDashboardPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context } = state;

  return (
    <WorkspaceShell
      title="Administrator dashboard"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/dashboard"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/academics"
          className="rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40"
        >
          <h2 className="text-base font-bold text-primary">Academic management</h2>
          <p className="mt-2 text-sm text-slate-600">
            Manage institutions, departments, programmes, regulations, years, semesters,
            subjects, offerings, syllabus units and topics.
          </p>
        </Link>
        <Link
          href="/admin/faculty-requests"
          className="rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40"
        >
          <h2 className="text-base font-bold text-primary">Faculty requests</h2>
          <p className="mt-2 text-sm text-slate-600">
            Review pending faculty access requests and approve or reject them.
          </p>
        </Link>
        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Administrator account</h2>
          <p className="mt-2 text-sm text-slate-600">
            Public administrator registration is disabled. Administrator access is controlled
            only and recorded in the audit log.
          </p>
        </section>
        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Planned platform modules</h2>
          <p className="mt-2 text-sm text-slate-600">
            Student learning modules and their review tools are coming in later phases.
            Nothing is shown as live until it is implemented.
          </p>
          <span className="mt-3 inline-block rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-600">
            Coming soon
          </span>
        </section>
      </div>
    </WorkspaceShell>
  );
}
