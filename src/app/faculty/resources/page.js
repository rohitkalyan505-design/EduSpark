import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import FacultyResourcesPanel from "@/components/faculty/FacultyResourcesPanel";

export const instant = false;
export const metadata = { title: "Academic Resource Management | EduSpark" };

export default async function FacultyResourcesPage() {
  const state = await requirePageUser({ allowedRoles: ["faculty"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  const approvedDepartmentId = context.facultyProfile?.primary_department_id || null;
  let departmentLabel = "";
  try {
    const structure = await getAcademicStructureService();
    const dept = (structure?.departments || []).find((d) => d.id === approvedDepartmentId);
    if (dept) departmentLabel = `${dept.code} · ${dept.name}`;
  } catch {
    departmentLabel = "";
  }

  return (
    <WorkspaceShell
      title="Academic Resource Management"
      roleLabel="Faculty Workspace"
      role="faculty"
      activePath="/faculty/resources"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
      wide
    >
      <FacultyResourcesPanel
        approvedDepartmentId={approvedDepartmentId}
        departmentLabel={departmentLabel}
      />
    </WorkspaceShell>
  );
}
