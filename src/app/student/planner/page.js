import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import PlannerPanel from "@/components/student/PlannerPanel";

export const instant = false;
export const metadata = { title: "AI Personal Study Planner | EduSpark" };

export default async function StudentPlannerPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell title="AI Personal Study Planner" roleLabel="Student Workspace" role="student" activePath="/student/planner" userEmail={context.profile.email} userName={context.profile.full_name}>
      <PlannerPanel />
    </WorkspaceShell>
  );
}

