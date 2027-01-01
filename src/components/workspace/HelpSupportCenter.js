"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpenIcon,
  HelpCircleIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  UserPlusIcon,
} from "@/components/icons/EduSparkIcons";

const FAQ_ITEMS = [
  {
    roles: ["student", "faculty", "admin"],
    category: "Account & Login",
    question: "Why did I not receive my email verification message?",
    answer:
      "Double-check the spelling of your registered email address and inspect your Inbox, Spam/Junk, and Promotions folders. If needed, wait for the cooldown timer on the Verify Email page and click Resend verification email once. Repeated rapid clicks trigger temporary Firebase rate limits.",
  },
  {
    roles: ["student", "faculty", "admin"],
    category: "Account & Login",
    question: "How do I reset my password?",
    answer:
      "Use the Password Reset page linked from Settings or the Login page. Firebase sends a reset link to your registered email address. Passwords are managed exclusively by Firebase Authentication and never stored in EduSpark's database.",
  },
  {
    roles: ["student", "faculty", "admin"],
    category: "Account & Login",
    question: "Why does clicking the logo keep me signed in?",
    answer:
      "EduSpark uses a server-verified HttpOnly session cookie. Navigating back to the homepage or your dashboard never logs you out. Use the Logout button in the sidebar or Settings when you want to sign out.",
  },
  {
    roles: ["student"],
    category: "Academic Support",
    question: "Why are official subjects, syllabus units, or PYQs empty right now?",
    answer:
      "EduSpark does not insert fabricated college materials. Official regulations, subjects, syllabus units, previous year questions, and approved answers appear automatically once authorized college administrators and faculty configure and publish them.",
  },
  {
    roles: ["student"],
    category: "Academic Support",
    question: "How do Early-Support Insights and the Study Planner work?",
    answer:
      "Early-Support Insights summarize your own practice attempts by topic to highlight areas needing revision. The Study Planner helps you organize daily and weekly study tasks around your subjects and upcoming targets.",
  },
  {
    roles: ["student"],
    category: "Academic Support",
    question: "How can I change my department, B.Tech year, or semester?",
    answer:
      "Academic placement fields are protected to prevent accidental changes to your workspace scope. Contact your institution administrator if your academic placement needs an update.",
  },
  {
    roles: ["faculty"],
    category: "Faculty Support",
    question: "Why can I not publish study resources directly to students?",
    answer:
      "All faculty-submitted notes, PDFs, images, questions, and answers remain in pending review until an administrator approves them. This keeps published academic content verified and institution-aligned.",
  },
  {
    roles: ["faculty"],
    category: "Faculty Support",
    question: "Which file formats are accepted for resource uploads?",
    answer:
      "Uploads accept PDF, PNG, and JPEG files up to 15 MB. Server-side validation checks both the declared file type and actual file signature bytes before storing the file.",
  },
  {
    roles: ["admin"],
    category: "Admin Support",
    question: "What happens when I approve a pending faculty request?",
    answer:
      "Approving a faculty request creates or updates the verified faculty profile, grants the active faculty role server-side, records an append-only audit log entry, and unlocks the Faculty Workspace.",
  },
  {
    roles: ["admin"],
    category: "Admin Support",
    question: "Can an administrator account be accidentally suspended?",
    answer:
      "No. Server-side authorization blocks administrators from suspending or deactivating their own account or any other active administrator account from user management.",
  },
];

