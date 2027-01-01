"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const COUNT_SECTIONS = [
  {
    key: "institutions",
    label: "Institutions",
    href: "/admin/academics/institutions",
    hasActive: true,
  },
  {
    key: "departments",
    label: "Departments",
    href: "/admin/academics/departments",
    hasActive: true,
  },
  {
    key: "academicPrograms",
    label: "Academic Programmes",
    href: "/admin/academics/programmes",
    hasActive: true,
  },
  {
    key: "regulations",
    label: "Regulations",
    href: "/admin/academics/regulations",
    hasActive: true,
  },
  {
    key: "academicYears",
    label: "Academic Years",
    href: "/admin/academics/academic-years",
    hasActive: false,
  },
  {
    key: "semesters",
    label: "Semesters",
    href: "/admin/academics/semesters",
    hasActive: false,
  },
  {
    key: "subjects",
    label: "Subjects",
    href: "/admin/academics/subjects",
    hasActive: true,
  },
  {
    key: "subjectOfferings",
    label: "Subject Offerings",
    href: "/admin/academics/subject-offerings",
    hasActive: true,
  },
  {
    key: "syllabusUnits",
    label: "Syllabus Units",
    href: "/admin/academics/syllabus-units",
    hasActive: false,
  },
  {
    key: "topics",
    label: "Topics",
    href: "/admin/academics/topics",
    hasActive: false,
  },
];

export default function AcademicOverviewPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/v1/admin/academics/overview", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not load catalog overview.");
      }
      setData(payload.data);
    } catch (err) {
      setError(err.message || "Could not load catalog overview.");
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

  if (loading) {
    return <p className="text-sm text-slate-600">Loading academic catalog overview...</p>;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
      >
        {error}
      </div>
    );
  }

  const counts = data?.counts || {};

  return (
    <div className="space-y-5">
      {!data?.configured ? (
        <section
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
        >
          <h2 className="text-base font-bold">Academic catalog not configured yet</h2>
          <p className="mt-2 text-sm leading-relaxed">
            The catalog is empty. No CMR Engineering College departments, programmes,
            regulations, subjects or syllabi are preloaded. Start by creating an institution,
            then add each connected level in order.
          </p>
          <Link
            href="/admin/academics/institutions"
            className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Go to Institutions
          </Link>
        </section>
      ) : (
        <section className="rounded-xl border border-border-subtle bg-background p-5">
          <h2 className="text-base font-bold text-primary">Catalog configured</h2>
          <p className="mt-2 text-sm text-slate-600">
            These counts come directly from the academic master tables. They do not include
            any seeded or demonstration rows.
          </p>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {COUNT_SECTIONS.map((section) => {
          const entry = counts[section.key] || { total: 0, active: null };
          return (
            <Link
              key={section.key}
              href={section.href}
              className="rounded-xl border border-border-subtle bg-background p-4 transition-colors hover:border-accent/50"
            >
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {section.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-primary">{entry.total}</p>
              <p className="mt-1 text-xs text-slate-600">
                {section.hasActive
                  ? `${entry.active ?? 0} active`
                  : "No active status field in schema"}
              </p>
              <p className="mt-3 text-xs font-semibold text-accent">Manage {section.label} →</p>
            </Link>
          );
        })}
      </div>

      <section className="rounded-xl border border-border-subtle bg-background p-5">
        <h2 className="text-base font-bold text-primary">Academic hierarchy</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Institution → Department → Academic Programme → Regulation → Academic Year →
          Semester → Subject → Subject Offering → Syllabus Unit → Topic. Subject offerings
          connect a subject to its department, programme, regulation, year and semester.
        </p>
      </section>
    </div>
  );
}

