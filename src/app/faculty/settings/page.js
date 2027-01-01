import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AccountSettingsSections from "@/components/workspace/AccountSettingsSections";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import { buildFacultyContext } from "@/lib/dashboard/dashboardView";

export const instant = false;
export const metadata = { title: "Settings | EduSpark" };

export default async function FacultySettingsPage() {
  const state = await requirePageUser({ allowedRoles: ["faculty"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let structure = null;
  let structureError = false;
  try {
    structure = await getAcademicStructureService();
  } catch {
    structureError = true;
  }
  const facultyContext = buildFacultyContext(context, structure, structureError);

  return (
    <WorkspaceShell
      title="Settings"
      roleLabel="Faculty Workspace"
      role="faculty"
      activePath="/faculty/settings"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <AccountSettingsSections
        role="faculty"
        profile={context.profile}
        emailVerified={context.emailVerified === true}
        academicItems={facultyContext.items}
        academicNotice={facultyContext.notice}
      />
    </WorkspaceShell>
  );
}
