"use client";

import { useState } from "react";
import Link from "next/link";
import { passwordResetSchema } from "@/lib/validation/authSchemas";
import { sendPasswordResetEmailSafe } from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import {
  buttonClass,
  errorTextClass,
  inputClass,
  labelClass,
  linkClass,
} from "@/components/auth/formFieldStyles";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    setFieldError("");

    const parsed = passwordResetSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || "Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordResetEmailSafe(parsed.data.email);
      setSuccess(true);
      setMessage(
        "If an account exists for that email, a password reset link has been sent. Check your inbox, spam/junk, and promotions folders."
      );
    } catch (error) {
      if (error?.code === "auth/user-not-found") {
        setSuccess(true);
        setMessage(
          "If an account exists for that email, a password reset link has been sent. Check your inbox, spam/junk, and promotions folders."
        );
      } else {
        setMessage(getAuthErrorMessage(error, "Could not send the reset email."));
      }
    } finally {
      setSubmitting(false);
    }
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

      <div>
        <label htmlFor="forgot-email" className={labelClass}>
          Email address
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(fieldError)}
        />
        {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
      </div>

      <button type="submit" disabled={submitting} className={buttonClass}>
        {submitting ? "Sending..." : "Send password reset email"}
      </button>

      <p className="text-sm text-slate-600">
        Remembered your password?{" "}
        <Link href="/login" className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

