import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Student Registration | EduSpark",
  description: "Create a student account and verify your email address.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create a student account"
      subtitle="Register with email and password. You will verify your email and then complete your academic profile."
    >
      <RegisterForm />
    </AuthShell>
  );
}
