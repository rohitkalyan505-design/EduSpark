import { redirect } from "next/navigation";
import OnboardingForm from "@/components/auth/OnboardingForm";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Complete Student Profile | EduSpark",
};

export default async function OnboardingPage() {
  const state = await requirePageUser({ allowNoProfile: true });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  const { context, nextPath } = state;
  if (context.role === "admin") {
    redirect("/admin/dashboard");
  }
  if (context.facultyRequest) {
    redirect("/faculty-status");
  }
  if (context.profile) {
    redirect(nextPath);
  }

  return (
    <WorkspaceShell
      title="Complete your student profile"
      roleLabel="Student Onboarding"
      homeHref="/onboarding"
      showBackToHome
      userEmail={context.email || undefined}
    >
      <div className="max-w-xl rounded-xl border border-border-subtle bg-background p-6 shadow-xs">
        <p className="text-sm leading-relaxed text-slate-600">
          Your email is verified. Select your institution, department, programme, B.Tech year
          and semester (plus regulation when configured) to complete your student profile.
        </p>
        <div className="mt-5">
          <OnboardingForm defaultEmail={context.email || ""} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
