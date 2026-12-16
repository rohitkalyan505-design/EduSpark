"use client";

import { useCallback, useEffect, useState } from "react";

const STATUS_OPTIONS = ["pending", "approved", "rejected"];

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reasons, setReasons] = useState({});

  const loadRequests = useCallback(async (status) => {
    try {
      const rows = await fetchFacultyRequests(status);
      setRequests(rows);
    } catch (err) {
      setError(err.message || "Could not load faculty requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchFacultyRequests(statusFilter)
      .then((rows) => {
        if (ignore) return;
        setRequests(rows);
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
          ? `Approved faculty request for ${request.email}.`
          : `Rejected faculty request for ${request.email}.`
      );
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err.message || "Could not review the request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setError("");
              setLoading(true);
              setStatusFilter(value);
            }}
            className={
              statusFilter === value
                ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                : "rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent/40"
            }
          >
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </button>
        ))}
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
          {requests.map((request) => (
            <li
              key={request.id}
              className="rounded-xl border border-border-subtle bg-background p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-primary">{request.fullName}</h2>
                  <p className="text-sm text-slate-600">{request.email}</p>
                </div>
                <span className="rounded-md bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
                  {request.status}
                </span>
              </div>

              <dl className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-primary">Institution ID</dt>
                  <dd className="font-mono text-xs break-all">{request.institutionId}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-primary">Department ID</dt>
                  <dd className="font-mono text-xs break-all">{request.departmentId}</dd>
                </div>
                {request.designation ? (
                  <div>
                    <dt className="font-semibold text-primary">Designation</dt>
                    <dd>{request.designation}</dd>
                  </div>
                ) : null}
                {request.notes ? (
                  <div className="sm:col-span-2">
                    <dt className="font-semibold text-primary">Notes</dt>
                    <dd>{request.notes}</dd>
                  </div>
                ) : null}
                {request.rejectionReason ? (
                  <div className="sm:col-span-2">
                    <dt className="font-semibold text-primary">Rejection reason</dt>
                    <dd>{request.rejectionReason}</dd>
                  </div>
                ) : null}
              </dl>

              {request.status === "pending" ? (
                <div className="mt-4 space-y-3">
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
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
