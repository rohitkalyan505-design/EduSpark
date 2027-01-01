import Link from "next/link";
import { redirect } from "next/navigation";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getFacultyAccessState } from "@/server/policies/authPolicies";
import { getAcademicStructureService } from "@/server/services/academicService";

export const instant = false;

export const metadata = {
  title: "Faculty Access Status | EduSpark",
};

const STATE_CONFIG = {
  pending: {
    badge: "Pending approval",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    heading: "Awaiting administrator approval",
    text: "Your faculty access request is awaiting administrator approval.",
    detail:
      "Faculty workspace features remain unavailable until an administrator approves your account and verifies your department.",
  },
  approved: {
    badge: "Approved",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    heading: "Faculty workspace active",
    text: "Your faculty access has been approved for your department. You can now access the faculty workspace and contribute academic resources across all B.Tech years and semesters in your department.",
    detail:
      "All faculty resource uploads enter administrator review before being published to students.",
  },
  approved_unlinked: {
    badge: "Approved",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    heading: "Account link required",
    text: "Your faculty access request has been approved, but your signed-in account is not yet linked to your active faculty profile.",
    detail:
      "Contact an administrator to verify your account identity link before accessing the faculty workspace.",
  },
  rejected: {
    badge: "Rejected",
    badgeClass: "border-red-200 bg-red-50 text-red-800",
    heading: "Faculty request not approved",
    text: "Your faculty access request was not approved by the administrator.",
    detail: "Contact your college administrator if you believe this decision needs review.",
  },
  suspended: {
    badge: "Suspended",
    badgeClass: "border-slate-300 bg-slate-100 text-slate-700",
    heading: "Faculty access suspended",
    text: "Your faculty access is currently suspended. Contact an administrator for help.",
    detail: null,
  },
};

export default async function FacultyStatusPage() {
  const state = await requirePageUser({ allowPendingFaculty: true });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context, nextPath } = state;
  if (context.role === "admin") redirect("/admin/dashboard");
  if (context.role === "student") redirect("/student/dashboard");
  if (nextPath === "/onboarding" && !context.facultyRequest && !context.facultyProfile) {
    redirect("/onboarding");
  }

  const accessState = getFacultyAccessState(context);
  const hasActiveFacultyProfile =
    accessState === "approved" && context.facultyProfile?.approval_status === "approved";
  const config = STATE_CONFIG[accessState] || STATE_CONFIG.pending;
  const rejectionReason = context.facultyRequest?.rejection_reason || null;

  let departmentLabel = null;
  const departmentId =
    context.facultyProfile?.primary_department_id ||
    context.facultyRequest?.department_id ||
    null;
  if (departmentId) {
    try {
      const structure = await getAcademicStructureService();
      const dept = (structure?.departments || []).find((d) => d.id === departmentId);
      if (dept) departmentLabel = `${dept.code} · ${dept.name}`;
    } catch {
      departmentLabel = null;
    }
  }

  return (
    <WorkspaceShell
      title="Faculty access status"
      roleLabel="Faculty Access"
      homeHref={hasActiveFacultyProfile ? "/faculty/dashboard" : "/faculty-status"}
      showBackToHome
      userEmail={context.email || undefined}
      userName={context.profile?.full_name || context.facultyRequest?.full_name || undefined}
    >
      <div className="max-w-xl rounded-xl border border-border-subtle bg-background p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold uppercase ${config.badgeClass}`}
          >
            {config.badge}
          </span>
          {departmentLabel ? (
            <span className="inline-flex rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-primary">
              {departmentLabel}
            </span>
          ) : null}
        </div>

        <h2 className="mt-4 text-lg font-bold text-primary">{config.heading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{config.text}</p>
        {config.detail ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{config.detail}</p>
        ) : null}

        {accessState === "rejected" && rejectionReason ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Reason: {rejectionReason}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          {hasActiveFacultyProfile ? (
            <Link
              href="/faculty/dashboard"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Open Faculty Workspace
            </Link>
          ) : null}
          <Link
            href="/faculty-status"
            className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Refresh status
          </Link>
        </div>
      </div>
    </WorkspaceShell>
  );
}
