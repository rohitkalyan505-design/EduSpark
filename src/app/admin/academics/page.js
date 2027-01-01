import AdminAcademicShell from "@/components/layout/AdminAcademicShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AcademicOverviewPanel from "@/components/admin/academic/AcademicOverviewPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;

export const metadata = {
  title: "Academic Catalog Overview | EduSpark Admin",
};

export default async function AdminAcademicsOverviewPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;

  return (
    <AdminAcademicShell
      title="Academic catalog overview"
      description="Manage the trusted academic structure used by EduSpark. All write actions require an active administrator account and are written to the audit log."
      active="/admin/academics"
      userEmail={state.context.profile.email}
      userName={state.context.profile.full_name}
    >
      <AcademicOverviewPanel />
    </AdminAcademicShell>
  );
}

