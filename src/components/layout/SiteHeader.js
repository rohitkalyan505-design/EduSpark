"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import EduSparkLogo from "@/components/layout/EduSparkLogo";
import {
  CloseIcon,
  LayoutGridIcon,
  MenuIcon,
  UserIcon,
} from "@/components/icons/EduSparkIcons";
import {
  fetchHeaderSession,
  readCachedHeaderSession,
} from "@/lib/auth/sessionHeaderCache";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/departments", label: "Departments" },
  { href: "/contact", label: "Contact" },
];

function isActivePath(pathname, href) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function resolveVerifiedWorkspace(session) {
  const user = session?.user;
  const homeHref = session?.homeHref;
  if (
    !session?.authenticated ||
    !user ||
    user.emailVerified !== true ||
    user.profile?.accountStatus !== "active"
  ) {
    return null;
  }

  if (user.role === "admin" && homeHref === "/admin/dashboard") {
    return { href: "/admin/dashboard", label: "Admin Dashboard" };
  }
  if (
    user.role === "faculty" &&
    user.facultyProfile?.approvalStatus === "approved" &&
    homeHref === "/faculty/dashboard"
  ) {
    return { href: "/faculty/dashboard", label: "Faculty Dashboard" };
  }
  if (user.role === "student" && user.studentProfile && homeHref === "/student/dashboard") {
    return { href: "/student/dashboard", label: "Student Dashboard" };
  }
  return null;
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuPath, setMobileMenuPath] = useState(null);
  const [sessionState, setSessionState] = useState(() => readCachedHeaderSession());
  const mobileMenuOpen = mobileMenuPath === pathname;

  useEffect(() => {
    let active = true;
    fetchHeaderSession().then((data) => {
      if (!active || !data) return;
      setSessionState(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMobileMenuPath(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const workspaceAction = resolveVerifiedWorkspace(sessionState);
  const logoHref = workspaceAction ? workspaceAction.href : "/";

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href={logoHref}
          className="rounded-xl py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
        >
          <EduSparkLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const isActive = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "rounded-lg bg-lavender/80 px-3 py-2 text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                    : "rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {workspaceAction ? (
            <Link
              href={workspaceAction.href}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand focus-visible:ring-offset-2"
            >
              <LayoutGridIcon className="h-4 w-4" />
              <span>{workspaceAction.label}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand focus-visible:ring-offset-2"
            >
              <UserIcon className="h-4 w-4" />
              <span>Login</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-navigation"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-white text-primary transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand lg:hidden"
          >
            {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          id="public-mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-border-subtle bg-white px-4 py-3 shadow-md lg:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => {
              const isActive = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileMenuPath(null)}
                    className={
                      isActive
                        ? "block rounded-lg bg-lavender/80 px-3 py-2.5 text-sm font-semibold text-primary"
                        : "block rounded-lg px-3 py-2.5 text-sm font-medium text-text-muted transition-colors hover:bg-surface hover:text-primary"
                    }
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          {!workspaceAction ? (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface"
              >
                <UserIcon className="h-4 w-4" />
                <span>Login</span>
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center rounded-lg bg-indigo-brand px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-brand-hover"
              >
                Get Started
              </Link>
            </div>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}
