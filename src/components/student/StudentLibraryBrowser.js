"use client";

import { useMemo, useState } from "react";
import ResourceDownloadButton from "@/components/student/ResourceDownloadButton";
import {
  RESOURCE_CATEGORIES,
  formatFileSize,
  getResourceCategoryLabel,
  getSourceOriginLabel,
} from "@/lib/content/resourceCategories";

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function uniqueById(items) {
  const map = new Map();
  for (const item of items) {
    if (item && item.id && !map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return [...map.values()];
}

export default function StudentLibraryBrowser({
  offerings = [],
  unitsByOffering = {},
  topicsByUnit = {},
  resources = [],
  initialBookmarkedIds = [],
  studentPlacement = null,
}) {
  const [departmentId, setDepartmentId] = useState("");
  const [regulationId, setRegulationId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [bookmarked, setBookmarked] = useState(() => new Set(initialBookmarkedIds));
  const [bookmarkBusyId, setBookmarkBusyId] = useState(null);
  const [bookmarkError, setBookmarkError] = useState("");

  const departmentOptions = useMemo(
    () =>
      uniqueById(
        offerings.map((o) => {
          const dept = first(o.departments);
          return dept
            ? { id: dept.id || o.department_id, label: `${dept.code} · ${dept.name}` }
            : null;
        })
      ).sort((a, b) => a.label.localeCompare(b.label)),
    [offerings]
  );

  const regulationOptions = useMemo(
    () =>
      uniqueById(
        offerings
          .filter((o) => !departmentId || (first(o.departments)?.id || o.department_id) === departmentId)
          .map((o) => {
            const reg = first(o.regulations);
            return reg
              ? { id: reg.id || o.regulation_id, label: `${reg.code} · ${reg.name}` }
              : null;
          })
      ).sort((a, b) => a.label.localeCompare(b.label)),
    [offerings, departmentId]
  );

  const yearOptions = useMemo(
    () =>
      uniqueById(
        offerings
          .filter(
            (o) =>
              (!departmentId || (first(o.departments)?.id || o.department_id) === departmentId) &&
              (!regulationId || (first(o.regulations)?.id || o.regulation_id) === regulationId)
          )
          .map((o) => {
            const yr = first(o.academic_years);
            return yr
              ? {
                  id: yr.id || o.academic_year_id,
                  order: yr.year_number || 0,
                  label: yr.label || `Year ${yr.year_number}`,
                }
              : null;
          })
      ).sort((a, b) => a.order - b.order),
    [offerings, departmentId, regulationId]
  );

  const semesterOptions = useMemo(
    () =>
      uniqueById(
        offerings
          .filter(
            (o) =>
              (!departmentId || (first(o.departments)?.id || o.department_id) === departmentId) &&
              (!regulationId || (first(o.regulations)?.id || o.regulation_id) === regulationId) &&
              (!academicYearId || (first(o.academic_years)?.id || o.academic_year_id) === academicYearId)
          )
          .map((o) => {
            const sem = first(o.semesters);
            return sem
              ? {
                  id: sem.id || o.semester_id,
                  order: sem.semester_number || 0,
                  label: sem.label || `Semester ${sem.semester_number}`,
                }
              : null;
          })
      ).sort((a, b) => a.order - b.order),
    [offerings, departmentId, regulationId, academicYearId]
  );

  const resourcesByOffering = useMemo(() => {
    const map = {};
    for (const resource of resources) {
      if (categoryFilter && resource.resource_type !== categoryFilter) continue;
      const key = resource.subject_offering_id;
      if (!map[key]) map[key] = [];
      map[key].push(resource);
    }
    return map;
  }, [resources, categoryFilter]);

  const filteredOfferings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offerings.filter((o) => {
      if (departmentId && (first(o.departments)?.id || o.department_id) !== departmentId) return false;
      if (regulationId && (first(o.regulations)?.id || o.regulation_id) !== regulationId) return false;
      if (academicYearId && (first(o.academic_years)?.id || o.academic_year_id) !== academicYearId) return false;
      if (semesterId && (first(o.semesters)?.id || o.semester_id) !== semesterId) return false;
      if (offeringId && o.id !== offeringId) return false;
      const offeringResources = resourcesByOffering[o.id] || [];
      if (categoryFilter && offeringResources.length === 0) return false;
      if (q) {
        const subject = first(o.subjects);
        const subjectText = `${subject?.subject_code || ""} ${subject?.name || ""}`.toLowerCase();
        const matchingRes = offeringResources.some((r) =>
          `${r.title} ${r.description || ""}`.toLowerCase().includes(q)
        );
        const matchingUnit = (unitsByOffering[o.id] || []).some((u) =>
          `${u.title} ${u.description || ""}`.toLowerCase().includes(q)
        );
        if (!subjectText.includes(q) && !matchingRes && !matchingUnit) return false;
      }
      return true;
    });
  }, [
    offerings,
    departmentId,
    regulationId,
    academicYearId,
    semesterId,
    offeringId,
    categoryFilter,
    search,
    resourcesByOffering,
    unitsByOffering,
  ]);

  function applyMyScope() {
    if (!studentPlacement) return;
    setDepartmentId(studentPlacement.departmentId || "");
    setRegulationId(studentPlacement.regulationId || "");
    setAcademicYearId(studentPlacement.academicYearId || "");
    setSemesterId(studentPlacement.semesterId || "");
    setOfferingId("");
  }

  function clearFilters() {
    setDepartmentId("");
    setRegulationId("");
    setAcademicYearId("");
    setSemesterId("");
    setOfferingId("");
    setCategoryFilter("");
    setSearch("");
  }

  async function toggleBookmark(resourceId) {
    if (bookmarked.has(resourceId)) return;
    setBookmarkError("");
    setBookmarkBusyId(resourceId);
    try {
      const response = await fetch("/api/v1/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ resourceId }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not bookmark resource.");
      }
      setBookmarked((prev) => new Set([...prev, resourceId]));
    } catch (err) {
      setBookmarkError(err.message || "Could not bookmark resource.");
    } finally {
      setBookmarkBusyId(null);
    }
  }

  function renderResourceCard(resource) {
    const file = (resource.resource_files || [])[0] || null;
    const paperMeta = first(resource.question_papers);
    const isSaved = bookmarked.has(resource.id);
    return (
      <li
        key={resource.id}
        className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border-subtle bg-surface p-3"
      >
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-primary">{resource.title}</p>
          <p className="text-xs text-slate-600">
            {getResourceCategoryLabel(resource.resource_type, true)} ·{" "}
            {getSourceOriginLabel(resource.source_origin)}
            {resource.academic_year_label ? ` · ${resource.academic_year_label}` : ""}
          </p>
          {resource.description ? (
            <p className="text-xs text-slate-600">{resource.description}</p>
          ) : null}
          {paperMeta ? (
            <p className="text-xs text-slate-500">
              Exam: {paperMeta.exam_year}
              {paperMeta.exam_month ? `/${String(paperMeta.exam_month).padStart(2, "0")}` : ""} ·{" "}
              {paperMeta.exam_type}
              {paperMeta.paper_code ? ` · ${paperMeta.paper_code}` : ""}
            </p>
          ) : null}
          {file ? (
            <p className="text-xs text-slate-500">
              {file.original_filename}
              {file.file_size_bytes ? ` (${formatFileSize(file.file_size_bytes)})` : ""}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {file ? <ResourceDownloadButton resourceId={resource.id} label="Open / Download" /> : null}
          <button
            type="button"
            disabled={isSaved || bookmarkBusyId === resource.id}
            onClick={() => toggleBookmark(resource.id)}
            className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
          >
            {isSaved ? "Bookmarked" : bookmarkBusyId === resource.id ? "Saving..." : "Bookmark"}
          </button>
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cascading academic filters */}
      <section className="space-y-3 rounded-xl border border-border-subtle bg-background p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-primary">Browse academic library</h2>
          <div className="flex flex-wrap gap-2">
            {studentPlacement?.departmentId ? (
              <button
                type="button"
                onClick={applyMyScope}
                className="rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent hover:bg-accent/15"
              >
                My academic scope
              </button>
            ) : null}
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-accent/40"
            >
              Clear filters
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="search"
            aria-label="Search library resources"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects, units, or resources..."
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-foreground sm:col-span-2 lg:col-span-3"
          />

          <select
            aria-label="Filter by department"
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setRegulationId("");
              setAcademicYearId("");
              setSemesterId("");
              setOfferingId("");
            }}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All departments</option>
            {departmentOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by regulation"
            value={regulationId}
            onChange={(e) => {
              setRegulationId(e.target.value);
              setAcademicYearId("");
              setSemesterId("");
              setOfferingId("");
            }}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All regulations</option>
            {regulationOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by B.Tech year"
            value={academicYearId}
            onChange={(e) => {
              setAcademicYearId(e.target.value);
              setSemesterId("");
              setOfferingId("");
            }}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All years</option>
            {yearOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by semester"
            value={semesterId}
            onChange={(e) => {
              setSemesterId(e.target.value);
              setOfferingId("");
            }}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All semesters</option>
            {semesterOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={offeringId}
            onChange={(e) => setOfferingId(e.target.value)}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All subjects</option>
            {offerings
              .filter(
                (o) =>
                  (!departmentId || (first(o.departments)?.id || o.department_id) === departmentId) &&
                  (!semesterId || (first(o.semesters)?.id || o.semester_id) === semesterId)
              )
              .map((o) => {
                const s = first(o.subjects);
                return (
                  <option key={o.id} value={o.id}>
                    {s ? `${s.subject_code} · ${s.name}` : o.id}
                  </option>
                );
              })}
          </select>

          <select
            aria-label="Filter by resource category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value="">All categories</option>
            {RESOURCE_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {bookmarkError ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {bookmarkError}
        </div>
      ) : null}

      {offerings.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-5 text-sm text-slate-600">
          No question papers or study materials have been published yet. Authorized academic
          content will appear here after administrator publication.
        </p>
      ) : filteredOfferings.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-5 text-sm text-slate-600">
          No subjects or published resources match your selected filters.
        </p>
      ) : (
        <div className="space-y-6">
          {filteredOfferings.map((offering) => {
            const subject = first(offering.subjects);
            const units = unitsByOffering[offering.id] || [];
            const offeringResources = resourcesByOffering[offering.id] || [];
            const subjectLevelResources = offeringResources.filter((r) => !r.syllabus_unit_id);

            return (
              <section
                key={offering.id}
                className="space-y-4 rounded-xl border border-border-subtle bg-background p-5"
              >
                <div>
                  <h2 className="text-lg font-bold text-primary">
                    {subject?.subject_code ? `${subject.subject_code} · ` : ""}
                    {subject?.name || "Subject"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {[
                      first(offering.departments)?.name || first(offering.departments)?.code,
                      first(offering.academic_programs)?.name,
                      first(offering.regulations)?.code,
                      first(offering.academic_years)?.year_number
                        ? `Year ${first(offering.academic_years).year_number}`
                        : null,
                      first(offering.semesters)?.semester_number
                        ? `Semester ${first(offering.semesters).semester_number}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                {subjectLevelResources.length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Subject resources
                    </h3>
                    <ul className="space-y-2">{subjectLevelResources.map(renderResourceCard)}</ul>
                  </div>
                ) : null}

                {units.length === 0 ? (
                  offeringResources.length === 0 ? (
                    <p className="rounded-lg border border-border-subtle bg-surface p-3 text-xs text-slate-500">
                      No syllabus units or published study resources are available for this subject yet.
                    </p>
                  ) : null
                ) : (
                  <div className="space-y-3">
                    {units.map((unit) => {
                      const topics = topicsByUnit[unit.id] || [];
                      const unitResources = offeringResources.filter(
                        (r) => r.syllabus_unit_id === unit.id
                      );
                      return (
                        <div
                          key={unit.id}
                          className="space-y-2 rounded-lg border border-border-subtle bg-surface/50 p-4"
                        >
                          <h3 className="text-sm font-semibold text-primary">
                            Unit {unit.unit_number}: {unit.title}
                          </h3>
                          {unit.description ? (
                            <p className="text-xs text-slate-600">{unit.description}</p>
                          ) : null}
                          {topics.length > 0 ? (
                            <ul className="flex flex-wrap gap-2">
                              {topics.map((topic) => (
                                <li
                                  key={topic.id}
                                  className="rounded-full border border-border-subtle bg-background px-2.5 py-0.5 text-xs text-slate-700"
                                >
                                  {topic.title}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {unitResources.length > 0 ? (
                            <ul className="space-y-2 pt-1">
                              {unitResources.map(renderResourceCard)}
                            </ul>
                          ) : (
                            <p className="text-xs text-slate-500">
                              No published materials for this unit yet.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
