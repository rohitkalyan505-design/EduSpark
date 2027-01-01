import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import HelpSupportCenter from "@/components/workspace/HelpSupportCenter";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;
export const metadata = { title: "Help and Support | EduSpark" };

export default async function AdminHelpPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell
      title="Help and Support"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/help"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <HelpSupportCenter role="admin" />
    </WorkspaceShell>
  );
}
