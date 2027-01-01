import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Topics | EduSpark Admin",
};

export default async function AdminTopicsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Topics"
      description="Manage ordered topics inside each syllabus unit. Topic order is unique within each unit."
      active="/admin/academics/topics"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="topic" />
    </AdminAcademicShell>
  );
}

