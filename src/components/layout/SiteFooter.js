import Link from "next/link";

const EXPLORE_LINKS = [
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/departments", label: "Departments" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

const ACCOUNT_LINKS = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Student Registration" },
  { href: "/faculty-request", label: "Faculty Request" },
];

const LEGAL_LINKS = [
  { href: "/legal#privacy", label: "Privacy Policy" },
  { href: "/legal#terms", label: "Terms of Use" },
];

/**
 * Shared public site footer.
 */
export default function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
            >
              ES
            </span>
            <span className="text-base font-bold text-primary">EduSpark</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
            One platform for examination preparation, topic-level early support and
            personal study planning. Built in phases with secure role-based access.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            EduSpark is under active development. Planned modules are labelled. No official
            CMR academic catalog, student results or payment system is active in this build.
          </p>
        </div>

        <div>
          <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {EXPLORE_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">Account</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {ACCOUNT_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">Legal</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {LEGAL_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border-subtle">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-medium text-primary">EduSpark · B.Tech academic workspace</p>
          <p>One Platform. Every Department. Every B.Tech Year.</p>
        </div>
      </div>
    </footer>
  );
}
