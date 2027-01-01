import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import AdminResourcesPanel from "@/components/admin/AdminResourcesPanel";

export const instant = false;
export const metadata = { title: "Resource Management | EduSpark Admin" };

export default async function AdminResourcesPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  return (
    <WorkspaceShell
      title="Academic resource management"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/resources"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
      wide
    >
      <AdminResourcesPanel />
    </WorkspaceShell>
  );
}
