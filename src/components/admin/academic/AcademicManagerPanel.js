"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ACADEMIC_ENTITY_CONFIGS,
  ACADEMIC_OPTION_LABELS,
} from "@/components/admin/academic/academicEntityConfigs";
import {
  errorTextClass,
  inputClass,
  labelClass,
} from "@/components/auth/formFieldStyles";

const DEFAULT_OPTIONS = {
  institutions: [],
  departments: [],
  academicPrograms: [],
  regulations: [],
  academicYears: [],
  semesters: [],
  subjects: [],
  subjectOfferings: [],
  syllabusUnits: [],
};

function humanizeKey(key) {
  return String(key)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (character) => character.toUpperCase());
}

function describeRow(item) {
  if (!item) return "";
  return item.subjectCode || item.code || item.title || item.label || item.name || "record";
}

function buildQueryString(endpoint, query) {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("pageSize", "10");
  if (query.q) params.set("q", query.q);
  for (const [key, value] of Object.entries(query.filters || {})) {
    if (value !== "" && value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }
  return `${endpoint}?${params.toString()}`;
}

async function parseApiResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const error = new Error(payload?.error?.message || "The request could not be completed.");
    error.details = Array.isArray(payload?.error?.details) ? payload.error.details : [];
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function fetchJson(url, options) {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "same-origin",
    ...options,
  });
  return parseApiResponse(response);
}

function getSelectOptions(field, values, options) {
  let list = options[field.optionsSource] || DEFAULT_OPTIONS[field.optionsSource] || [];
  if (Array.isArray(field.filterBy)) {
    for (const rule of field.filterBy) {
      const selected = values[rule.field];
      if (selected) {
        list = list.filter(
          (row) => String(row[rule.optionField] ?? "") === String(selected)
        );
      }
    }
  }
  return list;
}

function emptyFormValues(fields) {
  const values = {};
  for (const field of fields) {
    values[field.name] = field.type === "checkbox" ? false : "";
  }
  return values;
}

function formValuesFromRow(fields, row) {
  const values = {};
  for (const field of fields) {
    const value = row?.[field.name];
    if (field.type === "checkbox") {
      values[field.name] = value === true;
    } else if (value === null || value === undefined) {
      values[field.name] = "";
    } else {
      values[field.name] = String(value);
    }
  }
  return values;
}

function buildPayload(fields, values) {
  const payload = {};
  const errors = {};

  for (const field of fields) {
    const raw = values[field.name];
    if (field.type === "checkbox") {
      payload[field.name] = Boolean(raw);
      continue;
    }

    if (field.type === "number") {
      const text = String(raw ?? "").trim();
      if (text === "") {
        if (field.required) errors[field.name] = `${field.label} is required.`;
        continue;
      }
      const number = Number(text);
      if (!Number.isFinite(number) || !Number.isInteger(number) && field.step !== "0.1") {
        errors[field.name] = `${field.label} must be a whole number.`;
        continue;
      }
      if (!Number.isFinite(number)) {
        errors[field.name] = `${field.label} must be a number.`;
        continue;
      }
      if (field.min !== undefined && number < field.min) {
        errors[field.name] = `${field.label} must be at least ${field.min}.`;
        continue;
      }
      if (field.max !== undefined && number > field.max) {
        errors[field.name] = `${field.label} must be at most ${field.max}.`;
        continue;
      }
      payload[field.name] = number;
      continue;
    }

    const text = String(raw ?? "").trim();
    if (text === "") {
      if (field.required) {
        errors[field.name] = `${field.label} is required.`;
      } else if (field.nullable) {
        payload[field.name] = null;
      }
      continue;
    }
    payload[field.name] = text;
  }

  return { payload, errors };
}

function formatDetailValue(key, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") {
    if (key === "isActive") return value ? "Active" : "Inactive";
    if (key === "isElective") return value ? "Yes" : "No";
    return value ? "Yes" : "No";
  }
  if (typeof value === "object") {
    if (Array.isArray(value)) return `${value.length} item(s)`;
    return Object.entries(value)
      .map(([nestedKey, nestedValue]) => `${humanizeKey(nestedKey)}: ${nestedValue ?? "—"}`)
      .join(", ");
  }
  return String(value);
}

