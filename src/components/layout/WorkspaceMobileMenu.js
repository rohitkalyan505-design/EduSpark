"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import WorkspaceNavList from "@/components/layout/WorkspaceNavList";

/**
 * Mobile navigation trigger and drawer for authenticated workspaces.
 * @param {{ roleLabel: string, userName: string, userEmail?: string, navItems: Array<any>, activeKey: string | null }} props
 */
export default function WorkspaceMobileMenu({
  roleLabel,
  userName,
  userEmail,
  navItems,
  activeKey,
}) {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    // Move focus into the drawer for keyboard users.
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      // Restore focus to the trigger when the drawer closes.
      menuButtonRef.current?.focus();
    }
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={menuButtonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="workspace-mobile-navigation"
        aria-label="Open workspace navigation"
        className="inline-flex items-center rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Menu
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close workspace navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-900/40"
          />
          <aside
            id="workspace-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
            className="relative flex h-full w-80 max-w-[85vw] flex-col border-r border-border-subtle bg-background shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-4">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                  ES
                </span>
                <span className="text-base font-bold text-primary">EduSpark</span>
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Close
              </button>
            </div>

            <div className="border-b border-border-subtle bg-surface px-4 py-3">
              <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                {roleLabel}
              </p>
              <p className="mt-1 text-sm font-semibold text-primary">{userName}</p>
              {userEmail ? <p className="text-xs break-all text-slate-600">{userEmail}</p> : null}
            </div>

            <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto p-3">
              <WorkspaceNavList
                items={navItems}
                activeKey={activeKey}
                onNavigate={() => setOpen(false)}
              />
            </nav>

            <div className="border-t border-border-subtle p-4">
              <LogoutButton className="w-full rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60" />
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}