function getRoleSections(role) {
  const common = [
    {
      id: "help-centre",
      title: "Help Centre",
      icon: HelpCircleIcon,
      description:
        "Start here to learn how navigation, role-verified workspaces, and everyday controls work in EduSpark.",
      links: [
        {
          label: "Back to Home",
          href: "/",
          note: "Return to the public site while keeping your verified session active.",
        },
        {
          label: "Privacy Policy",
          href: "/privacy",
          note: "How account identity, sessions, and academic records are handled.",
        },
        {
          label: "Terms of Use",
          href: "/terms",
          note: "Acceptable use, account rules, and academic content expectations.",
        },
      ],
    },
    {
      id: "account-login",
      title: "Account & Login Support",
      icon: UserCircleIcon,
      description:
        "Manage email verification, password recovery, and browser session behavior safely.",
      links: [
        {
          label: "Settings",
          href: `/${role}/settings`,
          note: "Review account details, security options, preferences, and logout.",
        },
        {
          label: "Reset Password",
          href: "/forgot-password",
          note: "Send a Firebase password reset link to your registered email address.",
        },
        {
          label: "Verify Email",
          href: "/verify-email",
          note: "Check verification status or request another verification link.",
        },
      ],
    },
  ];

  if (role === "student") {
    return [
      common[0],
      {
        id: "academic-support",
        title: "Academic Support",
        icon: BookOpenIcon,
        description:
          "Browse subjects, approved examination resources, practice items, progress insights, and study plans.",
        links: [
          {
            label: "Examination Library",
            href: "/student/library",
            note: "Approved unit resources, PYQs, and reference answers.",
          },
          {
            label: "My Subjects",
            href: "/student/subjects",
            note: "Subjects configured for your department, year, and semester.",
          },
          {
            label: "Academic Early-Support",
            href: "/student/progress",
            note: "Topic-level practice coverage and revision priorities.",
          },
          {
            label: "Study Planner",
            href: "/student/planner",
            note: "Schedule and track daily and weekly study tasks.",
          },
          {
            label: "Bookmarks",
            href: "/student/bookmarks",
            note: "Quickly reopen saved study items.",
          },
        ],
      },
      common[1],
    ];
  }

  if (role === "faculty") {
    return [
      common[0],
      {
        id: "faculty-support",
        title: "Faculty Support",
        icon: UserPlusIcon,
        description:
          "Submit study resources, verify approval status, and review submission history.",
        links: [
          {
            label: "Faculty Dashboard",
            href: "/faculty/dashboard",
            note: "Overview of your faculty status and assigned offerings.",
          },
          {
            label: "Academic Resource Management",
            href: "/faculty/resources",
            note: "Upload PDF/PNG/JPEG study files and track review decisions.",
          },
          {
            label: "Faculty Profile",
            href: "/faculty/profile",
            note: "Inspect your verified department and designation.",
          },
        ],
      },
      common[1],
    ];
  }

  return [
    common[0],
    {
      id: "admin-support",
      title: "Admin Support",
      icon: ShieldCheckIcon,
      description:
        "Manage academic structure, faculty approvals, content reviews, users, and audit logs.",
      links: [
        {
          label: "Academic Management",
          href: "/admin/academics",
          note: "Configure institutions, departments, programmes, regulations, years, semesters, and subjects.",
        },
        {
          label: "Faculty Requests",
          href: "/admin/faculty-requests",
          note: "Review pending requests and grant verified faculty access.",
        },
        {
          label: "Content Approval Queue",
          href: "/admin/content-approvals",
          note: "Approve or reject faculty-submitted resources and questions.",
        },
        {
          label: "Student & Faculty Management",
          href: "/admin/users",
          note: "Review registered accounts and manage non-admin statuses.",
        },
        {
          label: "Security & Audit Logs",
          href: "/admin/audit-logs",
          note: "Inspect append-only administrative and approval records.",
        },
      ],
    },
    common[1],
  ];
}

export default function HelpSupportCenter({ role = "student" }) {
  const [query, setQuery] = useState("");
  const sections = useMemo(() => getRoleSections(role), [role]);

  const roleFaqs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => item.roles.includes(role)).filter((item) => {
      if (!normalized) return true;
      return (
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized)
      );
    });
  }, [role, query]);

  return (
    <div className="space-y-8">
      {/* Quick section jump anchors */}
      <nav aria-label="Help sections" className="flex flex-wrap gap-2">
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-indigo-brand/35 hover:text-primary"
          >
            {section.title}
          </a>
        ))}
        <a
          href="#faq"
          className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-indigo-brand/35 hover:text-primary"
        >
          Frequently Asked Questions
        </a>
        <a
          href="#contact-support"
          className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-indigo-brand/35 hover:text-primary"
        >
          Contact & Support
        </a>
      </nav>

      {/* Role-specific guidance sections */}
      <div className="grid gap-6 lg:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-primary">{section.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-text-muted">
                    {section.description}
                  </p>
                </div>
              </div>

              <ul className="mt-4 divide-y divide-border-subtle border-t border-border-subtle">
                {section.links.map((link) => (
                  <li key={link.href} className="py-3">
                    <Link
                      href={link.href}
                      className="text-sm font-semibold text-indigo-brand hover:text-primary"
                    >
                      {link.label} →
                    </Link>
                    <p className="mt-0.5 text-xs text-text-muted">{link.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Searchable collapsible FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-primary">Frequently Asked Questions</h2>
            <p className="mt-1 text-sm text-text-muted">
              Select a question to expand its answer, or filter by keyword.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <SearchIcon className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-text-subtle" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search FAQs..."
              aria-label="Search frequently asked questions"
              className="w-full rounded-xl border border-border-subtle bg-surface/60 py-2 pr-3 pl-9 text-sm text-primary placeholder:text-text-subtle focus:border-indigo-brand focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand/30"
            />
          </div>
        </div>

        {roleFaqs.length === 0 ? (
          <p className="mt-5 rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-muted">
            No FAQ entries matched “{query}”. Clear your search to view all questions.
          </p>
        ) : (
          <div className="mt-5 space-y-2.5">
            {roleFaqs.map((item) => (
              <details
                key={item.question}
                className="group rounded-xl border border-border-subtle bg-surface/40 px-4 py-3 open:border-indigo-brand/25 open:bg-white"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand">
                  <span className="flex items-center justify-between gap-3">
                    <span>{item.question}</span>
                    <span className="shrink-0 rounded-full bg-lavender/70 px-2.5 py-0.5 text-[11px] font-medium text-indigo-brand">
                      {item.category}
                    </span>
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      {/* Honest Contact & Support notice */}
      <section
        id="contact-support"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-surface/70 p-6"
      >
        <h2 className="text-base font-semibold text-primary">Contact & Support</h2>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          No external helpdesk email, phone number, or response-time SLA is configured inside this
          build. For academic placement changes, faculty approval inquiries, or account issues,
          contact your CMR Engineering College department coordinator or institution administrator.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link href="/contact" className="font-semibold text-indigo-brand hover:text-primary">
            View public Support & Access page →
          </Link>
        </div>
      </section>
    </div>
  );
}
