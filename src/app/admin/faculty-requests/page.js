import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AdminFacultyRequestsPanel from "@/components/admin/AdminFacultyRequestsPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Faculty Requests | EduSpark Admin",
};

export default async function AdminFacultyRequestsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context } = state;

  return (
    <WorkspaceShell
      title="Faculty access requests"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/faculty-requests"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <AdminFacultyRequestsPanel />
    </WorkspaceShell>
  );
}

