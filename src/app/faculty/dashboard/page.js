import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Faculty Dashboard | EduSpark",
};

export default async function FacultyDashboardPage() {
  const state = await requirePageUser({ allowedRoles: ["faculty"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context } = state;
  const faculty = context.facultyProfile;

  return (
    <WorkspaceShell
      title={`Faculty workspace: ${context.profile.full_name}`}
      roleLabel="Faculty Workspace"
      userEmail={context.profile.email}
    >
      <div className="rounded-xl border border-border-subtle bg-background p-5">
        <h2 className="text-base font-bold text-primary">Approved faculty account</h2>
        <dl className="mt-3 space-y-2 text-sm text-slate-600">
          <div>
            <dt className="font-medium text-primary">Approval status</dt>
            <dd>{faculty?.approvalStatus || "approved"}</dd>
          </div>
          <div>
            <dt className="font-medium text-primary">Primary department ID</dt>
            <dd className="font-mono text-xs break-all">
              {faculty?.primaryDepartmentId || "Not set"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-primary">Designation</dt>
            <dd>{faculty?.designation || "Not set"}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-6 text-sm text-slate-600">
        Faculty content tools arrive in later phases. Server policies restrict faculty actions
        to assigned subject offerings only, and faculty content still requires administrator
        approval before publication.
      </p>
    </WorkspaceShell>
  );
}
