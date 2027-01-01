import Link from "next/link";

/**
 * Shown when a protected page needs server credentials that are not configured.
 */
export default function ServiceUnavailableComponent() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-16">
      <section className="w-full max-w-lg rounded-xl border border-border-subtle bg-background p-8 shadow-xs">
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">
          Service Not Configured
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary">
          Authentication services are not configured
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Firebase Admin and Supabase server credentials are required to verify this session.
          Add the missing server environment variables and restart the application.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Back to Homepage
        </Link>
      </section>
    </main>
  );
}

