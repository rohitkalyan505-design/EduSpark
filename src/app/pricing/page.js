import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Pricing | EduSpark",
  description: "Understand EduSpark's proposed one-time access pricing and current payment status.",
};

export default function PricingPage() {
  return (
    <PublicPageShell
      eyebrow="Pricing"
      title="Proposed one-time access. No recurring subscription."
      description="EduSpark is planned around a single ₹59 access fee rather than a monthly or annual subscription. Payment collection is not active in this build."
    >
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <section className="rounded-2xl border border-accent/25 bg-surface p-6 text-center">
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">
            Proposed one-time price
          </p>
          <p className="mt-3 text-6xl font-bold tracking-tight text-primary">₹59</p>
          <p className="mt-3 text-sm font-semibold text-slate-700">
            One payment. No subscription.
          </p>
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
            Payments are not enabled yet. No money is collected and no access is activated
            from browser input.
          </p>
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-primary">What is planned</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              <li>A single one-time payment instead of a recurring subscription.</li>
              <li>Secure server-side payment verification before any entitlement is activated.</li>
              <li>Clear separation between payment records and access status so access can be managed safely.</li>
              <li>Final entitlement duration confirmed before real payments are introduced.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface p-5 text-sm leading-relaxed text-slate-600">
            <h2 className="text-base font-bold text-primary">Current development stage</h2>
            <p className="mt-2">
              The payment gateway and entitlement activation are later milestones. Account
              registration and role-based access work without payment. No fake checkout or
              simulated payment button is shown here.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Create student account
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Questions? Contact
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
