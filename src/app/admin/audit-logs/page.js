import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { listAuditLogsService } from "@/server/services/contentService";

export const instant = false;
export const metadata = { title: "Audit Logs | EduSpark" };

export default async function AdminAuditLogsPage() {
  const state = await requirePageUser({ allowedRoles: ["admin"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let items = [];
  try {
    const result = await listAuditLogsService({ context, filters: { limit: 100 } });
    items = result.items || [];
  } catch {
    items = [];
  }

  return (
    <WorkspaceShell title="Security and Audit Logs" roleLabel="Admin Workspace" role="admin" activePath="/admin/audit-logs" userEmail={context.profile.email} userName={context.profile.full_name}>
      {items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">No audit entries yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-background">
          <table className="min-w-full divide-y divide-border-subtle text-sm">
            <thead className="bg-surface text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">When</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Target</th>
                <th className="px-4 py-3 text-left">Actor role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-slate-600">{item.created_at ? new Date(item.created_at).toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 font-medium text-primary">{item.action}</td>
                  <td className="px-4 py-3 text-slate-600">{item.target_table || "—"} {item.target_id ? `· ${String(item.target_id).slice(0, 8)}` : ""}</td>
                  <td className="px-4 py-3 text-slate-600">{item.actor_role || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </WorkspaceShell>
  );
}

