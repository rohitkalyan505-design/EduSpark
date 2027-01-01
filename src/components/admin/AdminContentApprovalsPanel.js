"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ResourceDownloadButton from "@/components/student/ResourceDownloadButton";
import {
  PUBLICATION_STATUS_BADGE_CLASSES,
  RESOURCE_CATEGORIES,
  formatFileSize,
  getPublicationStatusLabel,
  getResourceCategoryLabel,
  getSourceOriginLabel,
} from "@/lib/content/resourceCategories";

const TYPES = [
  { key: "resources", label: "Resources", base: "/api/v1/content/resources" },
  { key: "questions", label: "Questions", base: "/api/v1/content/questions" },
  { key: "assessments", label: "Assessments", base: "/api/v1/content/assessments" },
];

const STATUS_TABS = [
  { value: "pending_review", label: "Pending review" },
  { value: "approved", label: "Approved / Published" },
  { value: "rejected", label: "Rejected" },
  { value: "draft", label: "Changes requested / Draft" },
];

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function formatAcademicPath(item) {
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

export default function AdminContentApprovalsPanel() {
  const [active, setActive] = useState("resources");
  const [statusFilter, setStatusFilter] = useState("pending_review");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [comments, setComments] = useState({});
  const [deptFilter, setDeptFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const current = TYPES.find((type) => type.key === active);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const url = `${current.base}?status=${encodeURIComponent(statusFilter)}`;
      const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not load items.");
      }
      setItems(payload.data?.items || []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Could not load items.");
    } finally {
      setLoading(false);
    }
  }, [current.base, statusFilter]);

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

  const deptOptions = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const dept = first(first(item.subject_offerings)?.departments);
      if (dept?.code && !map.has(dept.code)) map.set(dept.code, dept.name || dept.code);
    }
    return [...map.entries()].map(([code, name]) => ({ code, label: `${code} · ${name}` }));
  }, [items]);

  const yearOptions = useMemo(() => {
    const set = new Set();
    for (const item of items) {
      const yr = first(first(item.subject_offerings)?.academic_years)?.year_number;
      if (yr) set.add(yr);
    }
    return [...set].sort((a, b) => a - b);
  }, [items]);

  const semesterOptions = useMemo(() => {
    const set = new Set();
    for (const item of items) {
      const sem = first(first(item.subject_offerings)?.semesters)?.semester_number;
      if (sem) set.add(sem);
    }
    return [...set].sort((a, b) => a - b);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const offering = first(item.subject_offerings);
      if (deptFilter && first(offering?.departments)?.code !== deptFilter) return false;
      if (yearFilter && String(first(offering?.academic_years)?.year_number || "") !== yearFilter) {
        return false;
      }
      if (
        semesterFilter &&
        String(first(offering?.semesters)?.semester_number || "") !== semesterFilter
      ) {
        return false;
      }
      if (active === "resources" && categoryFilter && item.resource_type !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [items, deptFilter, yearFilter, semesterFilter, categoryFilter, active]);

  async function review(item, decision) {
    setError("");
    setMessage("");
    const commentText = (comments[item.id] || "").trim();
    if (decision === "reject" && !commentText) {
      setError("Enter a rejection reason in review comments before rejecting.");
      return;
    }
    setBusyId(item.id);
    try {
      const response = await fetch(`${current.base}/${item.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ decision, comments: commentText || undefined }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not review item.");
      }
      const label =
        decision === "approve"
          ? "Approved and published"
          : decision === "reject"
            ? "Rejected"
            : "Returned for changes";
      setMessage(`${label}: ${item.title || item.prompt_text || item.id}.`);
      setComments((prev) => ({ ...prev, [item.id]: "" }));
      await load();
    } catch (err) {
      setError(err.message || "Could not review item.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TYPES.map((type) => (
          <button
            key={type.key}
            type="button"
            onClick={() => {
              setActive(type.key);
              setItems([]);
              setCategoryFilter("");
            }}
            className={
              active === type.key
                ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                : "rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
            }
          >
            {type.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={
              statusFilter === tab.value
                ? "rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                : "rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-slate-600 hover:text-primary"
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Filter by department"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs"
        >
          <option value="">All departments</option>
          {deptOptions.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by B.Tech year"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs"
        >
          <option value="">All years</option>
          {yearOptions.map((yr) => (
            <option key={yr} value={String(yr)}>
              Year {yr}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by semester"
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs"
        >
          <option value="">All semesters</option>
          {semesterOptions.map((sem) => (
            <option key={sem} value={String(sem)}>
              Semester {sem}
            </option>
          ))}
        </select>
        {active === "resources" ? (
          <select
            aria-label="Filter by resource category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs"
          >
            <option value="">All categories</option>
            {RESOURCE_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : "Not refreshed yet"}
        </span>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 font-semibold text-primary hover:border-accent/40"
        >
          Refresh
        </button>
      </div>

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

      {loading ? (
        <p className="text-sm text-slate-600">Loading {current.label.toLowerCase()}...</p>
      ) : filteredItems.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No {statusFilter.replace("_", " ")} {current.label.toLowerCase()} found.
        </p>
      ) : (
        <ul className="space-y-4">
          {filteredItems.map((item) => {
            const file = active === "resources" ? (item.resource_files || [])[0] || null : null;
            const author = first(item.profiles);
            const pathLabel = formatAcademicPath(item);
            const paperMeta = active === "resources" ? first(item.question_papers) : null;
            const badgeClass =
              PUBLICATION_STATUS_BADGE_CLASSES[item.publication_status] ||
              "border-border-subtle bg-surface text-slate-700";
            const reviews = Array.isArray(item.content_reviews) ? item.content_reviews : [];

            return (
              <li
                key={item.id}
                className="rounded-xl border border-border-subtle bg-background p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-primary">
                      {item.title || item.prompt_text || item.id}
                    </h3>
                    {pathLabel ? <p className="text-xs text-slate-600">{pathLabel}</p> : null}
                    <p className="text-xs text-slate-500">
                      {active === "resources"
                        ? `${getResourceCategoryLabel(item.resource_type)} · ${getSourceOriginLabel(item.source_origin)}`
                        : item.source_origin || item.assessment_type || ""}
                      {author?.full_name ? ` · Submitted by ${author.full_name}` : ""}
                      {item.academic_year_label ? ` · Academic year: ${item.academic_year_label}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                      {getPublicationStatusLabel(item.publication_status)}
                    </span>
                    {file ? <ResourceDownloadButton resourceId={item.id} label="Preview file" /> : null}
                  </div>
                </div>

                {item.description ? (
                  <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                ) : null}

                {paperMeta ? (
                  <p className="mt-2 text-xs text-slate-600">
                    Exam metadata: {paperMeta.exam_year}
                    {paperMeta.exam_month ? `/${String(paperMeta.exam_month).padStart(2, "0")}` : ""} ·{" "}
                    {paperMeta.exam_type}
                    {paperMeta.paper_code ? ` · Paper code: ${paperMeta.paper_code}` : ""}
                  </p>
                ) : null}

                {item.source_reference ? (
                  <p className="mt-1 text-xs text-slate-600">
                    Source reference: {item.source_reference}
                  </p>
                ) : null}

                {file ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Attachment: {file.original_filename}
                    {file.file_size_bytes ? ` (${formatFileSize(file.file_size_bytes)})` : ""}
                  </p>
                ) : null}

                {reviews.length > 0 ? (
                  <div className="mt-3 rounded-lg border border-border-subtle bg-surface p-3 text-xs text-slate-600">
                    <p className="font-semibold text-primary">Review history</p>
                    <ul className="mt-1 space-y-1">
                      {reviews.slice(0, 3).map((rev) => (
                        <li key={rev.id}>
                          <span className="font-medium uppercase">{rev.decision}</span>
                          {rev.comments ? ` — ${rev.comments}` : ""}
                          {rev.reviewed_at ? ` (${new Date(rev.reviewed_at).toLocaleString()})` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {item.publication_status === "pending_review" ? (
                  <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
                    <textarea
                      value={comments[item.id] || ""}
                      onChange={(e) =>
                        setComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Review comments (required when rejecting)"
                      className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                      rows={2}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => review(item, "approve")}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                      >
                        Approve &amp; publish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => review(item, "changes_requested")}
                        className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
                      >
                        Request changes
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => review(item, "reject")}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
