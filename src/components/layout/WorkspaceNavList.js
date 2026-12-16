"use client";

import Link from "next/link";

/**
 * Renders role-specific workspace navigation. Enabled items are links.
 * Future modules are disabled and labelled "Soon", not dead links.
 * @param {{ items: Array<{ key: string, label: string, href: string | null, enabled: boolean, description?: string }>, activeKey: string | null, onNavigate?: () => void }} props
 */
export default function WorkspaceNavList({ items, activeKey, onNavigate }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        if (item.enabled && item.href) {
          const isActive = item.key === activeKey;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "flex items-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    : "flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-surface hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                }
              >
                {item.label}
              </Link>
            </li>
          );
        }

        return (
          <li key={item.key}>
            <div
              aria-disabled="true"
              title={item.description || "Not available yet."}
              className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-400"
            >
              <span>{item.label}</span>
              <span className="rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                Soon
              </span>
              <span className="sr-only"> — coming soon. {item.description}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
