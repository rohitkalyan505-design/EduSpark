import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";
import { ArrowLeftIcon, ShieldCheckIcon } from "@/components/icons/EduSparkIcons";

export const metadata = {
  title: "Privacy Policy | EduSpark",
  description: "How EduSpark collects, uses, stores, and protects account and academic data.",
};

const SECTIONS = [
  {
    id: "overview",
    title: "1. Overview",
    body: [
      "This Privacy Policy explains how EduSpark handles personal and academic information in the current platform build. It describes actual application behavior and does not claim third-party certifications or legal compliance beyond what has been configured.",
      "Formal institutional legal review is required before broad public deployment.",
    ],
  },
  {
    id: "data-collected",
    title: "2. Information We Store",
    body: [
      "Account identity: email address, full name, Firebase user identifier, and email verification status managed through Firebase Authentication.",
      "Academic placement: institution, department, academic programme, regulation (when configured), B.Tech year, semester, and optional roll number or faculty designation stored in Supabase PostgreSQL.",
      "Learning activity: practice attempts, bookmarks, study planner tasks, faculty submissions, review decisions, and notifications created through your use of EduSpark.",
      "Security logs: administrative and approval actions recorded in an append-only audit log using safe operational metadata.",
    ],
  },
  {
    id: "authentication",
    title: "3. Passwords, Sessions & Cookies",
    body: [
      "Passwords are processed exclusively by Firebase Authentication and are never stored in EduSpark's PostgreSQL database.",
      "Authenticated sessions use a server-verified HttpOnly cookie (SameSite=Lax, Secure in production). Authentication tokens are never stored in browser local storage or session storage.",
      "Roles (Student, Faculty, Administrator) and account statuses are always read from trusted server-side database records rather than client-supplied inputs.",
    ],
  },
  {
    id: "data-use",
    title: "4. How Data Is Used & Shared",
    body: [
      "Your data is used to provide role-appropriate workspace access, academic browsing, practice tracking, early-support indicators, study planning, and administrator approval workflows.",
      "EduSpark does not sell student records, run advertising trackers, or transmit student profile records to paid external AI services.",
      "Authorized administrators manage academic structure, faculty approvals, content reviews, and account status governance. Faculty progress visibility is restricted to authorized academic contexts.",
    ],
  },
  {
    id: "payments",
    title: "5. Payments & Official College Data",
    body: [
      "No payment gateway is active in the current build, and EduSpark does not collect credit card, UPI, or banking details.",
      "Official CMR Engineering College regulations, syllabus units, PYQs, and approved answers are not fabricated or preloaded without authorization.",
    ],
  },
  {
    id: "rights",
    title: "6. Retention & Deletion Requests",
    body: [
      "Automated self-service account deletion and export workflows are not active in the current build. Contact your institution administrator for account deactivation or academic record correction requests.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PublicPageShell
      eyebrow="Privacy Policy"
      title="Privacy Policy"
      subtitle="Last updated: December 20, 2026 — Plain-language overview of how EduSpark handles account and academic data."
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-brand/20 bg-lavender/40 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-primary">
            <ShieldCheckIcon className="h-5 w-5 text-indigo-brand" />
            <span>
              Notice: This policy documents current platform behavior and should undergo official
              institutional legal review before public launch.
            </span>
          </div>
          <Link
            href="/terms"
            className="text-sm font-semibold text-indigo-brand hover:text-primary"
          >
            Read Terms of Use →
          </Link>
        </div>

        <nav aria-label="Privacy policy sections" className="flex flex-wrap gap-2">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-indigo-brand/35 hover:text-primary"
            >
              {section.title}
            </a>
          ))}
        </nav>

        <div className="space-y-6">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
            >
              <h2 className="text-lg font-semibold text-primary">{section.title}</h2>
              <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-text-muted">
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-border-subtle pt-6 text-sm">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-indigo-brand"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <Link href="/legal" className="text-text-muted hover:text-indigo-brand">
            View combined legal summary
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
