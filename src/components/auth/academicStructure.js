"use client";

import { useEffect, useState } from "react";
import { buttonClass, errorTextClass, inputClass, labelClass } from "@/components/auth/formFieldStyles";

const SELECT_PLACEHOLDER = "Select an option";

/**
 * Loads the active academic structure for registration and faculty request forms.
 * Shows an honest empty state when no catalog is configured or available.
 */
export function useAcademicStructure() {
  const [structure, setStructure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/v1/academics/structure", {
          cache: "no-store",
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.success) {
          throw new Error(
            payload?.error?.message || "Academic catalog is not available yet."
          );
        }
        if (active) setStructure(payload.data);
      } catch (err) {
        if (active) setError(err.message || "Academic catalog is not available yet.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return { structure, loading, error };
}

export function AcademicSelect({
  id,
  label,
  value,
  onChange,
  options,
  fieldError,
  disabled,
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
        disabled={disabled || !options || options.length === 0}
        aria-invalid={Boolean(fieldError)}
      >
        <option value="">{SELECT_PLACEHOLDER}</option>
        {(options || []).map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
    </div>
  );
}

export function CatalogNotice({ loading, error, empty }) {
  if (loading) {
    return <p className="text-sm text-slate-600">Loading academic catalog...</p>;
  }
  if (error) {
    return (
      <div
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
      >
        {error} Academic options are managed by administrators and are not seeded yet.
      </div>
    );
  }
  if (empty) {
    return (
      <div
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
      >
        No active academic catalog is available yet. Ask an administrator to add
        institutions, departments, programmes, regulations, years and semesters.
      </div>
    );
  }
  return null;
}

export function SubmitButton({ busy, idleLabel, busyLabel }) {
  return (
    <button type="submit" disabled={busy} className={buttonClass}>
      {busy ? busyLabel : idleLabel}
    </button>
  );
}
