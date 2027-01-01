import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import AdminUsersPanel from "@/components/admin/AdminUsersPanel";

export const instant = false;
export const metadata = { title: "User Management | EduSpark" };

export default async function AdminUsersPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell title="Student and Faculty Management" roleLabel="Admin Workspace" role="admin" activePath="/admin/users" userEmail={context.profile.email} userName={context.profile.full_name}>
      <AdminUsersPanel />
    </WorkspaceShell>
  );
}

