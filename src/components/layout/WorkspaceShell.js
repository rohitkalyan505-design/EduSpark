import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";

/**
 * Minimal protected workspace shell for Phase 4 role dashboards.
 * @param {{ title: string, roleLabel: string, userEmail?: string, children: import("react").ReactNode }} props
 */
export default function WorkspaceShell({ title, roleLabel, userEmail, wide = false, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      <header className="border-b border-border-subtle bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
              ES
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-primary">EduSpark</span>
              <span className="text-[11px] font-medium tracking-wider text-accent uppercase">
                {roleLabel}
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {userEmail ? (
              <span className="hidden text-sm text-slate-600 sm:inline">{userEmail}</span>
            ) : null}
            <LogoutButton />
          </div>
        </div>
      </header>
      <main
        className={`mx-auto w-full ${wide ? "max-w-7xl" : "max-w-5xl"} flex-1 px-4 py-10 sm:px-6 lg:px-8`}
      >
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
