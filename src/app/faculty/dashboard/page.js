import Link from "next/link";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { listFacultyAssignmentsByProfile } from "@/server/repositories/userRepository";
import {
  getAcademicStructureService,
  getSubjectOfferingSummariesByIdsService,
} from "@/server/services/academicService";
import { buildFacultyDashboardView } from "@/lib/dashboard/dashboardView";

export const instant = false;

export const metadata = {
  title: "Faculty Dashboard | EduSpark",
};

export default async function FacultyDashboardPage() {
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

  let assignments = [];
  let assignmentsError = "";
  try {
    assignments = await listFacultyAssignmentsByProfile(context.facultyProfile.id);
  } catch {
    assignmentsError =
      "Assigned subjects could not be loaded right now. Please try again later.";
  }

  let offerings = [];
  let offeringError = false;
  if (!assignmentsError && assignments.length > 0) {
    const offeringIds = assignments
      .map((item) => item.subject_offering_id)
      .filter(Boolean);
    if (offeringIds.length > 0) {
      try {
        offerings = await getSubjectOfferingSummariesByIdsService(offeringIds);
      } catch {
        offeringError = true;
      }
    }
  }

  const view = buildFacultyDashboardView({
    context,
    structure,
    structureError,
    assignments,
    offerings,
    assignmentsError,
    offeringError,
  });

  return (
    <WorkspaceShell
      title={`Faculty workspace: ${view.name}`}
      roleLabel="Faculty Workspace"
      role="faculty"
      activePath="/faculty/dashboard"
      userEmail={view.email}
      userName={view.name}
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-lg font-bold text-primary">Faculty profile</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            This workspace is available only to an approved, active faculty account. Your
            profile details come from trusted server-side records.
          </p>

          {view.context.items.length > 0 ? (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {view.context.items.map((item) => (
                <div
                  key={item.key}
                  className="rounded-lg border border-border-subtle bg-surface p-3"
                >
                  <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium break-words text-primary">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
              No faculty profile details are available.
            </p>
          )}

          {view.context.notice ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {view.context.notice}
            </p>
          ) : null}
        </section>

        <section id="assigned-subjects" className="scroll-mt-24 rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-primary">Assigned subject offerings</h2>
            <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-600">
              {view.assignedOfferings.length} assigned
            </span>
          </div>

          {view.assignmentNotice ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {view.assignmentNotice}
            </p>
          ) : null}

          {view.assignedOfferings.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {view.assignedOfferings.map((offering) => (
                <li
                  key={offering.assignmentId || `${offering.offeringId}-${offering.subjectLabel}`}
                  className="rounded-lg border border-border-subtle bg-surface p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-primary">
                      {offering.subjectLabel}
                    </h3>
                    <span className="rounded-full border border-border-subtle bg-background px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {offering.assignmentActive ? "Assignment active" : "Assignment inactive"}
                    </span>
                  </div>

                  <dl className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
                    {offering.department ? (
                      <div>
                        <dt className="font-medium text-primary">Department</dt>
                        <dd>{offering.department}</dd>
                      </div>
                    ) : null}
                    {offering.programme ? (
                      <div>
                        <dt className="font-medium text-primary">Programme</dt>
                        <dd>{offering.programme}</dd>
                      </div>
                    ) : null}
                    {offering.regulation ? (
                      <div>
                        <dt className="font-medium text-primary">Regulation</dt>
                        <dd>{offering.regulation}</dd>
                      </div>
                    ) : null}
                    {offering.academicYear ? (
                      <div>
                        <dt className="font-medium text-primary">Academic Year</dt>
                        <dd>{offering.academicYear}</dd>
                      </div>
                    ) : null}
                    {offering.semester ? (
                      <div>
                        <dt className="font-medium text-primary">Semester</dt>
                        <dd>{offering.semester}</dd>
                      </div>
                    ) : null}
                    {offering.studentGroupScope ? (
                      <div>
                        <dt className="font-medium text-primary">Student Group Scope</dt>
                        <dd>{offering.studentGroupScope}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="font-medium text-primary">Student Progress View</dt>
                      <dd>
                        {offering.canViewStudentProgress
                          ? "Enabled for this assignment"
                          : "Not enabled"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-primary">Offering Status</dt>
                      <dd>
                        {offering.subjectCode || offering.subjectName
                          ? offering.offeringActive
                            ? "Active in catalog"
                            : "Inactive in catalog"
                          : "Catalog details unavailable"}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section>
          <h2 className="text-lg font-bold text-primary">Faculty tools</h2>
          <p className="mt-1 text-sm text-slate-600">
            Use these tools to manage academic content within your approved permissions.
            Faculty cannot access administrator-only academic catalog management.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link href="/faculty/resources" className="rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40">
              <h3 className="text-base font-bold text-primary">Academic Resource Management</h3>
              <p className="mt-2 text-sm text-slate-600">Prepare and track academic resource submissions.</p>
            </Link>
            <Link href="/faculty/profile" className="rounded-xl border border-border-subtle bg-background p-5 transition-colors hover:border-accent/40">
              <h3 className="text-base font-bold text-primary">Profile</h3>
              <p className="mt-2 text-sm text-slate-600">View your faculty profile and approval status.</p>
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-border-subtle bg-background p-5 sm:p-6">
          <h2 className="text-lg font-bold text-primary">Help and next steps</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Submit notes, question papers, and learning resources for your assigned subjects
            from Academic Resource Management. If a subject assignment is missing, contact an
            administrator.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/faculty/resources"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Manage resources
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Contact and help
            </Link>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}

