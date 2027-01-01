import Link from "next/link";
import EduSparkLogo from "@/components/layout/EduSparkLogo";

const PRODUCT_LINKS = [
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/departments", label: "Departments" },
];

const ACCOUNT_LINKS = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Get Started" },
  { href: "/forgot-password", label: "Reset Password" },
  { href: "/contact", label: "Contact" },
];

const POLICY_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
            >
              <EduSparkLogo size="sm" />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-text-muted">
              Academic preparation workspace for B.Tech students across every department and year.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Platform
              </h2>
              <ul className="mt-3 space-y-2">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-text-muted transition-colors hover:text-indigo-brand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Account
              </h2>
              <ul className="mt-3 space-y-2">
                {ACCOUNT_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-text-muted transition-colors hover:text-indigo-brand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Legal
              </h2>
              <ul className="mt-3 space-y-2">
                {POLICY_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-text-muted transition-colors hover:text-indigo-brand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border-subtle pt-6 text-xs text-text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 EduSpark Academic Platform.</p>
          <p>CMR Engineering College · B.Tech Learning Workspace</p>
        </div>
      </div>
    </footer>
  );
}
