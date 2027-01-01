import Link from "next/link";
import SiteHeader from "@/components/layout/SiteHeader";

/**
 * Custom 404 Not Found page matching EduSpark's light-theme design system.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex flex-1 items-center justify-center bg-surface px-4 py-16">
        <section
          aria-labelledby="not-found-title"
          className="w-full max-w-lg rounded-xl border border-border-subtle bg-background p-8 shadow-xs"
        >
          <span className="inline-flex items-center rounded-md bg-accent/10 px-2.5 py-1 font-mono text-xs font-semibold text-accent">
            404 · Page Not Found
          </span>
          <h1
            id="not-found-title"
            className="mt-4 text-2xl font-bold tracking-tight text-primary sm:text-3xl"
          >
            This EduSpark page could not be found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            The link you followed may be outdated or the route has not been
            published yet. Return to the homepage to explore EduSpark&apos;s
            core modules.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Go to Homepage
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

