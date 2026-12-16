import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";

/**
 * Shared public page layout with consistent header, hero and footer.
 * @param {{ eyebrow?: string, title: string, description?: string, children: import("react").ReactNode }} props
 */
export default function PublicPageShell({ eyebrow, title, description, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary focus:shadow"
      >
        Skip to main content
      </a>
      <main id="main-content" className="flex-1">
        <section className="border-b border-border-subtle bg-surface py-14 sm:py-18">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {eyebrow ? (
              <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="mt-2 max-w-4xl text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              {title}
            </h1>
            {description ? (
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
                {description}
              </p>
            ) : null}
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
