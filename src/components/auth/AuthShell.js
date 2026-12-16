import Link from "next/link";

/**
 * Shared light-theme frame for public authentication pages.
 * @param {{ title: string, subtitle?: string, children: import("react").ReactNode, footer?: import("react").ReactNode }} props
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      <header className="border-b border-border-subtle bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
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
                Learn · Prepare · Improve
              </span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-primary"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <section className="w-full max-w-md rounded-2xl border border-border-subtle bg-background p-6 shadow-xs sm:p-8">
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">
            Secure Account Access
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>
          ) : null}
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-6 border-t border-border-subtle pt-4">{footer}</div> : null}
        </section>
      </main>
    </div>
  );
}
