"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import WorkspaceNavList from "@/components/layout/WorkspaceNavList";
import EduSparkLogo from "@/components/layout/EduSparkLogo";
import { CloseIcon, MenuIcon } from "@/components/icons/EduSparkIcons";

export default function WorkspaceMobileMenu({
  roleLabel,
  homeHref,
  items,
  activeKey,
  displayName,
  userEmail,
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function closeMenu() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="workspace-mobile-drawer"
        aria-label="Open workspace navigation"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-2.5 text-sm font-medium text-primary hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
      >
        <MenuIcon className="h-4 w-4" />
        <span>Menu</span>
      </button>

      {open ? (
        <div
          id="workspace-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
          className="fixed inset-0 z-50 flex"
        >
          <div
            onClick={closeMenu}
            className="fixed inset-0 bg-primary/25 backdrop-blur-xs"
            aria-hidden="true"
          />

          <div className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
              <Link href={homeHref} onClick={() => setOpen(false)}>
                <EduSparkLogo size="sm" subtitle={roleLabel} />
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeMenu}
                aria-label="Close workspace navigation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-primary hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Mobile workspace navigation" className="flex-1 overflow-y-auto px-3 py-4">
              <WorkspaceNavList
                items={items}
                activeKey={activeKey}
                onNavigate={() => setOpen(false)}
              />
            </nav>

            <div className="border-t border-border-subtle p-4">
              <p className="truncate text-sm font-semibold text-primary">{displayName}</p>
              {userEmail ? (
                <p className="truncate text-xs text-text-muted">{userEmail}</p>
              ) : null}
              <div className="mt-3">
                <LogoutButton className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm font-medium text-primary hover:border-indigo-brand/30 hover:bg-surface" />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
