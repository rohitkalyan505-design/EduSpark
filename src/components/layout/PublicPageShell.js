import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

/**
 * Shared public-page shell with crisp editorial header band and consistent max-width content.
 */
export default function PublicPageShell({ eyebrow, title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <section className="border-b border-border-subtle bg-gradient-to-b from-lavender/50 via-surface/60 to-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {eyebrow ? (
            <p className="inline-flex items-center rounded-full border border-indigo-brand/15 bg-white px-3 py-1 text-xs font-semibold tracking-wide text-indigo-brand">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-text-muted">
              {subtitle}
            </p>
          ) : null}
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
