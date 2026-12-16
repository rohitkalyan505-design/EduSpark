"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getCurrentFirebaseUserSummary,
  getFreshIdToken,
  refreshCurrentFirebaseUser,
  resendVerificationEmail,
} from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import { buttonClass, linkClass } from "@/components/auth/formFieldStyles";

export default function VerifyEmailPanel() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const summary = await getCurrentFirebaseUserSummary();
        if (!active) return;
        if (summary) {
          setEmail(summary.email || "");
          setVerified(summary.emailVerified === true);
        }
      } catch {
        if (active) {
          setMessage("Sign in and register again to verify your email.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleCheckVerified() {
    setMessage("");
    setBusy(true);
    try {
      const summary = await refreshCurrentFirebaseUser();
      setVerified(summary.emailVerified === true);
      if (!summary.emailVerified) {
        setMessage("Email is not verified yet. Open the link in your inbox first.");
        return;
      }
      const idToken = await getFreshIdToken(true);
      const response = await fetch("/api/v1/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not refresh your session.");
      }
      router.push(payload.data?.nextPath || "/onboarding");
      router.refresh();
    } catch (error) {
      setMessage(getAuthErrorMessage(error, "Could not check verification status."));
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setMessage("");
    setBusy(true);
    try {
      const summary = await resendVerificationEmail();
      setVerified(summary.emailVerified === true);
      setMessage(
        summary.emailVerified
          ? "Your email is verified. Continue below."
          : "A new verification email has been sent."
      );
    } catch (error) {
      setMessage(getAuthErrorMessage(error, "Could not resend the verification email."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {message ? (
        <div
          role="status"
          className="rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-sm text-slate-700"
        >
          {message}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-600">Checking your verification status...</p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-slate-600">
            {email ? (
              <>
                We sent a verification link to <strong className="text-primary">{email}</strong>.
              </>
            ) : (
              "Sign in on this device, then verify the email link sent to your inbox."
            )}{" "}
            Open the link in your email, then continue below.
          </p>
          <p className="text-sm font-medium text-primary">
            Status: {verified ? "Email verified" : "Waiting for verification"}
          </p>
          <button
            type="button"
            onClick={handleCheckVerified}
            disabled={busy}
            className={buttonClass}
          >
            {busy ? "Checking..." : "I have verified my email"}
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={busy || verified}
            className="inline-flex w-full items-center justify-center rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            Resend verification email
          </button>
        </>
      )}

      <p className="text-sm text-slate-600">
        Wrong account?{" "}
        <Link href="/login" className={linkClass}>
          Sign in with another account
        </Link>
      </p>
    </div>
  );
}
