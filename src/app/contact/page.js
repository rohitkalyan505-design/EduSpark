import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";

export const metadata = {
  title: "Contact | EduSpark",
  description: "Find the right help route for accounts, faculty access and academic data.",
};

export default function ContactPage() {
  return (
    <PublicPageShell
      eyebrow="Contact & Help"
      title="Find the right help route"
      description="EduSpark is still in phased development. Use the working routes below instead of sending account credentials or academic records by email."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="text-base font-bold text-primary">Account and sign-in help</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Use the login and password recovery pages for Firebase Authentication. If your
            account is suspended, disabled or pending review, the account status page
            explains the current state.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Login
            </Link>
            <Link
              href="/forgot-password"
              className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Forgot password
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="text-base font-bold text-primary">Faculty access</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Prospective faculty can submit an access request. An administrator must review
            it, and approval never happens automatically. Pending applicants can check
            their status after signing in.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/faculty-request"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Faculty request
            </Link>
            <Link
              href="/faculty-status"
              className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Faculty status
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="text-base font-bold text-primary">Academic catalog questions</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Departments, programmes, regulations and subjects are managed by authorized
            administrators. If no catalog is visible during registration, the institution
            has not configured the active academic structure yet.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            EduSpark does not publish invented CMR department lists or unofficial syllabi.
          </p>
        </section>

        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="text-base font-bold text-primary">Support form status</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            A public contact form and support ticket workflow are not active yet. They will
            be added with the account support module. No fake contact email, phone number
            or message inbox is shown here.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Never share passwords, private keys or authentication tokens with anyone.
          </p>
        </section>
      </div>
    </PublicPageShell>
  );
}
