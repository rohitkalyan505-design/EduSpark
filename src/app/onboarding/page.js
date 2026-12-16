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
  if (context.profile) {
    redirect(nextPath);
  }

  return (
    <WorkspaceShell
      title="Complete your student profile"
      roleLabel="Student Onboarding"
      userEmail={context.email || undefined}
    >
      <div className="max-w-xl rounded-xl border border-border-subtle bg-background p-6 shadow-xs">
        <p className="text-sm leading-relaxed text-slate-600">
          Your email is verified. Add your academic placement, including the mandatory
          regulation, so EduSpark can map your subjects and study features.
        </p>
        <div className="mt-5">
          <OnboardingForm defaultEmail={context.email || ""} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
