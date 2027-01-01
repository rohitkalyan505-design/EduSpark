import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import HelpSupportCenter from "@/components/workspace/HelpSupportCenter";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;
export const metadata = { title: "Help and Support | EduSpark" };

export default async function StudentHelpPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell
      title="Help and Support"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/help"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <HelpSupportCenter role="student" />
    </WorkspaceShell>
  );
}
