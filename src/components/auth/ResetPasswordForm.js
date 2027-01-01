"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { confirmPasswordResetSafe, verifyPasswordResetCodeSafe } from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import PasswordInput from "@/components/auth/PasswordInput";
import PasswordStrength from "@/components/auth/PasswordStrength";
import { buttonClass, errorTextClass, inputClass, labelClass, linkClass } from "@/components/auth/formFieldStyles";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const code = searchParams.get("oobCode") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!code) {
        if (active) {
          setMessage("Reset link is missing or invalid.");
          setVerifying(false);
        }
        return;
      }
      try {
        const mail = await verifyPasswordResetCodeSafe(code);
        if (active) setEmail(mail || "");
      } catch (error) {
        if (active) setMessage(getAuthErrorMessage(error, "Reset link is invalid or expired."));
      } finally {
        if (active) setVerifying(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [code]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});
    if (password.length < 8) {
      setFieldErrors({ password: "Password must be at least 8 characters." });
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }
    setSubmitting(true);
    try {
      await confirmPasswordResetSafe(code, password);
      setSuccess(true);
      setMessage("Your password has been reset. You can now sign in.");
    } catch (error) {
      setMessage(getAuthErrorMessage(error, "Could not reset password."));
    } finally {
      setSubmitting(false);
    }
  }

  if (verifying) {
    return <p className="text-sm text-slate-600">Verifying reset link...</p>;
  }

  if (!code || (!email && message && !success)) {
    return (
      <div className="space-y-4">
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
          {message || "Reset link is invalid or expired."}
        </div>
        <Link href="/forgot-password" className={linkClass}>
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {message ? (
        <div
          role={success ? "status" : "alert"}
          className={
            success
              ? "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
              : "rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
          }
        >
          {message}
        </div>
      ) : null}

      {email ? (
        <p className="text-sm text-slate-600">
          Resetting password for <strong className="text-primary">{email}</strong>
        </p>
      ) : null}

      <PasswordInput
        id="reset-password"
        name="password"
        label="New password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password"
        error={fieldErrors.password}
      />
      <PasswordStrength password={password} />

      <PasswordInput
        id="reset-confirm-password"
        name="confirmPassword"
        label="Confirm new password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        autoComplete="new-password"
        error={fieldErrors.confirmPassword}
      />

      <button type="submit" disabled={submitting || success} className={buttonClass}>
        {submitting ? "Resetting..." : "Reset password"}
      </button>

      <p className="text-sm text-slate-600">
        <Link href="/login" className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
