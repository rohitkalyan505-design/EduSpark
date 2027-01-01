import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import PracticePanel from "@/components/student/PracticePanel";

export const instant = false;
export const metadata = { title: "Practice and Assessment Center | EduSpark" };

export default async function StudentPracticePage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell title="Practice and Assessment Center" roleLabel="Student Workspace" role="student" activePath="/student/practice" userEmail={context.profile.email} userName={context.profile.full_name}>
      <PracticePanel />
    </WorkspaceShell>
  );
}

