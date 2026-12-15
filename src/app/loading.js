/**
 * Lightweight accessible loading boundary matching EduSpark's light-theme layout.
 */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <span className="sr-only">Loading EduSpark content...</span>

      <div className="border-b border-border-subtle bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-lg bg-primary/20" />
            <div className="space-y-1.5">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
              <div className="h-2.5 w-32 animate-pulse rounded bg-accent/20" />
            </div>
          </div>
          <div className="h-9 w-28 animate-pulse rounded-lg bg-primary/15" />
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-4">
          <div className="h-6 w-56 animate-pulse rounded-full bg-accent/15" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-slate-200" />
          <div className="h-10 w-4/5 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-5 w-3/4 animate-pulse rounded bg-surface" />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-48 animate-pulse rounded-xl border border-border-subtle bg-surface p-6"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
