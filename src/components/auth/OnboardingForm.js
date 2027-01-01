"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { studentRegistrationSchema } from "@/lib/validation/authSchemas";
import { clearHeaderSessionCache } from "@/lib/auth/sessionHeaderCache";
import { errorTextClass, inputClass, labelClass } from "@/components/auth/formFieldStyles";
import {
  AcademicSelect,
  CatalogNotice,
  SubmitButton,
  useAcademicStructure,
} from "@/components/auth/academicStructure";

const FIELD_LABELS = {
  fullName: "Full name",
  institutionId: "Institution",
  departmentId: "Department",
  academicProgramId: "Academic programme",
  regulationId: "Regulation",
  academicYearId: "Academic year",
  semesterId: "Semester",
  rollNumber: "Roll number",
  consentAccepted: "Consent",
};

export default function OnboardingForm({ defaultEmail }) {
  const router = useRouter();
  const { structure, loading, error, reload } = useAcademicStructure();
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
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const options = useMemo(() => {
    const s = structure || {};
    return {
      institutions: (s.institutions || []).map((row) => ({
        id: row.id,
        label: `${row.code} · ${row.name}`,
      })),
      departments: institutionId
        ? (s.departments || [])
            .filter((row) => row.institution_id === institutionId)
            .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` }))
        : [],
      programs:
        institutionId && departmentId
          ? (s.academicPrograms || [])
              .filter((row) => row.institution_id === institutionId)
              .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` }))
          : [],
      regulations:
        institutionId && academicProgramId
          ? (s.regulations || [])
              .filter(
                (row) =>
                  row.institution_id === institutionId &&
                  row.academic_program_id === academicProgramId
              )
              .map((row) => ({ id: row.id, label: `${row.code} · ${row.name}` }))
          : [],
      years: academicProgramId
        ? (s.academicYears || [])
            .filter((row) => row.academic_program_id === academicProgramId)
            .map((row) => ({ id: row.id, label: `${row.label} (Year ${row.year_number})` }))
        : [],
      semesters: academicYearId
        ? (s.semesters || [])
            .filter((row) => row.academic_year_id === academicYearId)
            .map((row) => ({
              id: row.id,
              label: `${row.label} (Semester ${row.semester_number})`,
            }))
        : [],
    };
  }, [structure, institutionId, departmentId, academicProgramId, academicYearId]);

  const hasRegulationsForProgram =
    Boolean(academicProgramId) && options.regulations.length > 0;

  const catalogEmpty =
    !loading &&
    !error &&
    Boolean(structure) &&
    ((structure.institutions || []).length === 0 ||
      (structure.departments || []).length === 0 ||
      (structure.academicPrograms || []).length === 0 ||
      (structure.academicYears || []).length === 0 ||
      (structure.semesters || []).length === 0);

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

  function validateSingleField(field, value) {
    if (!submitted) return;
    if (field === "fullName") {
      if (!String(value || "").trim()) {
        setFieldErrors((prev) => ({ ...prev, fullName: "Full name is required." }));
      } else {
        clearErrors("fullName");
      }
      return;
    }
    if (field === "consentAccepted") {
      if (!value) {
        setFieldErrors((prev) => ({
          ...prev,
          consentAccepted: "Consent is required to create a student profile.",
        }));
      } else {
        clearErrors("consentAccepted");
      }
      return;
    }
    if (field === "regulationId" && !hasRegulationsForProgram) {
      clearErrors("regulationId");
      return;
    }
    if (!value) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: `${FIELD_LABELS[field] || "Field"} is required.`,
      }));
    } else {
      clearErrors(field);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    setMessage("");
    setFieldErrors({});

    const parsed = studentRegistrationSchema.safeParse({
      fullName,
      institutionId,
      departmentId,
      academicProgramId,
      regulationId: regulationId || null,
      academicYearId,
      semesterId,
      rollNumber,
      consentAccepted: consent,
    });

    const errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (!errors[key]) errors[key] = issue.message;
      }
    }
    if (hasRegulationsForProgram && !regulationId && !errors.regulationId) {
      errors.regulationId = "Regulation is required.";
    }

    if (Object.keys(errors).length > 0) {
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
        if (Array.isArray(payload?.error?.details)) {
          const serverFieldErrors = {};
          for (const detail of payload.error.details) {
            if (detail?.field && detail?.message && !serverFieldErrors[detail.field]) {
              serverFieldErrors[detail.field] = detail.message;
            }
          }
          if (Object.keys(serverFieldErrors).length > 0) {
            setFieldErrors(serverFieldErrors);
          }
        }
        throw new Error(payload?.error?.message || "Could not complete student registration.");
      }
      clearHeaderSessionCache();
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
          onChange={(event) => {
            setFullName(event.target.value);
            clearErrors("fullName");
          }}
          onBlur={(event) => validateSingleField("fullName", event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(fieldErrors.fullName)}
        />
        {fieldErrors.fullName ? <p className={errorTextClass}>{fieldErrors.fullName}</p> : null}
      </div>

      <CatalogNotice loading={loading} error={error} empty={catalogEmpty} onRetry={reload} />

      <AcademicSelect
        id="onboarding-institution"
        label="Institution"
        value={institutionId}
        loading={loading}
        placeholder="Select institution"
        emptyOptionLabel="No active institutions configured"
        onChange={(value) => {
          setInstitutionId(value);
          setDepartmentId("");
          setAcademicProgramId("");
          setRegulationId("");
          setAcademicYearId("");
          setSemesterId("");
          clearErrors(
            "institutionId",
            "departmentId",
            "academicProgramId",
            "regulationId",
            "academicYearId",
            "semesterId"
          );
        }}
        options={options.institutions}
        fieldError={fieldErrors.institutionId}
      />

      <AcademicSelect
        id="onboarding-department"
        label="Department"
        value={departmentId}
        loading={loading}
        placeholder={institutionId ? "Select department" : "Select an institution first"}
        emptyOptionLabel="No active departments configured for this institution"
        onChange={(value) => {
          setDepartmentId(value);
          setAcademicProgramId("");
          setRegulationId("");
          setAcademicYearId("");
          setSemesterId("");
          clearErrors(
            "departmentId",
            "academicProgramId",
            "regulationId",
            "academicYearId",
            "semesterId"
          );
        }}
        options={options.departments}
        fieldError={fieldErrors.departmentId}
        disabled={!institutionId}
      />

      <AcademicSelect
        id="onboarding-program"
        label="Academic programme"
        value={academicProgramId}
        loading={loading}
        placeholder={departmentId ? "Select academic programme" : "Select a department first"}
        emptyOptionLabel="No active programmes configured for this institution"
        onChange={(value) => {
          setAcademicProgramId(value);
          setRegulationId("");
          setAcademicYearId("");
          setSemesterId("");
          clearErrors("academicProgramId", "regulationId", "academicYearId", "semesterId");
        }}
        options={options.programs}
        fieldError={fieldErrors.academicProgramId}
        disabled={!institutionId || !departmentId}
      />

      <AcademicSelect
        id="onboarding-regulation"
        label={
          hasRegulationsForProgram
            ? "Regulation"
            : "Regulation (optional — not yet configured)"
        }
        value={regulationId}
        loading={loading}
        placeholder={
          !academicProgramId
            ? "Select an academic programme first"
            : hasRegulationsForProgram
              ? "Select regulation"
              : "Awaiting administrator configuration"
        }
        emptyOptionLabel="No regulations configured yet"
        helperText={
          academicProgramId && !hasRegulationsForProgram
            ? "Official regulations have not been added by an administrator yet. You may continue selecting your B.Tech year and semester."
            : ""
        }
        onChange={(value) => {
          setRegulationId(value);
          setAcademicYearId("");
          setSemesterId("");
          clearErrors("regulationId", "academicYearId", "semesterId");
        }}
        options={options.regulations}
        fieldError={fieldErrors.regulationId}
        disabled={!academicProgramId || !hasRegulationsForProgram}
      />

      <AcademicSelect
        id="onboarding-year"
        label="B.Tech year"
        value={academicYearId}
        loading={loading}
        placeholder={
          !academicProgramId
            ? "Select an academic programme first"
            : hasRegulationsForProgram && !regulationId
              ? "Select a regulation first"
              : "Select B.Tech year"
        }
        emptyOptionLabel="No academic years configured for this programme"
        onChange={(value) => {
          setAcademicYearId(value);
          setSemesterId("");
          clearErrors("academicYearId", "semesterId");
        }}
        options={options.years}
        fieldError={fieldErrors.academicYearId}
        disabled={!academicProgramId || (hasRegulationsForProgram && !regulationId)}
      />

      <AcademicSelect
        id="onboarding-semester"
        label="Semester"
        value={semesterId}
        loading={loading}
        placeholder={academicYearId ? "Select semester" : "Select a B.Tech year first"}
        emptyOptionLabel="No semesters configured for this year"
        onChange={(value) => {
          setSemesterId(value);
          clearErrors("semesterId");
        }}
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
          onChange={(event) => {
            setRollNumber(event.target.value);
            clearErrors("rollNumber");
          }}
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
          onChange={(event) => {
            setConsent(event.target.checked);
            clearErrors("consentAccepted");
          }}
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
        disabled={loading || catalogEmpty}
        idleLabel="Complete student profile"
        busyLabel="Saving profile..."
      />
    </form>
  );
}
