"use client";

import { useEffect, useState } from "react";

export default function PracticePanel() {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [active, setActive] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadAssessments() {
    setError("");
    try {
      const response = await fetch("/api/v1/content/assessments", { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not load assessments.");
      setAssessments(payload.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load assessments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void (async () => { await Promise.resolve(); loadAssessments(); })();
  }, []);

  async function start(assessment) {
    setBusy(true);
    setError("");
    setMessage("");
    setResult(null);
    try {
      const response = await fetch("/api/v1/practice/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ assessmentId: assessment.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not start attempt.");
      setAttemptId(payload.data.item.id);
      setActive(assessment);
      setAnswers({});
      // load questions
      const qResponse = await fetch(`/api/v1/content/questions?subjectOfferingId=${assessment.subject_offering_id}`, { cache: "no-store", credentials: "same-origin" });
      const qPayload = await qResponse.json();
      const all = qPayload.data?.items || [];
      const ids = new Set((assessment.assessment_questions || []).map((aq) => aq.question_id));
      setQuestions(all.filter((q) => ids.has(q.id)));
    } catch (err) {
      setError(err.message || "Could not start attempt.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAll() {
    if (!attemptId) return;
    setBusy(true);
    setError("");
    try {
      for (const question of questions) {
        const selected = answers[question.id];
        await fetch("/api/v1/practice/answers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            attemptId,
            questionId: question.id,
            selectedOptionId: selected || undefined,
          }),
        });
      }
      const response = await fetch(`/api/v1/practice/attempts/${attemptId}/finalize`, {
        method: "POST",
        credentials: "same-origin",
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not finalize attempt.");
      setResult(payload.data);
      setMessage("Attempt submitted.");
    } catch (err) {
      setError(err.message || "Could not submit attempt.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-600">Loading assessments...</p>;

  return (
    <div className="space-y-6">
      {error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div> : null}
      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div> : null}

      {!active ? (
        assessments.length === 0 ? (
          <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">No published practice assessments yet.</p>
        ) : (
          <ul className="space-y-3">
            {assessments.filter((a) => a.publication_status === "approved").map((assessment) => (
              <li key={assessment.id} className="rounded-xl border border-border-subtle bg-background p-4">
                <p className="font-semibold text-primary">{assessment.title}</p>
                <p className="text-sm text-slate-600">{assessment.assessment_type} · {assessment.duration_minutes} min</p>
                <button type="button" disabled={busy} onClick={() => start(assessment)} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                  Start practice
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-primary">{active.title}</h2>
            <button type="button" onClick={() => { setActive(null); setAttemptId(null); setQuestions([]); }} className="text-sm text-primary underline">Back</button>
          </div>
          {questions.map((question) => (
            <div key={question.id} className="rounded-xl border border-border-subtle bg-background p-4">
              <p className="font-medium text-primary">{question.prompt_text}</p>
              {question.question_type === "mcq" ? (
                <div className="mt-3 space-y-2">
                  {(question.question_options || []).map((option) => (
                    <label key={option.id} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name={question.id}
                        value={option.id}
                        checked={answers[question.id] === option.id}
                        onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                      />
                      {option.option_label}. {option.option_text}
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  value={answers[question.id] || ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                  className="mt-3 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                  rows={3}
                />
              )}
            </div>
          ))}
          <button type="button" disabled={busy} onClick={submitAll} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Submitting..." : "Submit attempt"}
          </button>
          {result ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              Score: {result.score} / {result.maxScore} ({Number(result.accuracyPct).toFixed(1)}%)
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

