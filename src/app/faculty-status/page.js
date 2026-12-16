import { redirect } from "next/navigation";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Faculty Access Status | EduSpark",
};

export default async function FacultyStatusPage() {
  const state = await requirePageUser();
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context, nextPath } = state;
  if (context.role === "admin") redirect("/admin/dashboard");
  if (context.role === "student") redirect("/student/dashboard");
  if (context.role === "faculty" && context.facultyProfile?.approval_status === "approved") {
    redirect("/faculty/dashboard");
  }
  if (nextPath === "/onboarding") redirect("/onboarding");

  const approval = context.facultyProfile?.approval_status;
  const statusText =
    approval === "rejected"
      ? "Your faculty request was not approved. Contact the administrator for details."
      : approval === "suspended"
        ? "Your faculty access is suspended. Contact the administrator for help."
        : "Your faculty access request is pending administrator review. Faculty features remain blocked until approval and subject assignment.";

  return (
    <WorkspaceShell
      title="Faculty access status"
      roleLabel="Faculty Access"
      userEmail={context.email || undefined}
      userName={context.fullName || context.profile?.full_name || undefined}
    >
      <div className="max-w-xl rounded-xl border border-border-subtle bg-background p-6 shadow-xs">
        <span className="inline-flex rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent uppercase">
          {approval || "pending"}
        </span>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">{statusText}</p>
      </div>
    </WorkspaceShell>
  );
}
