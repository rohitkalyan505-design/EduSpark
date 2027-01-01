import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import WorkspaceMobileMenu from "@/components/layout/WorkspaceMobileMenu";
import WorkspaceNavList from "@/components/layout/WorkspaceNavList";
import AdminAutoRefresh from "@/components/admin/AdminAutoRefresh";
import EduSparkLogo from "@/components/layout/EduSparkLogo";
import { HomeIcon, ShieldCheckIcon } from "@/components/icons/EduSparkIcons";
import {
  getWorkspaceHomeHref,
  getWorkspaceNavigation,
  resolveActiveNavigationKey,
} from "@/lib/navigation/workspaceNavigation";

function getInitials(name, email) {
  const source = String(name || email || "ES").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

/**
 * Shared role-aware application shell for Student, Faculty, Administrator, and onboarding flows.
 */
export default function WorkspaceShell({
  title,
  roleLabel,
  role,
  activePath,
  userEmail,
  userName,
  homeHref,
  wide = false,
  showBackToHome = true,
  actions,
  children,
}) {
  const displayName = userName || userEmail || "EduSpark user";
  const navItems = getWorkspaceNavigation(role);
  const activeKey = resolveActiveNavigationKey(role, activePath);
  const resolvedHomeHref = homeHref || getWorkspaceHomeHref(role, activePath || "/");
  const initials = getInitials(userName, userEmail);

  return (
    <div className="min-h-screen bg-surface/80 text-foreground lg:flex">
      <aside
        aria-label="Workspace sidebar"
        className="hidden border-r border-border-subtle bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col"
      >
        <div className="border-b border-border-subtle px-5 py-4">
          <Link
            href={resolvedHomeHref}
            className="inline-flex rounded-xl py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
          >
            <EduSparkLogo size="sm" subtitle={roleLabel} />
          </Link>
        </div>

        <nav aria-label="Workspace sections" className="flex-1 overflow-y-auto px-3 py-4">
          <WorkspaceNavList items={navItems} activeKey={activeKey} />
        </nav>

        <div className="border-t border-border-subtle p-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lavender text-xs font-semibold text-primary"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-primary">{displayName}</p>
              {userEmail && userEmail !== displayName ? (
                <p className="truncate text-xs text-text-muted">{userEmail}</p>
              ) : null}
            </div>
          </div>
          <div className="mt-3">
            <LogoutButton className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm font-medium text-primary transition-colors hover:border-indigo-brand/30 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand" />
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border-subtle bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <WorkspaceMobileMenu
                roleLabel={roleLabel}
                homeHref={resolvedHomeHref}
                items={navItems}
                activeKey={activeKey}
                displayName={displayName}
                userEmail={userEmail}
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-indigo-brand uppercase">
                  {roleLabel}
                </p>
                <h1 className="truncate text-lg font-semibold text-primary sm:text-xl">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {showBackToHome ? (
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-indigo-brand/35 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                >
                  <HomeIcon className="h-3.5 w-3.5" />
                  <span>Back to Home</span>
                </Link>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-brand/20 bg-lavender/70 px-3 py-1 text-xs font-medium text-primary">
                <ShieldCheckIcon className="h-3.5 w-3.5 text-indigo-brand" />
                <span>Verified session</span>
              </span>
              {role === "admin" ? <AdminAutoRefresh /> : null}
              {actions}
            </div>
          </div>
        </header>

        <main
          className={`mx-auto w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${
            wide ? "max-w-7xl" : "max-w-6xl"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
