"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { studentRegistrationSchema } from "@/lib/validation/authSchemas";
import { errorTextClass, inputClass, labelClass } from "@/components/auth/formFieldStyles";
import {
  AcademicSelect,
  CatalogNotice,
  SubmitButton,
  useAcademicStructure,
} from "@/components/auth/academicStructure";

export default function OnboardingForm({ defaultEmail }) {
  const router = useRouter();
  const { structure, loading, error } = useAcademicStructure();
  const [fullName, setFullName] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [academicProgramId, setAcademicProgramId] = useState("");
  const [regulationId, setRegulationId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const options = useMemo(() => {
    const s = structure || {};
    return {
      institutions: (s.institutions || []).map((row) => ({
        id: row.id,
        label: `${row.code} · ${row.name}`,
      })),
      departments: (s.departments || [])
        .filter((row) => !institutionId || row.institution_id === institutionId)
        .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` })),
      programs: (s.academicPrograms || [])
        .filter((row) => !institutionId || row.institution_id === institutionId)
        .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` })),
      regulations: (s.regulations || [])
        .filter(
          (row) =>
            (!institutionId || row.institution_id === institutionId) &&
            (!academicProgramId || row.academic_program_id === academicProgramId)
        )
        .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` })),
      years: (s.academicYears || [])
        .filter((row) => !academicProgramId || row.academic_program_id === academicProgramId)
        .map((row) => ({ id: row.id, label: `${row.label} (Year ${row.year_number})` })),
      semesters: (s.semesters || [])
        .filter((row) => !academicYearId || row.academic_year_id === academicYearId)
        .map((row) => ({
          id: row.id,
          label: `${row.label} (Semester ${row.semester_number})`,
        })),
    };
  }, [structure, institutionId, academicProgramId, academicYearId]);

  const catalogEmpty =
    !loading &&
    !error &&
    structure &&
    (structure.institutions.length === 0 ||
      structure.departments.length === 0 ||
      structure.academicPrograms.length === 0 ||
      structure.regulations.length === 0 ||
      structure.academicYears.length === 0 ||
      structure.semesters.length === 0);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const parsed = studentRegistrationSchema.safeParse({
      fullName,
      institutionId,
      departmentId,
      academicProgramId,
      regulationId,
      academicYearId,
      semesterId,
      rollNumber,
      consentAccepted: consent,
    });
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
      const response = await fetch("/api/v1/auth/register-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(parsed.data),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not complete student registration.");
      }
      router.push(payload.data?.nextPath || "/student/dashboard");
      router.refresh();
    } catch (err) {
      setMessage(err.message || "Could not complete student registration.");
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
        <p className="text-sm text-slate-600">
          Signed in as <strong className="text-primary">{defaultEmail}</strong>
        </p>
      </div>

      <div>
        <label htmlFor="onboarding-full-name" className={labelClass}>
          Full name
        </label>
        <input
          id="onboarding-full-name"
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

      <CatalogNotice loading={loading} error={error} empty={catalogEmpty} />

      <AcademicSelect
        id="onboarding-institution"
        label="Institution"
        value={institutionId}
        onChange={(value) => {
          setInstitutionId(value);
          setDepartmentId("");
          setAcademicProgramId("");
          setRegulationId("");
          setAcademicYearId("");
          setSemesterId("");
        }}
        options={options.institutions}
        fieldError={fieldErrors.institutionId}
      />

      <AcademicSelect
        id="onboarding-department"
        label="Department"
        value={departmentId}
        onChange={setDepartmentId}
        options={options.departments}
        fieldError={fieldErrors.departmentId}
        disabled={!institutionId}
      />

      <AcademicSelect
        id="onboarding-program"
        label="Academic programme"
        value={academicProgramId}
        onChange={(value) => {
          setAcademicProgramId(value);
          setRegulationId("");
          setAcademicYearId("");
          setSemesterId("");
        }}
        options={options.programs}
        fieldError={fieldErrors.academicProgramId}
        disabled={!institutionId}
      />

      <AcademicSelect
        id="onboarding-regulation"
        label="Regulation (required)"
        value={regulationId}
        onChange={setRegulationId}
        options={options.regulations}
        fieldError={fieldErrors.regulationId}
        disabled={!academicProgramId}
      />

      <AcademicSelect
        id="onboarding-year"
        label="B.Tech year"
        value={academicYearId}
        onChange={(value) => {
          setAcademicYearId(value);
          setSemesterId("");
        }}
        options={options.years}
        fieldError={fieldErrors.academicYearId}
        disabled={!academicProgramId}
      />

      <AcademicSelect
        id="onboarding-semester"
        label="Semester"
        value={semesterId}
        onChange={setSemesterId}
        options={options.semesters}
        fieldError={fieldErrors.semesterId}
        disabled={!academicYearId}
      />

      <div>
        <label htmlFor="onboarding-roll" className={labelClass}>
          Roll number (optional)
        </label>
        <input
          id="onboarding-roll"
          name="rollNumber"
          type="text"
          value={rollNumber}
          onChange={(event) => setRollNumber(event.target.value)}
          className={inputClass}
        />
        {fieldErrors.rollNumber ? (
          <p className={errorTextClass}>{fieldErrors.rollNumber}</p>
        ) : null}
      </div>

      <div className="flex items-start gap-2.5">
        <input
          id="onboarding-consent"
          name="consentAccepted"
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary"
        />
        <label htmlFor="onboarding-consent" className="text-sm leading-relaxed text-slate-600">
          I confirm that the academic details above are correct and consent to their use for
          EduSpark study features.
        </label>
      </div>
      {fieldErrors.consentAccepted ? (
        <p className={errorTextClass}>{fieldErrors.consentAccepted}</p>
      ) : null}

      <SubmitButton
        busy={submitting}
        idleLabel="Complete student profile"
        busyLabel="Saving profile..."
      />
    </form>
  );
}
