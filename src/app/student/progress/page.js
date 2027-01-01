import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import * as userRepository from "@/server/repositories/userRepository";

export const instant = false;
export const metadata = { title: "My Learning Progress | EduSpark" };

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

export default async function StudentProgressPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let performance = [];
  let recommendations = [];
  let loadError = false;
  try {
    if (context.studentProfile?.id) {
      performance = await userRepository.listTopicPerformanceByStudent(context.studentProfile.id);
      recommendations = await userRepository.listLearningRecommendationsByStudent(context.studentProfile.id);
    }
  } catch {
    loadError = true;
  }

  return (
    <WorkspaceShell
      title="Academic Early-Support Insights"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/progress"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      {loadError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Insights could not be loaded right now.
        </p>
      ) : performance.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No practice data exists yet. Complete practice assessments to see topic-level
          strengths, gaps and recommendations. No progress values are invented.
        </p>
      ) : (
        <div className="space-y-6">
          <section className="rounded-xl border border-border-subtle bg-background p-5">
            <h2 className="text-lg font-bold text-primary">Topic performance</h2>
            <ul className="mt-3 space-y-2">
              {performance.map((row) => {
                const topic = first(row.topics);
                return (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface p-3">
                    <span className="text-sm font-medium text-primary">{topic?.title || "Topic"}</span>
                    <span className="text-sm text-slate-600">
                      {row.mastery_status} · {Number(row.accuracy_pct).toFixed(1)}% accuracy ·{" "}
                      {row.attempts_count} attempts
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {recommendations.length > 0 ? (
            <section className="rounded-xl border border-border-subtle bg-background p-5">
              <h2 className="text-lg font-bold text-primary">Recommendations</h2>
              <ul className="mt-3 space-y-2">
                {recommendations.map((row) => {
                  const topic = first(row.topics);
                  return (
                    <li key={row.id} className="rounded-lg border border-border-subtle bg-surface p-3 text-sm text-slate-700">
                      <span className="font-semibold text-primary">{topic?.title || "Topic"}</span>
                      {" — "}
                      {row.recommendation_type}: {row.rationale_text || "Review this topic."}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </WorkspaceShell>
  );
}
