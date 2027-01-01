import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AccountSettingsSections from "@/components/workspace/AccountSettingsSections";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import { buildStudentAcademicContext } from "@/lib/dashboard/dashboardView";

export const instant = false;
export const metadata = { title: "Settings | EduSpark" };

export default async function StudentSettingsPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let structure = null;
  let structureError = false;
  try {
    structure = await getAcademicStructureService();
  } catch {
    structureError = true;
  }
  const academic = buildStudentAcademicContext(context, structure, structureError);

  return (
    <WorkspaceShell
      title="Settings"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/settings"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <AccountSettingsSections
        role="student"
        profile={context.profile}
        emailVerified={context.emailVerified === true}
        academicItems={academic.items}
        academicNotice={academic.notice}
      />
    </WorkspaceShell>
  );
}
