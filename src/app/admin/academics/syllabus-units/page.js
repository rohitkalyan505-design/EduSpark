import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Syllabus Units | EduSpark Admin",
};

export default async function AdminSyllabusUnitsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Syllabus units"
      description="Manage ordered units for a subject offering. Unit numbers are unique within each subject offering."
      active="/admin/academics/syllabus-units"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="syllabusUnit" />
    </AdminAcademicShell>
  );
}

