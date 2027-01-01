import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicManagerPanel from "@/components/admin/academic/AcademicManagerPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Subject Offerings | EduSpark Admin",
};

export default async function AdminSubjectOfferingsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Subject offerings"
      description="Connect a subject to its department, programme, regulation, academic year and semester. Cross-institution and mismatched academic relationships are rejected by the server."
      active="/admin/academics/subject-offerings"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicManagerPanel entityKey="subjectOffering" />
    </AdminAcademicShell>
  );
}

