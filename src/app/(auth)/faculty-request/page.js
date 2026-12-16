import AuthShell from "@/components/auth/AuthShell";
import FacultyRequestForm from "@/components/auth/FacultyRequestForm";

export const metadata = {
  title: "Faculty Access Request | EduSpark",
  description: "Submit a faculty access request for administrator review.",
};

export default function FacultyRequestPage() {
  return (
    <AuthShell
      title="Request faculty access"
      subtitle="Create an account and submit your request. Faculty features stay blocked until an administrator approves the request and assigns subjects."
    >
      <FacultyRequestForm />
    </AuthShell>
  );
}
