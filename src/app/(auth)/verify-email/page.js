import AuthShell from "@/components/auth/AuthShell";
import VerifyEmailPanel from "@/components/auth/VerifyEmailPanel";

export const metadata = {
  title: "Verify Email | EduSpark",
  description: "Verify your email address to activate your EduSpark account.",
};

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Verify your email address"
      subtitle="Email verification is required before you can use student, faculty or administrator features."
    >
      <VerifyEmailPanel />
    </AuthShell>
  );
}

