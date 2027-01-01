"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const ACTIVATION_BADGE = {
  awaiting_approval: {
    label: "Awaiting approval",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  approved_unassigned: {
    label: "Approved — subject assignment pending",
    className: "border-indigo-200 bg-accent/10 text-accent",
  },
  active: {
    label: "Active — Department access",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  rejected: {
    label: "Rejected",
    className: "border-red-200 bg-red-50 text-red-800",
  },
};

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function formatOfferingLabel(offering) {
  if (!offering) return "Unknown subject offering";
  const subject = first(offering.subjects);
  const dept = first(offering.departments);
  const reg = first(offering.regulations);
  const year = first(offering.academic_years);
  const sem = first(offering.semesters);
  const main = subject
    ? `${subject.subject_code} · ${subject.name}`
    : `Offering ${String(offering.id).slice(0, 8)}`;
  const meta = [
    dept?.code,
    reg?.code,
    year?.year_number ? `Year ${year.year_number}` : null,
    sem?.semester_number ? `Sem ${sem.semester_number}` : null,
  ].filter(Boolean);
  return meta.length > 0 ? `${main} (${meta.join(" · ")})` : main;
}

async function fetchFacultyRequests(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await fetch(`/api/v1/admin/faculty-requests${query}`, {
    cache: "no-store",
    credentials: "same-origin",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message || "Could not load faculty requests.");
  }
  return payload.data?.requests || [];
}

export default function AdminFacultyRequestsPanel() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [requests, setRequests] = useState([]);
  const [catalogMaps, setCatalogMaps] = useState({ institutions: {}, departments: {} });
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reasons, setReasons] = useState({});
  const [assignDrafts, setAssignDrafts] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);

  const offeringById = useMemo(
    () => new Map((offerings || []).map((o) => [o.id, o])),
    [offerings]
  );

  const loadRequests = useCallback(async (status) => {
    try {
      const rows = await fetchFacultyRequests(status);
      setRequests(rows);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Could not load faculty requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      fetch("/api/v1/academics/structure", { cache: "no-store" }).then((res) =>
        res.json().catch(() => null)
      ),
      fetch("/api/v1/academics/catalog", { cache: "no-store" }).then((res) =>
        res.json().catch(() => null)
      ),
    ])
      .then(([structurePayload, catalogPayload]) => {
        if (ignore) return;
        if (structurePayload?.success && structurePayload?.data) {
          const institutions = {};
          for (const inst of structurePayload.data.institutions || []) {
            institutions[inst.id] = `${inst.code} · ${inst.name}`;
          }
          const departments = {};
          for (const dept of structurePayload.data.departments || []) {
            departments[dept.id] = `${dept.code} · ${dept.name}`;
          }
          setCatalogMaps({ institutions, departments });
        }
        if (catalogPayload?.success && catalogPayload?.data) {
          setOfferings(catalogPayload.data.offerings || []);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchFacultyRequests(statusFilter)
      .then((rows) => {
        if (ignore) return;
        setRequests(rows);
        setLastUpdated(new Date());
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message || "Could not load faculty requests.");
        setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [statusFilter]);

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      void loadRequests(statusFilter);
    };
    const timer = window.setInterval(poll, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void loadRequests(statusFilter);
    };
    const onFocus = () => void loadRequests(statusFilter);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [statusFilter, loadRequests]);

  async function reviewRequest(request, decision) {
    setError("");
    setMessage("");
    if (decision === "reject" && !(reasons[request.id] || "").trim()) {
      setError("Enter a rejection reason before rejecting the request.");
      return;
    }
    setBusyId(request.id);
    try {
      const response = await fetch(`/api/v1/admin/faculty-requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          decision,
          rejectionReason: decision === "reject" ? reasons[request.id] : undefined,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not review the request.");
      }
      setMessage(
        decision === "approve"
          ? `Approved faculty request for ${request.email}. Their department-based faculty workspace is now active.`
          : `Rejected faculty request for ${request.email}.`
      );
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err.message || "Could not review the request.");
    } finally {
      setBusyId(null);
    }
  }

  async function assignSubject(request) {
    const draft = assignDrafts[request.id] || {};
    if (!request.facultyProfileId) {
      setError("Faculty profile is not linked yet for this request.");
      return;
    }
    if (!draft.subjectOfferingId) {
      setError("Select a subject offering before assigning.");
      return;
    }
    setError("");
    setMessage("");
    setBusyId(`assign-${request.id}`);
    try {
      const response = await fetch("/api/v1/admin/faculty-assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          facultyProfileId: request.facultyProfileId,
          subjectOfferingId: draft.subjectOfferingId,
          studentGroupScope: draft.studentGroupScope?.trim() || undefined,
          canViewStudentProgress: Boolean(draft.canViewStudentProgress),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not assign subject offering.");
      }
      setMessage(`Subject offering assigned to ${request.fullName}.`);
      setAssignDrafts((prev) => ({
        ...prev,
        [request.id]: { subjectOfferingId: "", studentGroupScope: "", canViewStudentProgress: false },
      }));
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err.message || "Could not assign subject offering.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleAssignment(assignment, request) {
    setError("");
    setMessage("");
    setBusyId(`toggle-${assignment.id}`);
    try {
      const response = await fetch(`/api/v1/admin/faculty-assignments/${assignment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ isActive: !assignment.isActive }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not update assignment.");
      }
      setMessage(
        `${!assignment.isActive ? "Activated" : "Deactivated"} assignment for ${request.fullName}.`
      );
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err.message || "Could not update assignment.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              setError("");
              setLoading(true);
              setStatusFilter(option.value);
            }}
            className={
              statusFilter === option.value
                ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                : "rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : "Not refreshed yet"}
        </span>
        <button
          type="button"
          onClick={() => void loadRequests(statusFilter)}
          className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 font-semibold text-primary hover:border-accent/40"
        >
          Refresh
        </button>
      </div>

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

      {loading ? (
        <p className="text-sm text-slate-600">Loading faculty requests...</p>
      ) : requests.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface px-4 py-6 text-sm text-slate-600">
          No {statusFilter} faculty requests.
        </p>
      ) : (
        <ul className="space-y-4">
          {requests.map((request) => {
            const activation =
              ACTIVATION_BADGE[request.activationStatus] || ACTIVATION_BADGE.awaiting_approval;
            const draft = assignDrafts[request.id] || {};
            const deptOfferings = offerings.filter(
              (o) => !request.departmentId || o.department_id === request.departmentId
            );
            const selectableOfferings = deptOfferings.length > 0 ? deptOfferings : offerings;

            return (
              <li
                key={request.id}
                className="rounded-xl border border-border-subtle bg-background p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-primary">{request.fullName}</h2>
                    <p className="text-sm text-slate-600">{request.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent uppercase">
                      {request.status}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${activation.className}`}
                    >
                      {request.activationStatus === "active"
                        ? activation.label
                        : activation.label}
                    </span>
                  </div>
                </div>

                <dl className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-primary">Institution</dt>
                    <dd className="text-xs break-words">
                      {catalogMaps.institutions[request.institutionId] || request.institutionId}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-primary">Department</dt>
                    <dd className="text-xs break-words">
                      {catalogMaps.departments[request.departmentId] || request.departmentId}
                    </dd>
                  </div>
                  {request.designation ? (
                    <div>
                      <dt className="font-semibold text-primary">Designation</dt>
                      <dd>{request.designation}</dd>
                    </div>
                  ) : null}
                  {request.reviewedAt ? (
                    <div>
                      <dt className="font-semibold text-primary">Reviewed at</dt>
                      <dd className="text-xs">
                        {new Date(request.reviewedAt).toLocaleString()}
                      </dd>
                    </div>
                  ) : null}
                  {request.notes ? (
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-primary">Notes</dt>
                      <dd className="whitespace-pre-line">{request.notes}</dd>
                    </div>
                  ) : null}
                  {request.rejectionReason ? (
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-primary">Rejection reason</dt>
                      <dd className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
                        {request.rejectionReason}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {request.status === "pending" ? (
                  <div className="mt-4 space-y-3 border-t border-border-subtle pt-4">
                    <div>
                      <label
                        htmlFor={`reject-reason-${request.id}`}
                        className="block text-sm font-medium text-primary"
                      >
                        Rejection reason (required for rejection)
                      </label>
                      <textarea
                        id={`reject-reason-${request.id}`}
                        rows={2}
                        value={reasons[request.id] || ""}
                        onChange={(event) =>
                          setReasons((prev) => ({
                            ...prev,
                            [request.id]: event.target.value,
                          }))
                        }
                        className="mt-1.5 block w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => reviewRequest(request, "approve")}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
                      >
                        Approve faculty access
                      </button>
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => reviewRequest(request, "reject")}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:opacity-60"
                      >
                        Reject request
                      </button>
                    </div>
                  </div>
                ) : null}

                {request.status === "approved" && request.facultyProfileId ? (
                  <div className="mt-4 space-y-4 border-t border-border-subtle pt-4">
                    <div>
                      <h3 className="text-sm font-semibold text-primary">
                        Optional subject assignments
                      </h3>
                      {(request.assignments || []).length === 0 ? (
                        <p className="mt-1 text-xs text-slate-600">
                          No individual subject assignments set. Not required — approved faculty
                          can already access the workspace and upload resources across their
                          approved department.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {request.assignments.map((assignment) => {
                            const offering = offeringById.get(assignment.subjectOfferingId);
                            return (
                              <li
                                key={assignment.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs"
                              >
                                <div>
                                  <p className="font-semibold text-primary">
                                    {formatOfferingLabel(offering)}
                                  </p>
                                  <p className="text-slate-600">
                                    {assignment.studentGroupScope
                                      ? `Group: ${assignment.studentGroupScope} · `
                                      : ""}
                                    Progress view:{" "}
                                    {assignment.canViewStudentProgress ? "Enabled" : "Disabled"} ·{" "}
                                    {assignment.isActive ? "Active" : "Inactive"}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={busyId === `toggle-${assignment.id}`}
                                  onClick={() => toggleAssignment(assignment, request)}
                                  className="rounded-md border border-border-subtle bg-background px-2.5 py-1 font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
                                >
                                  {assignment.isActive ? "Deactivate" : "Reactivate"}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {offerings.length === 0 ? (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        No active subject offerings exist yet. Create regulations, subjects, and
                        subject offerings in{" "}
                        <Link
                          href="/admin/academics/subject-offerings"
                          className="font-semibold underline"
                        >
                          Academic Management
                        </Link>{" "}
                        before assigning subjects to faculty.
                      </p>
                    ) : (
                      <div className="rounded-lg border border-border-subtle bg-surface p-3">
                        <p className="text-xs font-semibold text-primary">
                          Assign a subject offering
                        </p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <select
                            aria-label={`Select subject offering for ${request.fullName}`}
                            value={draft.subjectOfferingId || ""}
                            onChange={(e) =>
                              setAssignDrafts((prev) => ({
                                ...prev,
                                [request.id]: {
                                  ...draft,
                                  subjectOfferingId: e.target.value,
                                },
                              }))
                            }
                            className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs text-foreground"
                          >
                            <option value="">Select subject offering</option>
                            {selectableOfferings.map((offering) => (
                              <option key={offering.id} value={offering.id}>
                                {formatOfferingLabel(offering)}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Section / group scope (optional)"
                            value={draft.studentGroupScope || ""}
                            onChange={(e) =>
                              setAssignDrafts((prev) => ({
                                ...prev,
                                [request.id]: {
                                  ...draft,
                                  studentGroupScope: e.target.value,
                                },
                              }))
                            }
                            className="rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-xs text-foreground"
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                            <input
                              type="checkbox"
                              checked={Boolean(draft.canViewStudentProgress)}
                              onChange={(e) =>
                                setAssignDrafts((prev) => ({
                                  ...prev,
                                  [request.id]: {
                                    ...draft,
                                    canViewStudentProgress: e.target.checked,
                                  },
                                }))
                              }
                            />
                            Allow student progress view for this assignment
                          </label>
                          <button
                            type="button"
                            disabled={busyId === `assign-${request.id}`}
                            onClick={() => assignSubject(request)}
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                          >
                            {busyId === `assign-${request.id}` ? "Assigning..." : "Assign subject"}
                          </button>
                        </div>
                      </div>
                    )}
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
