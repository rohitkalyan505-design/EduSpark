"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  applyEmailVerificationCodeSafe,
  getCurrentFirebaseUserSummary,
  getFreshIdToken,
  refreshCurrentFirebaseUser,
  resendVerificationEmail,
} from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import { clearHeaderSessionCache } from "@/lib/auth/sessionHeaderCache";
import { buttonClass, linkClass } from "@/components/auth/formFieldStyles";

const RESEND_COOLDOWN_SECONDS = 60;
const AUTO_CHECK_MIN_INTERVAL_MS = 5000;

export default function VerifyEmailPanel() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [verified, setVerified] = useState(false);
  const [requestAccepted, setRequestAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const lastAutoCheckRef = useRef(0);

  const syncVerifiedSession = useCallback(async () => {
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
    clearHeaderSessionCache();
    router.push(payload.data?.nextPath || "/onboarding");
    router.refresh();
  }, [router]);

  useEffect(() => {
    let active = true;
    async function load() {
      let queryStatus = null;
      let queryCode = null;
      let queryMode = null;
      let queryOobCode = null;

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        queryStatus = params.get("emailStatus");
        queryCode = params.get("code");
        queryMode = params.get("mode");
        queryOobCode = params.get("oobCode");
      }

      try {
        if (queryMode === "verifyEmail" && queryOobCode) {
          try {
            await applyEmailVerificationCodeSafe(queryOobCode);
            if (!active) return;
            const summary = await getCurrentFirebaseUserSummary();
            if (!active) return;
            if (summary) setEmail(summary.email || "");
            setVerified(true);
            setBanner({
              tone: "success",
              text: "Your email address has been verified. Click continue below or sign in to open your workspace.",
            });
            setLoading(false);
            return;
          } catch (error) {
            if (!active) return;
            setBanner({
              tone: "error",
              text: getAuthErrorMessage(
                error,
                "This verification link is invalid, expired, or has already been used."
              ),
            });
          }
        }

        const summary = await getCurrentFirebaseUserSummary();
        if (!active) return;
        if (summary) {
          setEmail(summary.email || "");
          setVerified(summary.emailVerified === true);
          if (summary.emailVerified === true) {
            setBanner({
              tone: "success",
              text: "Your email address is already verified. Click 'I have verified my email' to continue.",
            });
            return;
          }
        }
        if (queryStatus === "sent") {
          setRequestAccepted(true);
          setCooldown(RESEND_COOLDOWN_SECONDS);
          setBanner({
            tone: "success",
            text: "Firebase accepted your verification email request. Check your inbox, spam/junk, and promotions folders.",
          });
        } else if (queryStatus === "failed") {
          setRequestAccepted(false);
          setBanner({
            tone: "error",
            text: `Your account was created, but Firebase did not accept the verification email request: ${getAuthErrorMessage(
              { code: queryCode },
              "Wait a moment and use Resend verification email below."
            )}`,
          });
        } else if (!summary && !queryMode) {
          setBanner({
            tone: "info",
            text: "No active Firebase browser session was found on this tab. Sign in on this device to check status or request a verification email.",
          });
        }
      } catch {
        if (active) {
          setBanner({
            tone: "error",
            text: "Could not read your verification state. Sign in on this device and try again.",
          });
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

  // Automatically re-check verification state when the user switches back to this tab.
  useEffect(() => {
    if (loading || verified) return undefined;

    async function handleVisibilityReturn() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastAutoCheckRef.current < AUTO_CHECK_MIN_INTERVAL_MS) return;
      lastAutoCheckRef.current = now;
      try {
        const summary = await refreshCurrentFirebaseUser();
        if (summary.email) setEmail(summary.email);
        if (summary.emailVerified) {
          setVerified(true);
          setBanner({
            tone: "success",
            text: "Your email address is now verified. Click 'I have verified my email' to continue.",
          });
        }
      } catch {
        // Silent background check: user can still trigger an explicit check below.
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityReturn);
    return () => document.removeEventListener("visibilitychange", handleVisibilityReturn);
  }, [loading, verified]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleCheckVerified() {
    setBanner(null);
    setBusy(true);
    try {
      const summary = await refreshCurrentFirebaseUser();
      setEmail(summary.email || email);
      setVerified(summary.emailVerified === true);
      if (!summary.emailVerified) {
        setBanner({
          tone: "info",
          text: "Email is not verified yet. Open the verification link in your inbox, spam/junk, or promotions folder first.",
        });
        return;
      }
      await syncVerifiedSession();
    } catch (error) {
      setBanner({
        tone: "error",
        text: getAuthErrorMessage(error, "Could not check verification status."),
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setBanner(null);
    setBusy(true);
    try {
      const summary = await resendVerificationEmail();
      setVerified(summary.emailVerified === true);
      if (summary.emailVerified) {
        setBanner({
          tone: "success",
          text: "Your email is already verified. Click 'I have verified my email' to continue.",
        });
      } else {
        setRequestAccepted(true);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setBanner({
          tone: "success",
          text: "Firebase accepted your new verification email request. Check your inbox, spam/junk, and promotions folders.",
        });
      }
    } catch (error) {
      if (error?.code === "auth/too-many-requests") {
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
      setBanner({
        tone: "error",
        text: getAuthErrorMessage(error, "Firebase rejected the verification email request."),
      });
    } finally {
      setBusy(false);
    }
  }

  const bannerClasses =
    banner?.tone === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : banner?.tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-border-subtle bg-surface text-slate-700";

  return (
    <div className="space-y-4">
      {banner ? (
        <div
          role={banner.tone === "error" ? "alert" : "status"}
          className={`rounded-lg border px-3 py-2.5 text-sm leading-relaxed ${bannerClasses}`}
        >
          {banner.text}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-600">Checking your verification status...</p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-slate-600">
            {email ? (
              requestAccepted ? (
                <>
                  A verification email request was accepted by Firebase for{" "}
                  <strong className="text-primary">{email}</strong>.
                </>
              ) : (
                <>
                  Verify <strong className="text-primary">{email}</strong> before accessing your
                  EduSpark workspace.
                </>
              )
            ) : (
              "Sign in on this device and verify your email address before accessing your EduSpark workspace."
            )}{" "}
            Double-check that the email address above is spelled correctly, check your inbox,
            spam/junk, and promotions folders, then click below to continue.
          </p>

          <p className="text-xs leading-relaxed text-text-subtle">
            Note: Firebase confirming a send request means the message was queued for delivery;
            actual arrival time and inbox vs spam placement depend on your mail provider.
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
            disabled={busy || verified || cooldown > 0}
            className="inline-flex w-full items-center justify-center rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cooldown > 0
              ? `Resend verification email (${cooldown}s)`
              : "Resend verification email"}
          </button>
        </>
      )}

      <p className="text-sm text-slate-600">
        Wrong email address or account?{" "}
        <Link href="/login" className={linkClass}>
          Sign in with another account
        </Link>
      </p>
    </div>
  );
}
