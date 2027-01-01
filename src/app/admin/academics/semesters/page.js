import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Semesters | EduSpark Admin",
};

export default async function AdminSemestersPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Semesters"
      description="Manage semesters under academic years. Semester numbers must match their year: Year 1 uses 1–2, Year 2 uses 3–4, Year 3 uses 5–6 and Year 4 uses 7–8."
      active="/admin/academics/semesters"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="semester" />
    </AdminAcademicShell>
  );
}

