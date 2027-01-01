import WorkspaceShell from "@/components/layout/WorkspaceShell";
import AdminAcademicNav from "@/components/layout/AdminAcademicNav";

/**
 * Page shell for administrator academic master data management.
 * @param {{ title: string, description?: string, active: string, userEmail?: string, userName?: string, children: import("react").ReactNode }} props
 */
export default function AdminAcademicShell({
  title,
  description,
  active,
  userEmail,
  userName,
  children,
}) {
  return (
    <WorkspaceShell
      title={title}
      roleLabel="Admin Workspace · Academic Management"
      role="admin"
      activePath={active}
      userEmail={userEmail}
      userName={userName}
      wide
    >
      <div className="space-y-6">
        <AdminAcademicNav active={active} />
        {description ? (
          <p className="max-w-4xl text-sm leading-relaxed text-slate-600">{description}</p>
        ) : null}
        <div>{children}</div>
      </div>
    </WorkspaceShell>
  );
}

