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
      userEmail={context.profile.email}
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
        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:col-span-2">
          <h2 className="text-base font-bold text-primary">Administrator account</h2>
          <p className="mt-2 text-sm text-slate-600">
            Public administrator registration is disabled. Administrator access is controlled
            only and recorded in the audit log.
          </p>
        </section>
      </div>
    </WorkspaceShell>
  );
}
