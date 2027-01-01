import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import AdminContentApprovalsPanel from "@/components/admin/AdminContentApprovalsPanel";

export const instant = false;
export const metadata = { title: "Content Approval Queue | EduSpark" };

export default async function AdminContentApprovalsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell title="Content Approval Queue" roleLabel="Admin Workspace" role="admin" activePath="/admin/content-approvals" userEmail={context.profile.email} userName={context.profile.full_name}>
      <AdminContentApprovalsPanel />
    </WorkspaceShell>
  );
}

