"use client";

import { useEffect, useState } from "react";
import { inputClass, labelClass } from "@/components/auth/formFieldStyles";

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

export default function PlannerPanel() {
  const [offerings, setOfferings] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedOffering, setSelectedOffering] = useState("");
  const [examDate, setExamDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catalogRes, plansRes] = await Promise.all([
          fetch("/api/v1/academics/catalog", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/v1/planner/plans", { cache: "no-store", credentials: "same-origin" }),
        ]);
        const [catalogPayload, plansPayload] = await Promise.all([
          catalogRes.json().catch(() => null),
          plansRes.json().catch(() => null),
        ]);
        if (!active) return;
        if (catalogRes.ok && catalogPayload?.success) {
          setOfferings(catalogPayload.data?.offerings || []);
        }
        if (plansRes.ok && plansPayload?.success) {
          setPlans(plansPayload.data?.items || []);
        }
      } catch {
        // Ignore; empty states will guide the student.
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function generate(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const today = new Date().toISOString().slice(0, 10);
      const body = {
        title: "Study plan",
        startDate: startDate || today,
        endDate: endDate || examDate || today,
        dailyStudyHours: Number(hoursPerDay),
        examDate: examDate || undefined,
        subjectOfferingIds: selectedOffering ? [selectedOffering] : undefined,
      };
      const response = await fetch("/api/v1/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not generate plan.");
      }
      setPlans((prev) => [payload.data.item, ...prev]);
      setMessage("Study plan generated.");
    } catch (err) {
      setError(err.message || "Could not generate plan.");
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(planId, taskId, status) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/planner/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not update task.");
      }
      setPlans((prev) =>
        prev.map((plan) =>
          plan.id === planId
            ? {
                ...plan,
                tasks: (plan.tasks || []).map((task) =>
                  task.id === taskId ? payload.data.item : task
                ),
              }
            : plan
        )
      );
    } catch (err) {
      setError(err.message || "Could not update task.");
    } finally {
      setBusy(false);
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

      {!loading && offerings.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No subject offerings are published yet. The study planner will become available once
          an administrator configures subjects and syllabus units for your department.
        </p>
      ) : (
        <form onSubmit={generate} className="space-y-4 rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Generate study plan</h2>

          <div>
            <label htmlFor="planner-offering" className={labelClass}>
              Subject offering
            </label>
            <select
              id="planner-offering"
              value={selectedOffering}
              onChange={(e) => setSelectedOffering(e.target.value)}
              className={inputClass}
              required
            >
              <option value="">Select subject offering</option>
              {offerings.map((offering) => {
                const subject = first(offering.subjects);
                return (
                  <option key={offering.id} value={offering.id}>
                    {subject?.subject_code} · {subject?.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="planner-start-date" className={labelClass}>
                Start date
              </label>
              <input
                id="planner-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="planner-end-date" className={labelClass}>
                End date
              </label>
              <input
                id="planner-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="planner-exam-date" className={labelClass}>
                Target exam date
              </label>
              <input
                id="planner-exam-date"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="planner-hours" className={labelClass}>
              Daily study hours
            </label>
            <input
              id="planner-hours"
              type="number"
              min="1"
              max="12"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={busy || loading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {busy ? "Generating..." : "Generate plan"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading study plans...</p>
      ) : plans.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No study plans created yet.
        </p>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => (
            <section
              key={plan.id}
              className="space-y-3 rounded-xl border border-border-subtle bg-background p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-primary">{plan.title}</h3>
                <span className="text-xs text-slate-600">
                  {plan.start_date} to {plan.end_date}
                </span>
              </div>
              <ul className="space-y-2">
                {(plan.tasks || []).map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-primary">{task.title}</p>
                      <p className="text-xs text-slate-600">
                        {task.task_type} · {task.scheduled_date} · {task.planned_minutes} min ·{" "}
                        {task.status}
                      </p>
                    </div>
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      disabled={busy}
                      onChange={(e) => updateTask(plan.id, task.id, e.target.value)}
                      className="rounded-lg border border-border-subtle bg-background px-2.5 py-1 text-xs"
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="skipped">Skipped</option>
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
