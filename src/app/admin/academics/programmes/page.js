import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Academic Programmes | EduSpark Admin",
};

export default async function AdminProgrammesPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Academic programmes"
      description="Manage programmes offered by an institution. The schema supports more than B.Tech; set each programme's actual duration in years."
      active="/admin/academics/programmes"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="academicProgram" />
    </AdminAcademicShell>
  );
}

