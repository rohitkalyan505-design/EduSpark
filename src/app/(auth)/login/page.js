import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { getServerPageAuth } from "@/server/auth/context";
import { getRedirectPathForContext } from "@/server/policies/authPolicies";

export const instant = false;

export const metadata = {
  title: "Login | EduSpark",
  description: "Sign in to your EduSpark student, faculty or administrator account.",
};

export default async function LoginPage() {
  const state = await getServerPageAuth();
  if (state.status === "authenticated" && state.context) {
    redirect(getRedirectPathForContext(state.context));
  }

  return (
    <AuthShell
      title="Sign in to EduSpark"
      subtitle="Use your verified email address and password. Your session is stored in a secure HttpOnly cookie."
    >
      <LoginForm />
    </AuthShell>
  );
}
