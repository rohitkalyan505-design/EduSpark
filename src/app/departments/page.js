import PublicPageShell from "@/components/layout/PublicPageShell";
import {
  CpuIcon,
  DatabaseIcon,
  SignalChipIcon,
  SparkNetworkIcon,
} from "@/components/icons/EduSparkIcons";

const DEPARTMENTS = [
  {
    code: "CSE",
    name: "Computer Science & Engineering",
    summary: "Core computing, systems, algorithms and software engineering study workspace.",
    icon: CpuIcon,
  },
  {
    code: "ECE",
    name: "Electronics & Communication Engineering",
    summary: "Electronics, circuits, communication systems and signal processing workspace.",
    icon: SignalChipIcon,
  },
  {
    code: "CSM",
    name: "CSE (Artificial Intelligence & Machine Learning)",
    summary: "Computer science foundations and AI/ML academic preparation workspace.",
    icon: SparkNetworkIcon,
  },
  {
    code: "CSD",
    name: "CSE (Data Science)",
    summary: "Computer science foundations and data science academic preparation workspace.",
    icon: DatabaseIcon,
  },
];

const YEARS = [
  { year: "1st Year", semesters: "Semester 1 & Semester 2" },
  { year: "2nd Year", semesters: "Semester 3 & Semester 4" },
  { year: "3rd Year", semesters: "Semester 5 & Semester 6" },
  { year: "4th Year", semesters: "Semester 7 & Semester 8" },
];

export default function DepartmentsPage() {
  return (
    <PublicPageShell
      eyebrow="CMR Engineering College"
      title="Configured B.Tech Departments"
      subtitle="Structured academic workspaces across verified engineering departments and all four B.Tech years."
    >
      <div className="space-y-8">
        <section aria-label="Configured engineering departments" className="grid gap-5 sm:grid-cols-2">
          {DEPARTMENTS.map((dept) => {
            const Icon = dept.icon;
            return (
              <article
                key={dept.code}
                className="rounded-2xl border border-border-subtle bg-white p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-indigo-brand">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full border border-indigo-brand/20 bg-surface px-3 py-1 text-xs font-semibold text-primary">
                    {dept.code}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-primary">{dept.name}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{dept.summary}</p>
              </article>
            );
          })}
        </section>

        <section
          aria-label="B.Tech years and semesters"
          className="rounded-2xl border border-border-subtle bg-surface/60 p-6"
        >
          <h2 className="text-base font-semibold text-primary">B.Tech Year & Semester Scope</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {YEARS.map((item) => (
              <div
                key={item.year}
                className="rounded-xl border border-border-subtle bg-white px-4 py-3"
              >
                <p className="text-sm font-semibold text-primary">{item.year}</p>
                <p className="mt-0.5 text-xs text-text-muted">{item.semesters}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-text-subtle">
            Official regulations, subjects and units appear inside student workspaces as configured
            by the institution administrator.
          </p>
        </section>
      </div>
    </PublicPageShell>
  );
}
