import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import WorkspaceNavList from "@/components/layout/WorkspaceNavList";
import WorkspaceMobileMenu from "@/components/layout/WorkspaceMobileMenu";
import {
  getWorkspaceNavigation,
  resolveActiveNavigationKey,
} from "@/lib/navigation/workspaceNavigation";

function getInitials(name, email) {
  const source = (name || email || "User").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ES";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Shared authenticated workspace shell with responsive sidebar, trusted
 * profile summary, role-appropriate navigation and logout.
 * @param {{
 *   title: string,
 *   roleLabel: string,
 *   role?: "student" | "faculty" | "admin",
 *   activePath?: string,
 *   userEmail?: string,
 *   userName?: string,
 *   wide?: boolean,
 *   children: import("react").ReactNode,
 * }} props
 */
export default function WorkspaceShell({
  title,
  roleLabel,
  role,
  activePath,
  userEmail,
  userName,
  wide = false,
  children,
}) {
  const displayName = userName || userEmail || "EduSpark user";
  const navItems = getWorkspaceNavigation(role);
  const activeKey = resolveActiveNavigationKey(role, activePath);
  const initials = getInitials(userName, userEmail);

  return (
    <div className="min-h-screen bg-surface text-foreground lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-background">
        <div className="border-b border-border-subtle px-5 py-5">
          <Link
            href="/"
            className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
            >
              ES
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-primary">EduSpark</span>
              <span className="text-[11px] font-medium tracking-wider text-accent uppercase">
                {roleLabel}
              </span>
            </span>
          </Link>
        </div>

        <div className="border-b border-border-subtle px-4 py-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-primary">{displayName}</p>
              {userEmail ? (
                <p className="truncate text-xs text-slate-600">{userEmail}</p>
              ) : null}
            </div>
          </div>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto p-3">
          <WorkspaceNavList items={navItems} activeKey={activeKey} />
        </nav>

        <div className="border-t border-border-subtle p-4">
          <LogoutButton className="w-full rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60" />
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border-subtle bg-background">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <WorkspaceMobileMenu
                roleLabel={roleLabel}
                userName={displayName}
                userEmail={userEmail}
                navItems={navItems}
                activeKey={activeKey}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary">{roleLabel}</p>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Signed in as {displayName}
                </p>
              </div>
            </div>
            <span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
              Verified session
            </span>
          </div>
        </header>

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary focus:shadow"
        >
          Skip to main content
        </a>
        <main
          id="main-content"
          className={`mx-auto w-full ${wide ? "max-w-7xl" : "max-w-6xl"} flex-1 px-4 py-8 sm:px-6 lg:px-8`}
        >
          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{title}</h1>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
