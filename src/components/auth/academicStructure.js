"use client";

import { useCallback, useEffect, useState } from "react";
import { buttonClass, errorTextClass, inputClass, labelClass } from "@/components/auth/formFieldStyles";

const DEFAULT_PLACEHOLDER = "Select an option";

/**
 * Loads the active academic structure for registration and faculty request forms.
 * Shows an honest empty state when no catalog is configured or available.
 */
export function useAcademicStructure() {
  const [structure, setStructure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCounter, setReloadCounter] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadCounter((value) => value + 1);
  }, []);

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
        if (active) {
          setStructure(payload.data);
          setError("");
        }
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
  }, [reloadCounter]);

  return { structure, loading, error, reload };
}

export function AcademicSelect({
  id,
  label,
  value,
  onChange,
  options,
  fieldError,
  disabled,
  loading = false,
  placeholder = DEFAULT_PLACEHOLDER,
  emptyOptionLabel = "No options configured by administrator",
  helperText = "",
}) {
  const hasOptions = Array.isArray(options) && options.length > 0;
  const resolvedPlaceholder = loading
    ? "Loading options..."
    : disabled
      ? placeholder
      : hasOptions
        ? placeholder
        : emptyOptionLabel;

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
        className={`${inputClass} disabled:cursor-not-allowed disabled:bg-surface disabled:text-slate-500`}
        disabled={loading || disabled || !hasOptions}
        aria-invalid={Boolean(fieldError)}
      >
        <option value="">{resolvedPlaceholder}</option>
        {(options || []).map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {helperText ? <p className="mt-1.5 text-xs text-slate-600">{helperText}</p> : null}
      {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
    </div>
  );
}

export function CatalogNotice({ loading, error, empty, onRetry }) {
  if (loading) {
    return (
      <p role="status" className="text-sm text-slate-600">
        Loading academic catalog...
      </p>
    );
  }
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
      >
        <span>{error} Please try again or contact an administrator.</span>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-amber-300 bg-background px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Retry
          </button>
        ) : null}
      </div>
    );
  }
  if (empty) {
    return (
      <div
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
      >
        No active academic catalog is available yet. Ask an administrator to configure
        institutions, departments, programmes, years and semesters.
      </div>
    );
  }
  return null;
}

export function SubmitButton({ busy, idleLabel, busyLabel, disabled = false }) {
  return (
    <button type="submit" disabled={busy || disabled} className={buttonClass}>
      {busy ? busyLabel : idleLabel}
    </button>
  );
}
