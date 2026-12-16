import Link from "next/link";

const NAV_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#modules", label: "Core Modules" },
  { href: "#approach", label: "Approach" },
];

/**
 * Simple responsive top navigation header for the initial EduSpark homepage.
 */
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground"
          >
            ES
          </span>
          <span className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-primary">
              EduSpark
            </span>
            <span className="text-[11px] font-medium tracking-wider text-accent uppercase">
              Learn · Prepare · Improve
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 sm:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-primary"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/login"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-primary"
          >
            Login
          </Link>
        </nav>

        <Link
          href="/register"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#122e59]"
        >
          Get Started
        </Link>
      </div>
    </header>
  );
}
