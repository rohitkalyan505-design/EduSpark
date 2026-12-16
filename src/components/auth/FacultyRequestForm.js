"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { facultyRequestSchema } from "@/lib/validation/authSchemas";
import { registerFirebaseAccount } from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/firebase/errorMessages";
import { errorTextClass, inputClass, labelClass, linkClass } from "@/components/auth/formFieldStyles";
import {
  AcademicSelect,
  CatalogNotice,
  SubmitButton,
  useAcademicStructure,
} from "@/components/auth/academicStructure";

export default function FacultyRequestForm() {
  const router = useRouter();
  const { structure, loading, error } = useAcademicStructure();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designation, setDesignation] = useState("");
  const [notes, setNotes] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const institutionOptions = useMemo(
    () =>
      (structure?.institutions || []).map((row) => ({
        id: row.id,
        label: `${row.code} · ${row.name}`,
      })),
    [structure]
  );

  const departmentOptions = useMemo(
    () =>
      (structure?.departments || [])
        .filter((row) => !institutionId || row.institution_id === institutionId)
        .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` })),
    [structure, institutionId]
  );

  const catalogEmpty =
    !loading &&
    !error &&
    structure &&
    (structure.institutions.length === 0 || structure.departments.length === 0);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const parsed = facultyRequestSchema.safeParse({
      fullName,
      email,
      institutionId,
      departmentId,
      designation,
      notes,
    });
    if (!parsed.success || password.length < 8 || !acknowledged) {
      const errors = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path[0];
          if (!errors[key]) errors[key] = issue.message;
        }
      }
      if (password.length < 8) {
        errors.password = "Password must be at least 8 characters.";
      }
      if (!acknowledged) {
        errors.acknowledged = "Confirm that you understand faculty access needs approval.";
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const { idToken } = await registerFirebaseAccount(
        parsed.data.email,
        parsed.data.password
      );
      const response = await fetch("/api/v1/auth/faculty-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          fullName: parsed.data.fullName,
          email: parsed.data.email,
          institutionId: parsed.data.institutionId,
          departmentId: parsed.data.departmentId,
          designation: parsed.data.designation,
          notes: parsed.data.notes,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not submit the faculty request.");
      }

      await fetch("/api/v1/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken }),
      }).catch(() => null);

      router.push("/faculty-status");
      router.refresh();
    } catch (err) {
      setMessage(getAuthErrorMessage(err, "Faculty request failed. Try again."));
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
        <label htmlFor="faculty-full-name" className={labelClass}>
          Full name
        </label>
        <input
          id="faculty-full-name"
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
        <label htmlFor="faculty-email" className={labelClass}>
          Email address
        </label>
        <input
          id="faculty-email"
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
        <label htmlFor="faculty-password" className={labelClass}>
          Create a password
        </label>
        <input
          id="faculty-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(fieldErrors.password)}
        />
        {fieldErrors.password ? <p className={errorTextClass}>{fieldErrors.password}</p> : null}
      </div>

      <CatalogNotice loading={loading} error={error} empty={catalogEmpty} />

      <AcademicSelect
        id="faculty-institution"
        label="Institution"
        value={institutionId}
        onChange={(value) => {
          setInstitutionId(value);
          setDepartmentId("");
        }}
        options={institutionOptions}
        fieldError={fieldErrors.institutionId}
      />

      <AcademicSelect
        id="faculty-department"
        label="Department"
        value={departmentId}
        onChange={setDepartmentId}
        options={departmentOptions}
        fieldError={fieldErrors.departmentId}
        disabled={!institutionId}
      />

      <div>
        <label htmlFor="faculty-designation" className={labelClass}>
          Designation (optional)
        </label>
        <input
          id="faculty-designation"
          name="designation"
          type="text"
          value={designation}
          onChange={(event) => setDesignation(event.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="faculty-notes" className={labelClass}>
          Notes for the administrator (optional)
        </label>
        <textarea
          id="faculty-notes"
          name="notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex items-start gap-2.5">
        <input
          id="faculty-acknowledged"
          name="acknowledged"
          type="checkbox"
          checked={acknowledged}
          onChange={(event) => setAcknowledged(event.target.checked)}
          className="mt-1 h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary"
        />
        <label htmlFor="faculty-acknowledged" className="text-sm leading-relaxed text-slate-600">
          I understand that faculty access stays blocked until an administrator approves this
          request and assigns my subjects.
        </label>
      </div>
      {fieldErrors.acknowledged ? (
        <p className={errorTextClass}>{fieldErrors.acknowledged}</p>
      ) : null}

      <SubmitButton
        busy={submitting}
        idleLabel="Submit faculty access request"
        busyLabel="Submitting request..."
      />

      <p className="text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
      </p>
    </form>
  );
}
