"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FacultyRequestForm from "@/components/auth/FacultyRequestForm";
import PasswordInput from "@/components/auth/PasswordInput";
import PasswordStrength from "@/components/auth/PasswordStrength";
import { studentSignupSchema } from "@/lib/validation/authSchemas";
import { registerFirebaseAccount } from "@/lib/firebase/client";
import { clearHeaderSessionCache } from "@/lib/auth/sessionHeaderCache";
import {
  buildVerificationNextPath,
  getAuthErrorMessage,
} from "@/lib/firebase/errorMessages";
import {
  buttonClass,
  errorTextClass,
  inputClass,
  labelClass,
  linkClass,
} from "@/components/auth/formFieldStyles";

export default function RegisterForm() {
  const router = useRouter();
  const [accountType, setAccountType] = useState("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const parsed = studentSignupSchema.safeParse({
      fullName,
      email,
      password,
      consentAccepted: consent,
    });
    if (!parsed.success) {
      const errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (!errors[key]) errors[key] = issue.message;
      }
      if (password !== confirmPassword) {
        errors.confirmPassword = "Passwords do not match.";
      }
      setFieldErrors(errors);
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setSubmitting(true);
    try {
      const registrationResult = await registerFirebaseAccount(
        parsed.data.email,
        parsed.data.password
      );
      const response = await fetch("/api/v1/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken: registrationResult.idToken }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Account created, but session setup failed.");
      }
      clearHeaderSessionCache();
      router.push(
        buildVerificationNextPath(payload.data?.nextPath || "/verify-email", registrationResult)
      );
      router.refresh();
    } catch (error) {
      setMessage(getAuthErrorMessage(error, "Registration failed. Try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-lg border border-border-subtle bg-surface p-1">
        <button
          type="button"
          onClick={() => setAccountType("student")}
          className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${
            accountType === "student"
              ? "bg-primary text-primary-foreground"
              : "text-slate-600 hover:text-primary"
          }`}
        >
          Student
        </button>
        <button
          type="button"
          onClick={() => setAccountType("faculty")}
          className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${
            accountType === "faculty"
              ? "bg-primary text-primary-foreground"
              : "text-slate-600 hover:text-primary"
          }`}
        >
          Faculty
        </button>
      </div>

      {accountType === "faculty" ? (
        <FacultyRequestForm />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {message ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              {message}
            </div>
          ) : null}

          <div>
            <label htmlFor="register-full-name" className={labelClass}>
              Full name
            </label>
            <input
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.fullName)}
            />
            {fieldErrors.fullName ? <p className={errorTextClass}>{fieldErrors.fullName}</p> : null}
          </div>

          <div>
            <label htmlFor="register-email" className={labelClass}>
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email ? <p className={errorTextClass}>{fieldErrors.email}</p> : null}
          </div>

          <PasswordInput
            id="register-password"
            name="password"
            label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            error={fieldErrors.password}
          />
          <PasswordStrength password={password} />

          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            label="Confirm password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
          />

          <div className="flex items-start gap-2.5">
            <input
              id="register-consent"
              name="consentAccepted"
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1 h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary"
            />
            <label htmlFor="register-consent" className="text-sm leading-relaxed text-slate-600">
              I agree that EduSpark can store my account and academic profile data to provide
              study features, as described in the Privacy Policy and Terms of Use.
            </label>
          </div>
          {fieldErrors.consentAccepted ? (
            <p className={errorTextClass}>{fieldErrors.consentAccepted}</p>
          ) : null}

          <button type="submit" disabled={submitting} className={buttonClass}>
            {submitting ? "Creating account..." : "Create student account"}
          </button>

          <p className="text-sm text-slate-600">
            Already registered?{" "}
            <Link href="/login" className={linkClass}>
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
