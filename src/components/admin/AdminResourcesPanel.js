"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AcademicResourceUploadForm from "@/components/content/AcademicResourceUploadForm";
import ResourceDownloadButton from "@/components/student/ResourceDownloadButton";
import {
  PUBLICATION_STATUS_BADGE_CLASSES,
  RESOURCE_CATEGORIES,
  formatFileSize,
  getPublicationStatusLabel,
  getResourceCategoryLabel,
  getSourceOriginLabel,
} from "@/lib/content/resourceCategories";

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function formatResourcePath(item) {
  const offering = first(item.subject_offerings);
  const subject = first(offering?.subjects);
  const dept = first(offering?.departments);
  const reg = first(offering?.regulations);
  const year = first(offering?.academic_years);
  const sem = first(offering?.semesters);
  const unit = first(item.syllabus_units);
  const topic = first(item.topics);
  return [
    dept?.code,
    reg?.code,
    year?.year_number ? `Year ${year.year_number}` : null,
    sem?.semester_number ? `Sem ${sem.semester_number}` : null,
    subject ? `${subject.subject_code} · ${subject.name}` : null,
    unit ? `Unit ${unit.unit_number}` : null,
    topic ? topic.title : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function AdminResourcesPanel() {
  const [items, setItems] = useState([]);
  const [catalog, setCatalog] = useState({ offerings: [], unitsByOffering: {}, topicsByUnit: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [resResponse, catalogResponse] = await Promise.all([
        fetch("/api/v1/content/resources", { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/v1/academics/catalog", { cache: "no-store", credentials: "same-origin" }),
      ]);
      const [resPayload, catalogPayload] = await Promise.all([
        resResponse.json().catch(() => null),
        catalogResponse.json().catch(() => null),
      ]);
      if (!resResponse.ok || !resPayload?.success) {
        throw new Error(resPayload?.error?.message || "Could not load resources.");
      }
      setItems(resPayload.data?.items || []);
      if (catalogResponse.ok && catalogPayload?.success && catalogPayload?.data) {
        setCatalog({
          offerings: catalogPayload.data.offerings || [],
          unitsByOffering: catalogPayload.data.unitsByOffering || {},
          topicsByUnit: catalogPayload.data.topicsByUnit || {},
        });
      }
    } catch (err) {
      setError(err.message || "Could not load resources.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await Promise.resolve();
      load();
    })();
  }, [load]);

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      void load();
    };
    const timer = window.setInterval(poll, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onFocus = () => void load();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter && item.publication_status !== statusFilter) return false;
      if (categoryFilter && item.resource_type !== categoryFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description || ""} ${formatResourcePath(item)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, search]);

  async function updateStatus(item, nextStatus) {
    setBusyId(item.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/v1/content/resources/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ publicationStatus: nextStatus }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not update resource status.");
      }
      setMessage(`Updated "${item.title}" to ${getPublicationStatusLabel(nextStatus)}.`);
      await load();
    } catch (err) {
      setError(err.message || "Could not update resource status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {message ? (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      {!loading ? (
        <AcademicResourceUploadForm
          mode="admin"
          offerings={catalog.offerings}
          unitsByOffering={catalog.unitsByOffering}
          topicsByUnit={catalog.topicsByUnit}
          onSubmitted={load}
        />
      ) : (
        <p className="text-sm text-slate-600">Loading academic catalog...</p>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-primary">All academic resources</h2>
          <span className="text-xs font-medium text-slate-500">
            {filteredItems.length} shown
          </span>
        </div>

        <div className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or subject..."
            className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground"
          />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">All statuses</option>
            <option value="approved">Approved / Published</option>
            <option value="pending_review">Pending Review</option>
            <option value="draft">Draft / Changes Requested</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">All categories</option>
            {RESOURCE_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-slate-600">Loading resources...</p>
        ) : filteredItems.length === 0 ? (
          <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
            No academic resources match the selected filters.
          </p>
        ) : (
          <ul className="space-y-3">
            {filteredItems.map((item) => {
              const file = (item.resource_files || [])[0] || null;
              const author = first(item.profiles);
              const badgeClass =
                PUBLICATION_STATUS_BADGE_CLASSES[item.publication_status] ||
                "border-border-subtle bg-surface text-slate-700";

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-border-subtle bg-background p-4 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-primary">{item.title}</p>
                      <p className="text-xs text-slate-600">
                        {getResourceCategoryLabel(item.resource_type)} ·{" "}
                        {getSourceOriginLabel(item.source_origin)}
                        {item.academic_year_label ? ` · ${item.academic_year_label}` : ""}
                      </p>
                      <p className="text-xs text-slate-500">{formatResourcePath(item)}</p>
                      <p className="text-xs text-slate-500">
                        Uploaded by: {author?.full_name || "Authorized user"}
                        {file ? ` · ${file.original_filename} (${formatFileSize(file.file_size_bytes)})` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                        {getPublicationStatusLabel(item.publication_status)}
                      </span>
                      {file ? <ResourceDownloadButton resourceId={item.id} label="Preview file" /> : null}
                      {item.publication_status !== "approved" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => updateStatus(item, "approved")}
                          className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => updateStatus(item, "archived")}
                          className="rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-400 disabled:opacity-60"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
