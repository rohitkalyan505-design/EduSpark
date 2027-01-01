import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Access Information | EduSpark",
  description: "Academic platform access overview for EduSpark.",
};

export default function PricingPage() {
  return (
    <PublicPageShell
      eyebrow="Access Model"
      title="Academic demonstration access"
      description="No payment system or paid subscription is active during institutional review. Students, faculty, and administrators access EduSpark directly with verified accounts."
    >
      <div className="max-w-2xl rounded-xl border border-border-subtle bg-surface p-6">
        <h2 className="text-lg font-bold text-primary">Institutional evaluation</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Any future student access policy will be decided separately with college
          stakeholders. No online payment collection is enabled on this platform.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Get Started
          </Link>
          <Link
            href="/contact"
            className="rounded-lg border border-border-subtle bg-background px-4 py-2.5 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Contact
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
