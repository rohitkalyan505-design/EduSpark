"use client";

import { useCallback, useEffect, useState } from "react";

export default function AdminUsersPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/v1/admin/users", { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not load users.");
      setItems(payload.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => { await Promise.resolve(); load(); })();
  }, [load]);

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      void load();
    };
    const timer = window.setInterval(poll, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onFocus = () => void load();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  async function updateStatus(item, accountStatus) {
    setBusyId(item.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/users/${item.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ accountStatus }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not update user.");
      setMessage(`Updated ${item.email} to ${accountStatus}.`);
      await load();
    } catch (err) {
      setError(err.message || "Could not update user.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="text-sm text-slate-600">Loading users...</p>;

  return (
    <div className="space-y-4">
      {error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div> : null}
      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div> : null}
      {items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-background">
          <table className="min-w-full divide-y divide-border-subtle text-sm">
            <thead className="bg-surface text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Roles</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-primary">{item.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{item.email}</td>
                  <td className="px-4 py-3 text-slate-600">{item.roles.join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{item.accountStatus}</td>
                  <td className="px-4 py-3">
                    {item.roles.includes("admin") ? (
                      <span className="inline-block rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-600">
                        Protected admin
                      </span>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id || item.accountStatus === "active"}
                          onClick={() => updateStatus(item, "active")}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 disabled:opacity-50"
                        >
                          Activate
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || item.accountStatus === "suspended"}
                          onClick={() => updateStatus(item, "suspended")}
                          className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 disabled:opacity-50"
                        >
                          Suspend
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

