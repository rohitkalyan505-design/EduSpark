"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { facultyRequestSchema } from "@/lib/validation/authSchemas";
import { registerFirebaseAccount, signInWithEmailPassword } from "@/lib/firebase/client";
import PasswordInput from "@/components/auth/PasswordInput";
import PasswordStrength from "@/components/auth/PasswordStrength";
import {
  buildVerificationNextPath,
  getAuthErrorMessage,
} from "@/lib/firebase/errorMessages";
import { errorTextClass, inputClass, labelClass, linkClass } from "@/components/auth/formFieldStyles";
import {
  AcademicSelect,
  CatalogNotice,
  SubmitButton,
  useAcademicStructure,
} from "@/components/auth/academicStructure";

export default function FacultyRequestForm() {
  const router = useRouter();
  const { structure, loading, error, reload } = useAcademicStructure();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [academicProgramId, setAcademicProgramId] = useState("");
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
      institutionId
        ? (structure?.departments || [])
            .filter((row) => row.institution_id === institutionId)
            .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` }))
        : [],
    [structure, institutionId]
  );

  const programOptions = useMemo(
    () =>
      institutionId && departmentId
        ? (structure?.academicPrograms || [])
            .filter((row) => row.institution_id === institutionId)
            .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` }))
        : [],
    [structure, institutionId, departmentId]
  );

  const catalogEmpty =
    !loading &&
    !error &&
    Boolean(structure) &&
    ((structure.institutions || []).length === 0 ||
      (structure.departments || []).length === 0);

  function clearErrors(...fields) {
    setFieldErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const field of fields) {
        if (next[field]) {
          delete next[field];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const selectedProgram = programOptions.find((item) => item.id === academicProgramId);
    const combinedNotes = [
      selectedProgram ? `Programme: ${selectedProgram.label}` : "",
      notes.trim(),
    ]
      .filter(Boolean)
      .join("\n");

    const parsed = facultyRequestSchema.safeParse({
      fullName,
      email,
      institutionId,
      departmentId,
      designation,
      notes: combinedNotes,
    });
    const passwordInvalid =
      password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password);
    const passwordsMismatch = password !== confirmPassword;

    if (!parsed.success || passwordInvalid || passwordsMismatch || !acknowledged) {
      const errors = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path[0];
          if (!errors[key]) errors[key] = issue.message;
        }
      }
      if (password.length < 8) {
        errors.password = "Password must be at least 8 characters.";
      } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        errors.password = "Password must contain at least one letter and one number.";
      }
      if (passwordsMismatch) {
        errors.confirmPassword = "Passwords do not match.";
      }
      if (!acknowledged) {
        errors.acknowledged = "Confirm that you understand faculty access needs approval.";
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      let idToken;
      let registrationResult;
      try {
        registrationResult = await registerFirebaseAccount(
          parsed.data.email,
          password
        );
        idToken = registrationResult.idToken;
      } catch (registrationError) {
        if (registrationError?.code !== "auth/email-already-in-use") {
          throw registrationError;
        }
        // Recover a partially completed registration: the Firebase account exists,
        // so sign in with the supplied credentials and finish the request step.
        const signInResult = await signInWithEmailPassword(
          parsed.data.email,
          password
        );
        idToken = signInResult.idToken;
        registrationResult = {
          idToken,
          emailVerified: signInResult.emailVerified,
          verificationEmailRequested: false,
          verificationErrorCode: null,
        };
      }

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
        const apiMessage =
          payload?.error?.message || "Could not submit the faculty request.";
        throw new Error(
          `Your login account was created, but the faculty request did not finish: ${apiMessage}`
        );
      }

      if (payload?.data?.alreadyPending) {
        setMessage("A faculty request is already pending review for this account.");
      }

      const sessionResponse = await fetch("/api/v1/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken }),
      }).catch(() => null);
      const sessionPayload = await sessionResponse?.json().catch(() => null);

      router.push(
        buildVerificationNextPath(
          sessionPayload?.data?.nextPath || "/verify-email",
          registrationResult
        )
      );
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
          onChange={(event) => {
            setFullName(event.target.value);
            clearErrors("fullName");
          }}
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
          onChange={(event) => {
            setEmail(event.target.value);
            clearErrors("email");
          }}
          className={inputClass}
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email ? <p className={errorTextClass}>{fieldErrors.email}</p> : null}
      </div>

      <PasswordInput
        id="faculty-password"
        name="password"
        label="Create a password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearErrors("password");
        }}
        autoComplete="new-password"
        error={fieldErrors.password}
      />
      <PasswordStrength password={password} />

      <PasswordInput
        id="faculty-confirm-password"
        name="confirmPassword"
        label="Confirm password"
        value={confirmPassword}
        onChange={(event) => {
          setConfirmPassword(event.target.value);
          clearErrors("confirmPassword");
        }}
        autoComplete="new-password"
        error={fieldErrors.confirmPassword}
      />

      <CatalogNotice loading={loading} error={error} empty={catalogEmpty} onRetry={reload} />

      <AcademicSelect
        id="faculty-institution"
        label="Institution"
        value={institutionId}
        loading={loading}
        placeholder="Select institution"
        emptyOptionLabel="No active institutions configured"
        onChange={(value) => {
          setInstitutionId(value);
          setDepartmentId("");
          setAcademicProgramId("");
          clearErrors("institutionId", "departmentId");
        }}
        options={institutionOptions}
        fieldError={fieldErrors.institutionId}
      />

      <AcademicSelect
        id="faculty-department"
        label="Department"
        value={departmentId}
        loading={loading}
        placeholder={institutionId ? "Select department" : "Select an institution first"}
        emptyOptionLabel="No active departments configured for this institution"
        onChange={(value) => {
          setDepartmentId(value);
          setAcademicProgramId("");
          clearErrors("departmentId");
        }}
        options={departmentOptions}
        fieldError={fieldErrors.departmentId}
        disabled={!institutionId}
      />

      <AcademicSelect
        id="faculty-program"
        label="Academic programme (optional)"
        value={academicProgramId}
        loading={loading}
        placeholder={departmentId ? "Select academic programme" : "Select a department first"}
        emptyOptionLabel="No active programmes configured for this institution"
        onChange={setAcademicProgramId}
        options={programOptions}
        disabled={!institutionId || !departmentId}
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
          Teaching areas or notes for administrator (optional)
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
          onChange={(event) => {
            setAcknowledged(event.target.checked);
            clearErrors("acknowledged");
          }}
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
        disabled={loading || catalogEmpty}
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
