import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import AccountSettingsSections from "@/components/workspace/AccountSettingsSections";
import AdminSettingsPanel from "@/components/admin/AdminSettingsPanel";
import { requirePageUser } from "@/server/auth/pageAuth";

export const instant = false;
export const metadata = { title: "Website Settings | EduSpark" };

export default async function AdminSettingsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;
  return (
    <WorkspaceShell
      title="Website Settings"
      roleLabel="Admin Workspace"
      role="admin"
      activePath="/admin/settings"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <AccountSettingsSections
        role="admin"
        profile={context.profile}
        emailVerified={context.emailVerified === true}
      >
        <AdminSettingsPanel />
      </AccountSettingsSections>
    </WorkspaceShell>
  );
}
