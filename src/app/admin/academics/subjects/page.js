import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Subjects | EduSpark Admin",
};

export default async function AdminSubjectsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Subjects"
      description="Manage subjects with their owning department and institution. Subject codes are unique within an institution. The current schema has no subject description column, so none is invented here."
      active="/admin/academics/subjects"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="subject" />
    </AdminAcademicShell>
  );
}

