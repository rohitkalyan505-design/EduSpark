import PublicPageShell from "@/components/layout/PublicPageShell";
import {
  BookIcon,
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  FolderDocIcon,
  SearchIcon,
  TargetIcon,
} from "@/components/icons/EduSparkIcons";

export default function FeaturesPage() {
  return (
    <PublicPageShell
      eyebrow="Platform Capabilities"
      title="Built for structured B.Tech preparation"
      subtitle="Three focused workspace modules working together around examination readiness."
    >
      <div className="space-y-8">
        {/* Primary Feature */}
        <section
          id="exam-library"
          className="scroll-mt-24 rounded-2xl border border-indigo-brand/25 bg-gradient-to-br from-lavender/50 via-white to-white p-6 sm:p-8"
        >
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-indigo-brand">
                <BookOpenIcon className="h-3.5 w-3.5" />
                <span>Primary Module</span>
              </span>
              <h2 className="mt-3 text-2xl font-semibold text-primary">
                Smart Exam Preparation Library
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-text-muted">
                Organises approved syllabus notes, unit resources, previous year questions and
                important questions by department, B.Tech year and semester.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-primary">
                <li className="flex items-center gap-2.5">
                  <SearchIcon className="h-4 w-4 text-indigo-brand" />
                  <span>Filter by department, year, semester, subject and unit</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <FolderDocIcon className="h-4 w-4 text-indigo-brand" />
                  <span>Published only after faculty submission and admin review</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-border-subtle bg-white p-4 shadow-2xs lg:col-span-7 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <span className="text-xs font-semibold text-primary">
                  Academic Hierarchy & Library Preview
                </span>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-text-muted">
                  UI Structure Preview
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-primary">
                {["Department", "B.Tech Year", "Semester", "Subject", "Unit & Topic"].map(
                  (node, idx) => (
                    <span key={node} className="inline-flex items-center gap-1.5">
                      <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-1">
                        {node}
                      </span>
                      {idx < 4 ? <span className="text-text-subtle">→</span> : null}
                    </span>
                  )
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  "Official Syllabus & Units",
                  "Previous Year Questions (PYQs)",
                  "Important Exam Questions",
                  "Verified Answer References",
                ].map((slot) => (
                  <div
                    key={slot}
                    className="flex items-start gap-2.5 rounded-xl border border-dashed border-indigo-brand/25 bg-surface/50 p-3"
                  >
                    <BookIcon className="mt-0.5 h-4 w-4 text-indigo-brand" />
                    <div>
                      <p className="text-xs font-semibold text-primary">{slot}</p>
                      <p className="mt-0.5 text-[11px] text-text-muted">
                        Ready for authorized college uploads
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Supporting Features */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section
            id="early-support"
            className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                <ChartBarIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-primary">
                  AI Academic Early-Support Engine
                </h2>
                <p className="text-xs text-text-subtle">Sample visual preview</p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              Summarises practice coverage across units to surface topic-level strengths and weak
              areas before examinations begin.
            </p>

            <div className="mt-5 space-y-2.5 rounded-xl border border-border-subtle bg-surface/60 p-4">
              {[
                { topic: "Completed Unit Coverage", status: "On Track", pct: "w-3/4", tone: "bg-primary" },
                { topic: "Topics Flagged for Revision", status: "Priority", pct: "w-2/5", tone: "bg-accent" },
              ].map((bar) => (
                <div key={bar.topic} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-primary">{bar.topic}</span>
                    <span className="font-semibold text-indigo-brand">{bar.status}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white ring-1 ring-border-subtle">
                    <div className={`h-full rounded-full ${bar.pct} ${bar.tone}`} />
                  </div>
                </div>
              ))}
              <p className="flex items-center gap-1.5 pt-1 text-xs text-text-muted">
                <TargetIcon className="h-3.5 w-3.5 text-indigo-brand" />
                <span>Generated strictly from your own recorded activity and practice.</span>
              </p>
            </div>
          </section>

          <section
            id="study-planner"
            className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                <CalendarIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-primary">
                  AI Personal Learning & Study Planner
                </h2>
                <p className="text-xs text-text-subtle">Sample visual preview</p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              Helps students break subjects into manageable daily tasks, target due dates and track
              study consistency across the semester.
            </p>

            <div className="mt-5 space-y-2 rounded-xl border border-border-subtle bg-surface/60 p-4">
              {[
                { label: "Schedule revision tasks by subject & priority", done: true },
                { label: "Link tasks directly to pending weak topics", done: false },
                { label: "Mark completed sessions in real time", done: false },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-primary ring-1 ring-border-subtle"
                >
                  <ClipboardCheckIcon
                    className={`h-4 w-4 ${item.done ? "text-indigo-brand" : "text-text-subtle"}`}
                  />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </PublicPageShell>
  );
}
