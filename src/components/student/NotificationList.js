"use client";

import { useState } from "react";
import { buttonClass } from "@/components/auth/formFieldStyles";

export default function NotificationList({ initialItems }) {
  const [items, setItems] = useState(initialItems || []);

  async function reload() {
    const res = await fetch("/api/v1/notifications", { credentials: "same-origin" });
    const payload = await res.json().catch(() => null);
    if (res.ok && payload?.success) setItems(payload.data?.items || []);
  }

  async function markAll() {
    await fetch("/api/v1/notifications", { method: "POST", credentials: "same-origin" });
    await reload();
  }

  async function markOne(id) {
    await fetch(`/api/v1/notifications/${id}`, { method: "PATCH", credentials: "same-origin" });
    await reload();
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={markAll} className={buttonClass}>
        Mark all read
      </button>
      {items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No notifications yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border border-border-subtle bg-background p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-primary">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.message}</p>
                </div>
                {!item.read_at ? (
                  <button
                    type="button"
                    onClick={() => markOne(item.id)}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
