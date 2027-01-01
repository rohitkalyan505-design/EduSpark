"use client";

import Link from "next/link";
import {
  BellIcon,
  BookIcon,
  BookmarkIcon,
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  DatabaseIcon,
  FolderDocIcon,
  HelpCircleIcon,
  LayoutGridIcon,
  SettingsIcon,
  ShieldCheckIcon,
  TargetIcon,
  UserCircleIcon,
  UserPlusIcon,
} from "@/components/icons/EduSparkIcons";

function resolveNavIcon(item) {
  const key = String(item?.key || "").toLowerCase();
  const href = String(item?.href || "").toLowerCase();
  const token = `${key} ${href}`;

  if (token.includes("dashboard")) return LayoutGridIcon;
  if (token.includes("library") || token.includes("exam")) return BookOpenIcon;
  if (token.includes("subject")) return BookIcon;
  if (token.includes("practice")) return TargetIcon;
  if (token.includes("progress") || token.includes("early")) return ChartBarIcon;
  if (token.includes("planner")) return CalendarIcon;
  if (token.includes("bookmark")) return BookmarkIcon;
  if (token.includes("notification")) return BellIcon;
  if (token.includes("profile")) return UserCircleIcon;
  if (token.includes("setting")) return SettingsIcon;
  if (token.includes("help")) return HelpCircleIcon;
  if (token.includes("resource") || token.includes("submission")) return FolderDocIcon;
  if (token.includes("academic")) return DatabaseIcon;
  if (token.includes("faculty")) return UserPlusIcon;
  if (token.includes("approval")) return ClipboardCheckIcon;
  if (token.includes("audit") || token.includes("user")) return ShieldCheckIcon;
  return LayoutGridIcon;
}

/**
 * Renders role-specific workspace navigation. Enabled items are links.
 * Future modules are disabled and labelled "Soon", not dead links.
 */
export default function WorkspaceNavList({ items, activeKey, onNavigate }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = resolveNavIcon(item);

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
                    ? "flex items-center gap-2.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                    : "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                }
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? "text-lavender" : "text-text-subtle"}`}
                />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        }

        return (
          <li key={item.key}>
            <div
              aria-disabled="true"
              title={item.description || "Not available yet."}
              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-400"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-slate-300" />
                <span>{item.label}</span>
              </span>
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