export default function AcademicManagerPanel({ entityKey }) {
  const config = ACADEMIC_ENTITY_CONFIGS[entityKey];
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [optionsVersion, setOptionsVersion] = useState(0);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [draftSearch, setDraftSearch] = useState("");
  const [draftFilters, setDraftFilters] = useState({});
  const [query, setQuery] = useState({ page: 1, q: "", filters: {} });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState(() =>
    config ? emptyFormValues(config.fields) : {}
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [detailItem, setDetailItem] = useState(null);
  const [detailBusyId, setDetailBusyId] = useState(null);
  const formRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    fetchJson("/api/v1/admin/academics/options")
      .then((payload) => {
        if (ignore) return;
        setOptions((previous) => ({ ...previous, ...(payload.data || {}) }));
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message || "Could not load academic relation options.");
      });
    return () => {
      ignore = true;
    };
  }, [optionsVersion]);

  useEffect(() => {
    if (!config) return undefined;
    let ignore = false;
    const url = buildQueryString(config.endpoint, query);
    fetchJson(url)
      .then((payload) => {
        if (ignore) return;
        setRows(payload.data?.items || []);
        setMeta(
          payload.meta || {
            page: query.page,
            pageSize: 10,
            total: 0,
            totalPages: 0,
          }
        );
        setError("");
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message || "Could not load academic records.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [config, query, refreshVersion]);

  useEffect(() => {
    if (!config) return undefined;
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    };
    const timer = window.setInterval(poll, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") poll();
    };
    const onFocus = () => poll();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [config]);

  const hasActiveQuery = useMemo(() => {
    return Boolean(
      query.q || Object.values(query.filters || {}).some((value) => value !== "" && value !== undefined)
    );
  }, [query]);

  if (!config) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
        Unknown academic management section.
      </div>
    );
  }

  function reloadList() {
    setLoading(true);
    setRefreshVersion((value) => value + 1);
  }

  function handleFilterSubmit(event) {
    event.preventDefault();
    const cleanedFilters = {};
    for (const [key, value] of Object.entries(draftFilters)) {
      if (value !== "") cleanedFilters[key] = value;
    }
    setLoading(true);
    setError("");
    setQuery({ page: 1, q: draftSearch.trim(), filters: cleanedFilters });
  }

  function handleClearFilters() {
    setDraftSearch("");
    setDraftFilters({});
    setLoading(true);
    setError("");
    setQuery({ page: 1, q: "", filters: {} });
  }

  function changePage(nextPage) {
    if (nextPage < 1 || (meta.totalPages > 0 && nextPage > meta.totalPages)) return;
    setLoading(true);
    setQuery((previous) => ({ ...previous, page: nextPage }));
  }

  function openCreateForm() {
    setEditing(null);
    setFormValues(emptyFormValues(config.fields));
    setFieldErrors({});
    setFormError("");
    setMessage("");
    setDetailItem(null);
    setFormOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function openEditForm(row) {
    setEditing(row);
    setFormValues(formValuesFromRow(config.fields, row));
    setFieldErrors({});
    setFormError("");
    setMessage("");
    setDetailItem(null);
    setFormOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function closeForm() {
    if (busy) return;
    setFormOpen(false);
    setEditing(null);
    setFieldErrors({});
    setFormError("");
  }

  function handleFieldChange(field, value) {
    setFormValues((previous) => {
      const next = { ...previous, [field.name]: value };
      const sources = new Set([field.name]);
      let added = true;
      while (added) {
        added = false;
        for (const candidate of config.fields) {
          if (sources.has(candidate.name)) continue;
          if (
            Array.isArray(candidate.filterBy) &&
            candidate.filterBy.some((rule) => sources.has(rule.field))
          ) {
            sources.add(candidate.name);
            next[candidate.name] = "";
            added = true;
          }
        }
      }
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setMessage("");
    const { payload, errors } = buildPayload(config.fields, formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please correct the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setBusy(true);
    const isEdit = Boolean(editing);
    const url = isEdit ? `${config.endpoint}/${editing.id}` : config.endpoint;
    try {
      const result = await fetchJson(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const item = result.data?.item;
      setMessage(
        isEdit
          ? `Updated ${config.entityLabel} "${describeRow(item)}".`
          : `Created ${config.entityLabel} "${describeRow(item)}".`
      );
      setFormOpen(false);
      setEditing(null);
      setOptionsVersion((value) => value + 1);
      reloadList();
    } catch (err) {
      const nextFieldErrors = {};
      for (const detail of err.details || []) {
        if (detail.field && config.fields.some((field) => field.name === detail.field)) {
          nextFieldErrors[detail.field] = detail.message;
        }
      }
      setFieldErrors(nextFieldErrors);
      setFormError(err.message || "Could not save the academic record.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(row) {
    const nextActive = !row.isActive;
    const actionLabel = nextActive ? "Activate" : "Deactivate";
    if (
      !window.confirm(
        `${actionLabel} ${config.entityLabel} "${describeRow(row)}"? This changes whether it is available for new academic configuration.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setError("");
    setMessage("");
    try {
      const result = await fetchJson(`${config.endpoint}/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const item = result.data?.item;
      setMessage(
        `${nextActive ? "Activated" : "Deactivated"} ${config.entityLabel} "${describeRow(item)}".`
      );
      setOptionsVersion((value) => value + 1);
      reloadList();
    } catch (err) {
      setError(err.message || "Could not change the status.");
    } finally {
      setBusyId(null);
    }
  }

  async function viewDetail(row) {
    setDetailBusyId(row.id);
    setError("");
    try {
      const result = await fetchJson(`${config.endpoint}/${row.id}`);
      setDetailItem(result.data?.item || null);
      setFormOpen(false);
      setEditing(null);
    } catch (err) {
      setError(err.message || "Could not load the record details.");
    } finally {
      setDetailBusyId(null);
    }
  }

  function detailLabel(key) {
    const field = config.fields.find((item) => item.name === key);
    if (field) return field.label;
    const column = config.columns.find((item) => item.key === key);
    if (column) return column.label;
    if (key === "id") return "Record ID";
    return humanizeKey(key);
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleFilterSubmit}
        className="rounded-xl border border-border-subtle bg-background p-4"
      >
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor={`${config.key}-search`} className={labelClass}>
              Search
            </label>
            <input
              id={`${config.key}-search`}
              type="search"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder={config.searchPlaceholder}
              className={inputClass}
            />
          </div>
          {config.filters.map((filter) => (
            <div key={filter.name}>
              <label htmlFor={`${config.key}-filter-${filter.name}`} className={labelClass}>
                {filter.label}
              </label>
              <select
                id={`${config.key}-filter-${filter.name}`}
                value={draftFilters[filter.name] || ""}
                onChange={(event) =>
                  setDraftFilters((previous) => ({
                    ...previous,
                    [filter.name]: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">
                  {filter.type === "status" ? "All statuses" : `All ${filter.label.toLowerCase()}`}
                </option>
                {filter.type === "status" ? (
                  <>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </>
                ) : (
                  getSelectOptions(filter, {}, options).map((option) => (
                    <option key={option.id} value={option.id}>
                      {(ACADEMIC_OPTION_LABELS[filter.optionsSource] || ((row) => row.id))(option)}
                    </option>
                  ))
                )}
              </select>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            Apply filters
          </button>
          <button
            type="button"
            onClick={handleClearFilters}
            disabled={loading}
            className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 disabled:opacity-60"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            New {config.entityLabel}
          </button>
        </div>
      </form>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}
      {message ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
        >
          {message}
        </div>
      ) : null}

      {formOpen ? (
        <section
          ref={formRef}
          aria-label={editing ? `Edit ${config.entityLabel}` : `Create ${config.entityLabel}`}
          className="rounded-xl border border-border-subtle bg-background p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-primary">
                {editing ? `Edit ${config.entityLabel}` : `Create ${config.entityLabel}`}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                All fields are checked again on the server, including linked academic records.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              disabled={busy}
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
            >
              Cancel
            </button>
          </div>

          {formError ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              {config.fields.map((field) => {
                const fieldId = `${config.key}-field-${field.name}`;
                const fieldError = fieldErrors[field.name];
                if (field.type === "checkbox") {
                  return (
                    <div key={field.name} className="sm:col-span-2">
                      <label htmlFor={fieldId} className="flex items-center gap-2 text-sm font-medium text-primary">
                        <input
                          id={fieldId}
                          type="checkbox"
                          checked={Boolean(formValues[field.name])}
                          onChange={(event) => handleFieldChange(field, event.target.checked)}
                          className="h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary"
                        />
                        {field.label}
                      </label>
                      {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
                    </div>
                  );
                }

                if (field.type === "select") {
                  const selectOptions = getSelectOptions(field, formValues, options);
                  return (
                    <div key={field.name}>
                      <label htmlFor={fieldId} className={labelClass}>
                        {field.label}
                        {field.required ? <span aria-hidden="true"> *</span> : null}
                      </label>
                      <select
                        id={fieldId}
                        value={formValues[field.name] ?? ""}
                        onChange={(event) => handleFieldChange(field, event.target.value)}
                        className={inputClass}
                        aria-invalid={Boolean(fieldError)}
                        required={field.required}
                      >
                        <option value="">
                          {selectOptions.length === 0
                            ? "No matching options available"
                            : `Select ${field.label.toLowerCase()}`}
                        </option>
                        {selectOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {(ACADEMIC_OPTION_LABELS[field.optionsSource] || ((row) => row.id))(option)}
                          </option>
                        ))}
                      </select>
                      {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
                    </div>
                  );
                }

                if (field.type === "textarea") {
                  return (
                    <div key={field.name} className="sm:col-span-2">
                      <label htmlFor={fieldId} className={labelClass}>
                        {field.label}
                      </label>
                      <textarea
                        id={fieldId}
                        rows={3}
                        value={formValues[field.name] ?? ""}
                        onChange={(event) => handleFieldChange(field, event.target.value)}
                        className={inputClass}
                        aria-invalid={Boolean(fieldError)}
                      />
                      {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
                    </div>
                  );
                }

                return (
                  <div key={field.name}>
                    <label htmlFor={fieldId} className={labelClass}>
                      {field.label}
                      {field.required ? <span aria-hidden="true"> *</span> : null}
                    </label>
                    <input
                      id={fieldId}
                      type={field.type === "number" ? "number" : "text"}
                      value={formValues[field.name] ?? ""}
                      onChange={(event) => handleFieldChange(field, event.target.value)}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      className={inputClass}
                      aria-invalid={Boolean(fieldError)}
                      required={field.required}
                    />
                    {fieldError ? <p className={errorTextClass}>{fieldError}</p> : null}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {busy ? "Saving..." : editing ? "Save changes" : `Create ${config.entityLabel}`}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={busy}
                className="rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {detailItem ? (
        <section className="rounded-xl border border-accent/30 bg-background p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-primary">
                {humanizeKey(config.entityLabel)} details
              </h2>
              <p className="text-sm text-slate-600">{describeRow(detailItem)}</p>
            </div>
            <button
              type="button"
              onClick={() => setDetailItem(null)}
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm font-semibold text-primary hover:border-accent/40"
            >
              Close details
            </button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {Object.entries(detailItem).map(([key, value]) => (
              <div key={key} className="rounded-lg bg-surface px-3 py-2">
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {detailLabel(key)}
                </dt>
                <dd className="mt-1 break-words text-foreground">
                  {formatDetailValue(key, value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-border-subtle bg-background">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface px-4 py-3">
          <h2 className="text-sm font-bold text-primary">
            {humanizeKey(config.pluralLabel)} ({meta.total})
          </h2>
          {loading ? <span className="text-xs text-slate-500">Loading...</span> : null}
        </div>

        {loading && rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-slate-600">
            Loading {config.pluralLabel}...
          </p>
        ) : rows.length === 0 ? (
          <div className="px-4 py-8">
            {hasActiveQuery ? (
              <>
                <p className="text-sm text-slate-600">
                  No {config.pluralLabel} match the current search or filters.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-3 rounded-lg border border-border-subtle px-3 py-1.5 text-sm font-semibold text-primary hover:border-accent/40"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600">
                  No {config.pluralLabel} have been configured yet. This is an empty catalog
                  view, not placeholder data.
                </p>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  Create the first {config.entityLabel}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-subtle text-left text-sm">
              <thead className="bg-surface text-xs tracking-wide text-slate-600 uppercase">
                <tr>
                  {config.columns.map((column) => (
                    <th key={column.key} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
                      {column.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {rows.map((row) => (
                  <tr key={row.id} className="align-top">
                    {config.columns.map((column) => {
                      const value = row[column.key];
                      if (column.key === "isActive") {
                        return (
                          <td key={column.key} className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={
                                value
                                  ? "inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                                  : "inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                              }
                            >
                              {value ? "Active" : "Inactive"}
                            </span>
                          </td>
                        );
                      }
                      const rendered = column.format ? column.format(row) : value ?? "—";
                      return (
                        <td key={column.key} className="max-w-[280px] px-4 py-3 break-words text-slate-700">
                          {String(rendered ?? "—")}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => viewDetail(row)}
                          disabled={detailBusyId === row.id}
                          className="rounded-md border border-border-subtle px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
                        >
                          {detailBusyId === row.id ? "Loading..." : "View"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(row)}
                          className="rounded-md border border-border-subtle px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40"
                        >
                          Edit
                        </button>
                        {config.canToggleStatus ? (
                          <button
                            type="button"
                            onClick={() => toggleStatus(row)}
                            disabled={busyId === row.id}
                            className={
                              row.isActive
                                ? "rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                                : "rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                            }
                          >
                            {busyId === row.id
                              ? "Saving..."
                              : row.isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-4 py-3 text-sm text-slate-600">
          <span>
            Page {meta.page} of {Math.max(meta.totalPages, 1)} · {meta.total} total
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => changePage(meta.page - 1)}
              disabled={loading || meta.page <= 1}
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => changePage(meta.page + 1)}
              disabled={loading || meta.page >= meta.totalPages}
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

