import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Student Dashboard | EduSpark",
};

export default async function StudentDashboardPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context } = state;
  const student = context.studentProfile;

  return (
    <WorkspaceShell
      title={`Welcome, ${context.profile.full_name}`}
      roleLabel="Student Workspace"
      userEmail={context.profile.email}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Account</h2>
          <dl className="mt-3 space-y-2 text-sm text-slate-600">
            <div>
              <dt className="font-medium text-primary">Role</dt>
              <dd>Student</dd>
            </div>
            <div>
              <dt className="font-medium text-primary">Email verified</dt>
              <dd>{context.emailVerified ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt className="font-medium text-primary">Access entitlement</dt>
              <dd>
                {context.entitlement
                  ? context.entitlement.entitlement_status
                  : "No active ₹59 entitlement yet"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Academic placement</h2>
          {student ? (
            <dl className="mt-3 space-y-2 text-sm text-slate-600">
              <div>
                <dt className="font-medium text-primary">Institution ID</dt>
                <dd className="font-mono text-xs break-all">{student.institutionId}</dd>
              </div>
              <div>
                <dt className="font-medium text-primary">Department ID</dt>
                <dd className="font-mono text-xs break-all">{student.departmentId}</dd>
              </div>
              <div>
                <dt className="font-medium text-primary">Regulation ID</dt>
                <dd className="font-mono text-xs break-all">{student.regulationId}</dd>
              </div>
              <div>
                <dt className="font-medium text-primary">Year / Semester IDs</dt>
                <dd className="font-mono text-xs break-all">
                  {student.academicYearId} / {student.semesterId}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-600">No academic profile found.</p>
          )}
        </section>
      </div>

      <p className="mt-6 text-sm text-slate-600">
        Study modules arrive in later phases. Authentication, role checks and session security
        are active now.
      </p>
    </WorkspaceShell>
  );
}
