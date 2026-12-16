import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = {
  title: "Login | EduSpark",
  description: "Sign in to your EduSpark student, faculty or administrator account.",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Sign in to EduSpark"
      subtitle="Use your verified email address and password. Your session is stored in a secure HttpOnly cookie."
    >
      <LoginForm />
    </AuthShell>
  );
}
