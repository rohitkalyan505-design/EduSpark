"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Global client error boundary for the EduSpark App Router.
 * Logs minimal non-sensitive error metadata and avoids exposing stack traces to users.
 * @param {{ error: Error & { digest?: string }, reset: () => void }} props
 */
export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("EduSpark route error boundary triggered", {
      name: error?.name || "Error",
      digest: error?.digest || null,
    });
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-16 text-foreground">
      <div
        role="alert"
        aria-live="assertive"
        className="w-full max-w-lg rounded-xl border border-border-subtle bg-background p-8 shadow-xs"
      >
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">
          Unexpected Error
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary">
          Something went wrong while loading this page
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          We encountered an unexpected issue. Your session and data remain safe.
          Please try reloading this view or return to the EduSpark homepage.
        </p>

        {error?.digest ? (
          <p className="mt-4 rounded-md bg-surface px-3 py-2 font-mono text-xs text-slate-500">
            Reference ID: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}

