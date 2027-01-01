import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import {
  BookOpenIcon,
  HelpCircleIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@/components/icons/EduSparkIcons";

/**
 * Consistent A–F Settings layout shared across Student, Faculty, and Administrator portals.
 * Displays only genuine server-verified values and real working actions (no fake toggles).
 */
export default function AccountSettingsSections({
  role,
  profile,
  emailVerified,
  academicItems = null,
  academicNotice = null,
  children = null,
}) {
  const roleLabel =
    role === "admin" ? "Administrator" : role === "faculty" ? "Faculty" : "Student";
  const helpHref = `/${role}/help`;
  const profileHref = role === "admin" ? null : `/${role}/profile`;

  return (
    <div className="space-y-6">
      <nav aria-label="Settings sections" className="flex flex-wrap gap-2">
        {[
          { id: "account", label: "Account" },
          { id: "security", label: "Security" },
          { id: "preferences", label: "Preferences" },
          ...(academicItems ? [{ id: "academic-details", label: "Academic Details" }] : []),
          ...(children ? [{ id: "platform-config", label: "Platform Configuration" }] : []),
          { id: "support", label: "Support" },
          { id: "account-actions", label: "Account Actions" },
        ].map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-indigo-brand/35 hover:text-primary"
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* A. Account */}
      <section
        id="account"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
              <UserCircleIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-primary">Account</h2>
              <p className="text-xs text-text-muted">Read-only identity resolved from server records.</p>
            </div>
          </div>
          {profileHref ? (
            <Link
              href={profileHref}
              className="text-sm font-semibold text-indigo-brand hover:text-primary"
            >
              View full profile →
            </Link>
          ) : null}
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-surface/60 p-3">
            <dt className="text-xs font-semibold text-text-subtle uppercase">Full name</dt>
            <dd className="mt-1 text-sm font-medium text-primary">
              {profile?.full_name || "Not provided"}
            </dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface/60 p-3">
            <dt className="text-xs font-semibold text-text-subtle uppercase">Email</dt>
            <dd className="mt-1 break-all text-sm font-medium text-primary">{profile?.email}</dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface/60 p-3">
            <dt className="text-xs font-semibold text-text-subtle uppercase">Role</dt>
            <dd className="mt-1 text-sm font-medium text-primary">{roleLabel}</dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface/60 p-3">
            <dt className="text-xs font-semibold text-text-subtle uppercase">Verification</dt>
            <dd className="mt-1 text-sm font-medium text-primary">
              {emailVerified ? "Email verified" : "Pending verification"} ·{" "}
              <span className="capitalize">{profile?.account_status || "active"}</span>
            </dd>
          </div>
        </dl>
      </section>

      {/* B. Security */}
      <section
        id="security"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
            <ShieldCheckIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-primary">Security</h2>
            <p className="text-xs text-text-muted">
              Authentication uses Firebase Auth and a server-verified HttpOnly cookie.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface/60 p-4">
          <div>
            <p className="text-sm font-semibold text-primary">Password management</p>
            <p className="mt-0.5 text-xs text-text-muted">
              Request a Firebase password reset link sent to your verified email address.
            </p>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex items-center rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-surface"
          >
            Reset password
          </Link>
        </div>

        <p className="mt-3 text-xs text-text-subtle">
          Sessions remain active until you sign out, expire (up to 5 days), or are revoked on the
          server. Tokens are never stored in browser local storage or session storage.
        </p>
      </section>

      {/* C. Preferences */}
      <section
        id="preferences"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
            <SettingsIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-primary">Preferences</h2>
            <p className="text-xs text-text-muted">
              Only implemented, working preferences are shown below.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3 text-sm text-text-muted">
          <p className="rounded-xl border border-border-subtle bg-surface/60 p-4">
            Motion & scrolling automatically follow your device&apos;s{" "}
            <strong className="text-primary">Reduced Motion</strong> accessibility setting.
          </p>
          {role === "student" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface/60 p-4">
              <span>View and manage in-app academic notifications.</span>
              <Link
                href="/student/notifications"
                className="font-semibold text-indigo-brand hover:text-primary"
              >
                Open Notifications →
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {/* D. Academic Details (read-only when applicable) */}
      {academicItems ? (
        <section
          id="academic-details"
          className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
              <BookOpenIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-primary">Academic Details</h2>
              <p className="text-xs text-text-muted">
                Protected academic placement — contact an administrator to request changes.
              </p>
            </div>
          </div>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {academicItems.map((item) => (
              <div key={item.key} className="rounded-xl border border-border-subtle bg-surface/60 p-3">
                <dt className="text-xs font-semibold text-text-subtle uppercase">{item.label}</dt>
                <dd className="mt-1 text-sm font-medium text-primary">{item.value}</dd>
              </div>
            ))}
          </dl>
          {academicNotice ? (
            <p className="mt-3 text-xs text-text-subtle">{academicNotice}</p>
          ) : null}
        </section>
      ) : null}

      {/* Admin-only Platform Configuration slot */}
      {children ? (
        <section id="platform-config" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-semibold text-primary">Platform Configuration</h2>
          {children}
        </section>
      ) : null}

      {/* E. Support */}
      <section
        id="support"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
            <HelpCircleIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-primary">Support & Policies</h2>
            <p className="text-xs text-text-muted">Quick access to help resources and legal pages.</p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link
            href={helpHref}
            className="rounded-xl border border-border-subtle bg-surface/60 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-white"
          >
            Help & Support →
          </Link>
          <Link
            href="/terms"
            className="rounded-xl border border-border-subtle bg-surface/60 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-white"
          >
            Terms of Use →
          </Link>
          <Link
            href="/privacy"
            className="rounded-xl border border-border-subtle bg-surface/60 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:border-indigo-brand/35 hover:bg-white"
          >
            Privacy Policy →
          </Link>
        </div>
      </section>

      {/* F. Account Actions */}
      <section
        id="account-actions"
        className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
      >
        <h2 className="text-base font-semibold text-primary">Account Actions</h2>
        <p className="mt-1 text-sm text-text-muted">
          Sign out clears your server session cookie and signs out Firebase in this browser. For
          account deactivation or deletion requests, contact your institution administrator.
        </p>
        <div className="mt-4">
          <LogoutButton />
        </div>
      </section>
    </div>
  );
}
