import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicCatalogService } from "@/server/services/academicService";

export const instant = false;
export const metadata = { title: "My Subjects | EduSpark" };

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

export default async function StudentSubjectsPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let catalog = null;
  let error = false;
  try {
    catalog = await getAcademicCatalogService();
  } catch {
    error = true;
  }

  const allOfferings = catalog?.offerings || [];
  const sp = context.studentProfile;
  const matchingOfferings = sp
    ? allOfferings.filter((offering) => {
        if (sp.department_id && offering.department_id && offering.department_id !== sp.department_id) {
          return false;
        }
        if (
          sp.academic_program_id &&
          offering.academic_program_id &&
          offering.academic_program_id !== sp.academic_program_id
        ) {
          return false;
        }
        if (sp.semester_id && offering.semester_id && offering.semester_id !== sp.semester_id) {
          return false;
        }
        if (sp.regulation_id && offering.regulation_id && offering.regulation_id !== sp.regulation_id) {
          return false;
        }
        return true;
      })
    : allOfferings;
  const offerings = matchingOfferings.length > 0 ? matchingOfferings : allOfferings;

  return (
    <WorkspaceShell
      title="My Subjects"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/subjects"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Subject catalog could not be loaded right now.
        </p>
      ) : offerings.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No subject offerings have been configured yet for your department and semester.
          Subjects will appear here after an administrator adds official college curriculum
          mappings.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {offerings.map((offering) => {
            const subject = first(offering.subjects);
            const department = first(offering.departments);
            const program = first(offering.academic_programs);
            const regulation = first(offering.regulations);
            const year = first(offering.academic_years);
            const semester = first(offering.semesters);
            return (
              <li
                key={offering.id}
                className="rounded-xl border border-border-subtle bg-background p-5"
              >
                <h2 className="text-base font-bold text-primary">
                  {subject?.subject_code ? `${subject.subject_code} · ` : ""}
                  {subject?.name || "Subject"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {[
                    department?.name || department?.code,
                    program?.name || program?.code,
                    regulation?.code,
                    year?.year_number ? `Year ${year.year_number}` : null,
                    semester?.semester_number ? `Semester ${semester.semester_number}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </WorkspaceShell>
  );
}
