import Link from "next/link";
import PublicPageShell from "@/components/layout/PublicPageShell";
import {
  ClockIcon,
  ShieldCheckIcon,
  UserIcon,
  UserPlusIcon,
} from "@/components/icons/EduSparkIcons";

const SUPPORT_CHANNELS = [
  {
    title: "Student Accounts",
    description: "Register, verify your email and select your department, B.Tech year and semester.",
    actionLabel: "Register or Login",
    href: "/login",
    icon: UserIcon,
  },
  {
    title: "Faculty Access",
    description: "Submit your faculty onboarding request for administrator verification and review.",
    actionLabel: "Request Faculty Access",
    href: "/register",
    icon: UserPlusIcon,
  },
  {
    title: "Academic Administration",
    description:
      "Departments, official regulations, subject catalogues and resource approvals are managed by the institution administrator.",
    actionLabel: "Admin Sign In",
    href: "/login",
    icon: ShieldCheckIcon,
  },
];

export default function ContactPage() {
  return (
    <PublicPageShell
      eyebrow="Support & Access"
      title="Contact & Onboarding Support"
      subtitle="Guidance for students, faculty members and department coordinators."
    >
      <div className="space-y-6">
        <div className="grid gap-5 md:grid-cols-3">
          {SUPPORT_CHANNELS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-white p-6"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-base font-semibold text-primary">{item.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {item.description}
                  </p>
                </div>
                <div className="mt-5">
                  <Link
                    href={item.href}
                    className="text-sm font-semibold text-indigo-brand hover:text-primary"
                  >
                    {item.actionLabel} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-border-subtle bg-surface/60 p-5">
          <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-brand" />
          <p className="text-sm text-text-muted">
            Need password recovery or verification updates? Use the{" "}
            <Link href="/forgot-password" className="font-semibold text-indigo-brand hover:underline">
              password reset page
            </Link>{" "}
            or contact your CMR Engineering College department coordinator.
          </p>
        </div>
      </div>
    </PublicPageShell>
  );
}
