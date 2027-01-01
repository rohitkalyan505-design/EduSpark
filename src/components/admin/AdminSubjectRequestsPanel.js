"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatFileSize } from "@/lib/content/resourceCategories";

const STATUS_TABS = [
  { value: "open", label: "Pending review" },
  { value: "in_review", label: "In review" },
  { value: "resolved", label: "Approved / Added" },
  { value: "closed", label: "Rejected / Closed" },
];

const BADGE_CLASSES = {
  open: "border-indigo-200 bg-accent/10 text-accent",
  in_review: "border-amber-200 bg-amber-50 text-amber-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  closed: "border-red-200 bg-red-50 text-red-800",
};

const BADGE_LABELS = {
  open: "Pending review",
  in_review: "In review",
  resolved: "Approved / Added",
  closed: "Rejected / Closed",
};

function ProposalPreviewButton({ requestId }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function open() {
    setBusy(true);
    setErr("");
    try {
      const response = await fetch(`/api/v1/academics/subject-requests/${requestId}/signed-url`, {
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not open supporting document.");
      }
      window.open(payload.data.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setErr(e.message || "Could not open supporting document.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={busy}
        onClick={open}
        className="rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
      >
        {busy ? "Opening..." : "Preview document"}
      </button>
      {err ? <span className="mt-1 text-xs text-red-700">{err}</span> : null}
    </div>
  );
}

export default function AdminSubjectRequestsPanel() {
  const [statusFilter, setStatusFilter] = useState("open");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const response = await fetch(
        `/api/v1/academics/subject-requests?status=${encodeURIComponent(statusFilter)}`,
        { cache: "no-store", credentials: "same-origin" }
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not load subject proposals.");
      }
      setItems(payload.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load subject proposals.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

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

  async function updateStatus(item, nextStatus) {
    setBusyId(item.id);
    setError("");
    setMessage("");
    const feedback = (feedbackDrafts[item.id] ?? item.adminFeedback ?? "").trim();
    try {
      const response = await fetch(`/api/v1/admin/subject-requests/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          status: nextStatus,
          adminFeedback: feedback || undefined,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not update proposal.");
      }
      setMessage(
        `Updated "${item.proposedSubjectName || item.subject}" to ${BADGE_LABELS[nextStatus] || nextStatus}.`
      );
      await load();
    } catch (err) {
      setError(err.message || "Could not update proposal.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={
                statusFilter === tab.value
                  ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  : "rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/academics/subjects"
            className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
          >
            Manage Subjects
          </Link>
          <Link
            href="/admin/academics/subject-offerings"
            className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
          >
            Manage Subject Offerings
          </Link>
        </div>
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
        <p className="text-sm text-slate-600">Loading subject proposals...</p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface px-4 py-6 text-sm text-slate-600">
          No {BADGE_LABELS[statusFilter]?.toLowerCase() || statusFilter} subject proposals.
        </p>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-border-subtle bg-background p-5 text-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-primary">
                    {item.proposedSubjectName || item.subject}
                    {item.proposedSubjectCode ? ` (${item.proposedSubjectCode})` : ""}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {[item.departmentLabel, item.regulationLabel, item.yearLabel, item.semesterLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Proposed by {item.requestedByName}
                    {item.requestedByEmail ? ` (${item.requestedByEmail})` : ""}
                    {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleString()}` : ""}
                  </p>
                  {item.attachment?.originalFilename ? (
                    <p className="mt-1 text-xs text-slate-600">
                      Supporting document: <strong>{item.attachment.originalFilename}</strong>
                      {item.attachment.fileSizeBytes
                        ? ` (${formatFileSize(item.attachment.fileSizeBytes)})`
                        : ""}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      BADGE_CLASSES[item.status] || "border-slate-200 bg-slate-100 text-slate-700"
                    }`}
                  >
                    {BADGE_LABELS[item.status] || item.status}
                  </span>
                  {item.attachment?.storagePath ? <ProposalPreviewButton requestId={item.id} /> : null}
                </div>
              </div>

              {item.reason ? (
                <p className="mt-3 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-slate-700">
                  {item.reason}
                </p>
              ) : null}

              <div className="mt-3 space-y-2 border-t border-border-subtle pt-3">
                <label htmlFor={`feedback-${item.id}`} className="block text-xs font-semibold text-primary">
                  Administrator feedback (visible to faculty)
                </label>
                <textarea
                  id={`feedback-${item.id}`}
                  rows={2}
                  value={feedbackDrafts[item.id] ?? item.adminFeedback ?? ""}
                  onChange={(e) =>
                    setFeedbackDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Optional note, approval confirmation, or rejection reason..."
                  className="w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {item.status === "open" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => updateStatus(item, "in_review")}
                    className="rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
                  >
                    Mark in review
                  </button>
                ) : null}
                {item.status !== "resolved" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => updateStatus(item, "resolved")}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    Approve &amp; mark added
                  </button>
                ) : null}
                {item.status !== "closed" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => updateStatus(item, "closed")}
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                  >
                    Reject / close
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
