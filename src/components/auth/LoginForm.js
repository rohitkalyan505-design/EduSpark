"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginSchema } from "@/lib/validation/authSchemas";
import { signInWithEmailPassword } from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import {
  buttonClass,
  errorTextClass,
  inputClass,
  labelClass,
  linkClass,
} from "@/components/auth/formFieldStyles";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const { idToken } = await signInWithEmailPassword(
        parsed.data.email,
        parsed.data.password
      );
      const response = await fetch("/api/v1/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(
          payload?.error?.message || "Could not create a secure session."
        );
      }
      const nextPath = payload.data?.nextPath || "/";
      router.push(nextPath);
      router.refresh();
    } catch (error) {
      setMessage(getAuthErrorMessage(error, "Sign in failed. Try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
        <label htmlFor="login-email" className={labelClass}>
          Email address
        </label>
        <input
          id="login-email"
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

      <div>
        <label htmlFor="login-password" className={labelClass}>
          Password
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(fieldErrors.password)}
        />
        {fieldErrors.password ? (
          <p className={errorTextClass}>{fieldErrors.password}</p>
        ) : null}
      </div>

      <button type="submit" disabled={submitting} className={buttonClass}>
        {submitting ? "Signing in..." : "Sign in"}
      </button>

      <div className="flex flex-col gap-2 text-sm text-slate-600">
        <Link href="/forgot-password" className={linkClass}>
          Forgot password?
        </Link>
        <p>
          New student?{" "}
          <Link href="/register" className={linkClass}>
            Create a student account
          </Link>
        </p>
        <p>
          Faculty member?{" "}
          <Link href="/faculty-request" className={linkClass}>
            Request faculty access
          </Link>
        </p>
      </div>
    </form>
  );
}
