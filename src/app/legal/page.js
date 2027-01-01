import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Legal | EduSpark",
  description: "Plain-language privacy and terms information for EduSpark.",
};

export default function LegalPage() {
  return (
    <PublicPageShell
      eyebrow="Legal"
      title="Privacy and terms summary"
      subtitle="Last updated: December 20, 2026 — A plain-language summary of how EduSpark handles data and platform access. For full sections, open the dedicated Privacy Policy or Terms of Use pages."
    >
      <div className="mb-8 flex flex-wrap gap-3">
        <Link
          href="/privacy"
          className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-surface"
        >
          Open Privacy Policy
        </Link>
        <Link
          href="/terms"
          className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-surface"
        >
          Open Terms of Use
        </Link>
      </div>
      <div className="space-y-10">
        <section id="privacy" className="scroll-mt-24">
          <h2 className="text-xl font-bold text-primary">Privacy Policy</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              EduSpark uses Firebase Authentication to manage account identity and stores
              application profile, role and academic placement data in Supabase
              PostgreSQL. Passwords are handled by Firebase and are never stored in the
              application database.
            </p>
            <p>
              Sessions use an HttpOnly cookie verified on the server. Authentication tokens
              are not stored in browser local storage or session storage. Roles and account
              status are read from trusted server-side records, not accepted from browser
              form fields.
            </p>
            <p>
              Student learning data is intended to be private. Future faculty progress
              views will be limited to assigned subjects and authorized student groups.
              Student records will not be sold or sent to paid external AI services.
            </p>
            <p>
              Administrative actions are recorded in an append-only audit log using safe
              metadata. The current build does not process payments and does not preload
              official CMR academic data.
            </p>
            <p>
              Account deletion and data-retention request workflows are planned for a later
              phase. No public support form is active yet.
            </p>
          </div>
        </section>

        <section id="terms" className="scroll-mt-24">
          <h2 className="text-xl font-bold text-primary">Terms of Use</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              EduSpark is a phased development project. Features labelled “planned” or
              “coming soon” are not available and may change before release. The current
              build provides account access, role-based dashboards and administrator
              academic catalog management.
            </p>
            <p>
              CMR Engineering College is the initial intended institutional scope. EduSpark
              does not claim official college adoption, endorsement or verification of
              institutional data unless explicitly stated by an authorized college
              representative.
            </p>
            <p>
              Do not attempt to bypass role checks, access another user’s records, upload
              unauthorized content or misuse the service. Access may be restricted when an
              account is suspended, disabled or pending approval.
            </p>
            <p>
              Planned pricing is a one-time access fee, but payments are not enabled in
              this build. No payment should be sent outside an officially announced
              payment flow.
            </p>
            <p>
              Content and academic material must respect copyright and institutional
              permissions. Practice content must never be presented as an official
              examination paper.
            </p>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}

