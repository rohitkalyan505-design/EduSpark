import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import AdminSubjectRequestsPanel from "@/components/admin/AdminSubjectRequestsPanel";

export const instant = false;
export const metadata = { title: "Missing Subject Requests | EduSpark Admin" };

export default async function AdminSubjectRequestsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  return (
    <WorkspaceShell
      title="Missing subject requests"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/subject-requests"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <AdminSubjectRequestsPanel />
    </WorkspaceShell>
  );
}
