import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import { buildStudentAcademicContext } from "@/lib/dashboard/dashboardView";

export const instant = false;
export const metadata = { title: "My Profile | EduSpark" };

export default async function StudentProfilePage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  const sp = context.studentProfile;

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
      title="My Profile"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/profile"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-base font-bold text-primary">Account details</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border-subtle bg-surface p-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Full name</dt>
              <dd className="mt-1 text-sm font-medium text-primary">{context.profile.full_name}</dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface p-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Email</dt>
              <dd className="mt-1 text-sm font-medium text-primary">{context.profile.email}</dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface p-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Account status</dt>
              <dd className="mt-1 text-sm font-medium text-primary capitalize">
                {context.profile.account_status}
              </dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface p-3">
              <dt className="text-xs font-semibold text-slate-500 uppercase">Roll number</dt>
              <dd className="mt-1 text-sm font-medium text-primary">
                {sp?.roll_number || "Not provided"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-base font-bold text-primary">Academic placement</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {academic.items.map((item) => (
              <div key={item.key} className="rounded-lg border border-border-subtle bg-surface p-3">
                <dt className="text-xs font-semibold text-slate-500 uppercase">{item.label}</dt>
                <dd className="mt-1 text-sm font-medium text-primary">{item.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-slate-600">
            Profile details are resolved from verified server-side records. Contact an
            administrator to update your academic placement.
          </p>
        </section>
      </div>
    </WorkspaceShell>
  );
}
