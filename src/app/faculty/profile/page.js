import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicStructureService } from "@/server/services/academicService";
import { buildFacultyContext } from "@/lib/dashboard/dashboardView";

export const instant = false;
export const metadata = { title: "Faculty Profile | EduSpark" };

export default async function FacultyProfilePage() {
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
      title="Faculty Profile"
      roleLabel="Faculty Workspace"
      role="faculty"
      activePath="/faculty/profile"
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
          </dl>
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-base font-bold text-primary">Academic assignment</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {facultyContext.items.map((item) => (
              <div key={item.key} className="rounded-lg border border-border-subtle bg-surface p-3">
                <dt className="text-xs font-semibold text-slate-500 uppercase">{item.label}</dt>
                <dd className="mt-1 text-sm font-medium text-primary">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </WorkspaceShell>
  );
}
