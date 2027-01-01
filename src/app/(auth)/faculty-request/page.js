import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import FacultyRequestForm from "@/components/auth/FacultyRequestForm";
import { getServerPageAuth } from "@/server/auth/context";
import { getRedirectPathForContext } from "@/server/policies/authPolicies";

export const instant = false;

export const metadata = {
  title: "Faculty Access Request | EduSpark",
  description: "Submit a faculty access request for administrator review.",
};

export default async function FacultyRequestPage() {
  const state = await getServerPageAuth();
  if (state.status === "authenticated" && state.context) {
    const nextPath = getRedirectPathForContext(state.context);
    if (nextPath !== "/onboarding") {
      redirect(nextPath);
    }
  }

  return (
    <AuthShell
      title="Request faculty access"
      subtitle="Create an account and submit your request. Faculty features stay blocked until an administrator approves the request and assigns subjects."
    >
      <FacultyRequestForm />
    </AuthShell>
  );
}
