import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import * as userRepository from "@/server/repositories/userRepository";
import NotificationList from "@/components/student/NotificationList";

export const instant = false;
export const metadata = { title: "Notifications | EduSpark" };

export default async function StudentNotificationsPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let items = [];
  try {
    if (context.profile?.id) {
      items = await userRepository.listNotificationsByProfile(context.profile.id);
    }
  } catch {
    items = [];
  }

  return (
    <WorkspaceShell
      title="Notifications"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/notifications"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      <NotificationList initialItems={items} />
    </WorkspaceShell>
  );
}
