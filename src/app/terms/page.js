import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";
import { ArrowLeftIcon, ClipboardCheckIcon } from "@/components/icons/EduSparkIcons";

export const metadata = {
  title: "Terms of Use | EduSpark",
  description: "Terms governing access, accounts, academic content, and acceptable use on EduSpark.",
};

const SECTIONS = [
  {
    id: "service",
    title: "1. Service Scope",
    body: [
      "EduSpark is an academic preparation platform providing role-based workspaces for students, faculty members, and institution administrators. Features labelled “Soon” or planned are not active and may change before release.",
      "CMR Engineering College is the initial intended academic scope. EduSpark does not claim official institutional endorsement or replacement of college administration systems unless formally authorized.",
    ],
  },
  {
    id: "accounts",
    title: "2. Accounts, Verification & Roles",
    body: [
      "Users must register with an accurate email address and complete email verification before entering protected workspaces.",
      "Faculty access requires explicit administrator review and approval. Submitting a faculty access request does not grant faculty privileges automatically.",
      "You are responsible for keeping your password confidential and signing out on shared devices.",
    ],
  },
  {
    id: "acceptable-use",
    title: "3. Acceptable Use",
    body: [
      "Do not attempt to bypass authentication, alter session cookies, escalate roles, access another user's records, scrape private APIs, or disrupt service availability.",
      "Accounts may be suspended or restricted by administrators if misuse, security risk, or policy violations occur.",
    ],
  },
  {
    id: "academic-content",
    title: "4. Academic Content & Intellectual Property",
    body: [
      "Faculty submissions and uploaded study resources (PDF, PNG, JPEG) must respect copyright and institutional authorization. All submitted content remains unpublished until reviewed and approved by an administrator.",
      "Practice items and mock preparation content must never be misrepresented as official university examination papers.",
    ],
  },
  {
    id: "payments",
    title: "5. Pricing & Payments",
    body: [
      "Payments are not enabled in this build. Do not transfer money or share payment details outside an officially announced and verified college payment flow.",
    ],
  },
  {
    id: "availability",
    title: "6. Service Availability & Review",
    body: [
      "Availability of official syllabus notes, PYQs, and approved answers depends on authorized college uploads. External email delivery also depends on Firebase Authentication mail services and recipient mail filters.",
      "These terms represent current operational rules and should be reviewed by authorized institutional legal counsel prior to broad public launch.",
    ],
  },
];

export default function TermsOfUsePage() {
  return (
    <PublicPageShell
      eyebrow="Terms of Use"
      title="Terms of Use"
      subtitle="Last updated: December 20, 2026 — Guidelines for accounts, academic content, and acceptable use of EduSpark."
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-brand/20 bg-lavender/40 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-primary">
            <ClipboardCheckIcon className="h-5 w-5 text-indigo-brand" />
            <span>
              Notice: These terms document current platform rules and should undergo official
              institutional legal review before public launch.
            </span>
          </div>
          <Link
            href="/privacy"
            className="text-sm font-semibold text-indigo-brand hover:text-primary"
          >
            Read Privacy Policy →
          </Link>
        </div>

        <nav aria-label="Terms of use sections" className="flex flex-wrap gap-2">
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
