import { redirect } from "next/navigation";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Account Status | EduSpark",
};

export default async function AccountStatusPage() {
  const state = await requirePageUser({ allowInactive: true });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context, nextPath } = state;
  if (context.profile?.account_status === "active") {
    redirect(nextPath);
  }

  const status = context.profile?.account_status || "pending";
  const message =
    status === "suspended"
      ? "This account is suspended. All protected pages and API routes are blocked. Contact EduSpark support to resolve the issue."
      : status === "deleted_requested"
        ? "This account is scheduled for deletion and cannot access protected features."
        : status === "deleted"
          ? "This account is disabled and cannot access protected features."
          : "This account is not active yet. Contact EduSpark support for help.";

  return (
    <WorkspaceShell
      title="Account status"
      roleLabel="Account Access"
      homeHref="/account-status"
      showBackToHome
      userEmail={context.profile?.email || context.email || undefined}
      userName={context.profile?.full_name || undefined}
    >
      <div className="max-w-xl rounded-xl border border-red-200 bg-red-50 p-6">
        <span className="inline-flex rounded-md bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800 uppercase">
          {status}
        </span>
        <p className="mt-4 text-sm leading-relaxed text-red-800">{message}</p>
      </div>
    </WorkspaceShell>
  );
}

