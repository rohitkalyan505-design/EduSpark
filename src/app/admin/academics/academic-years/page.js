import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Academic Years | EduSpark Admin",
};

export default async function AdminAcademicYearsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Academic years"
      description="Manage year levels for each academic programme. The schema limits year numbers to 1–4 and the year number cannot exceed the programme duration."
      active="/admin/academics/academic-years"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="academicYear" />
    </AdminAcademicShell>
  );
}

