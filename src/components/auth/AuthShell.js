import Link from "next/link";
import EduSparkLogo from "@/components/layout/EduSparkLogo";
import { HomeIcon } from "@/components/icons/EduSparkIcons";

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-surface/70 text-foreground">
      <header className="border-b border-border-subtle bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="rounded-xl py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
          >
            <EduSparkLogo size="sm" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:border-indigo-brand/30 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
          >
            <HomeIcon className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-lg flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
        <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-primary">{title}</h1>
            {subtitle ? (
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{subtitle}</p>
            ) : null}
          </div>

          {children}

          {footer ? (
            <div className="mt-6 border-t border-border-subtle pt-4 text-sm text-text-muted">
              {footer}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
