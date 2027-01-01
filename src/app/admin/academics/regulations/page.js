import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Regulations | EduSpark Admin",
};

export default async function AdminRegulationsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Regulations"
      description="Manage curriculum regulations for an institution and academic programme. A regulation must belong to the same institution as its programme."
      active="/admin/academics/regulations"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="regulation" />
    </AdminAcademicShell>
  );
}

