import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";
import { getServerPageAuth } from "@/server/auth/context";
import { getRedirectPathForContext } from "@/server/policies/authPolicies";

export const instant = false;

export const metadata = {
  title: "Student Registration | EduSpark",
  description: "Create a student account and verify your email address.",
};

export default async function RegisterPage() {
  const state = await getServerPageAuth();
  if (state.status === "authenticated" && state.context) {
    redirect(getRedirectPathForContext(state.context));
  }

  return (
    <AuthShell
      title="Create a student account"
      subtitle="Register with email and password. You will verify your email and then complete your academic profile."
    >
      <RegisterForm />
    </AuthShell>
  );
}
