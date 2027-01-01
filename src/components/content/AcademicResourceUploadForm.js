"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { inputClass, labelClass } from "@/components/auth/formFieldStyles";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  EXAM_TYPE_OPTIONS,
  MAX_UPLOAD_SIZE_BYTES,
  QUESTION_SET_CLASSIFICATIONS,
  RESOURCE_CATEGORIES,
  SOURCE_ORIGIN_OPTIONS,
  formatFileSize,
  getResourceCategoryLabel,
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

function buildInitialForm(mode, fixedDepartmentId = "") {
  return {
    departmentId: mode === "faculty" && fixedDepartmentId ? fixedDepartmentId : "",
    regulationId: "",
    academicYearId: "",
    semesterId: "",
    subjectOfferingId: "",
    syllabusUnitId: "",
    topicId: "",
    resourceType: "notes",
    title: "",
    description: "",
    academicYearLabel: "",
    sourceOrigin: mode === "admin" ? "official_paper" : "faculty_provided",
    sourceReference: "",
    examYear: "",
    examMonth: "",
    examType: "semester_end",
    paperCode: "",
    classification: "unit_wise",
    publicationStatus: mode === "admin" ? "approved" : "pending_review",
  };
}

export default function AcademicResourceUploadForm({
  mode = "faculty",
  offerings = [],
  unitsByOffering = {},
  topicsByUnit = {},
  fixedDepartmentId = null,
  fixedDepartmentLabel = "",
  structure = null,
  onSubmitted,
}) {
  const isAdmin = mode === "admin";
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(() => buildInitialForm(mode, fixedDepartmentId || ""));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const activeDepartmentId = !isAdmin && fixedDepartmentId ? fixedDepartmentId : form.departmentId;
  const noOfferingsConfigured = offerings.length === 0;

  const departmentOptions = useMemo(() => {
    const fromOfferings = uniqueById(
      offerings.map((o) => {
        const dept = first(o.departments);
        return dept
          ? { id: dept.id || o.department_id, label: `${dept.code} · ${dept.name}` }
          : null;
      })
    );
    if (!isAdmin && fixedDepartmentId) {
      return [
        {
          id: fixedDepartmentId,
          label: fixedDepartmentLabel || fromOfferings[0]?.label || "Approved department",
        },
      ];
    }
    return fromOfferings.sort((a, b) => a.label.localeCompare(b.label));
  }, [offerings, isAdmin, fixedDepartmentId, fixedDepartmentLabel]);

  const regulationOptions = useMemo(() => {
    if (!activeDepartmentId) return [];
    const fromOfferings = uniqueById(
      offerings
        .filter((o) => (first(o.departments)?.id || o.department_id) === activeDepartmentId)
        .map((o) => {
          const reg = first(o.regulations);
          return reg
            ? { id: reg.id || o.regulation_id, label: `${reg.code} · ${reg.name}` }
            : null;
        })
    );
    if (fromOfferings.length > 0) {
      return fromOfferings.sort((a, b) => a.label.localeCompare(b.label));
    }
    return (structure?.regulations || []).map((reg) => ({
      id: reg.id,
      label: `${reg.code} · ${reg.name}`,
    }));
  }, [offerings, activeDepartmentId, structure]);

  const yearOptions = useMemo(() => {
    const fromOfferings = activeDepartmentId
      ? uniqueById(
          offerings
            .filter(
              (o) =>
                (first(o.departments)?.id || o.department_id) === activeDepartmentId &&
                (!form.regulationId ||
                  (first(o.regulations)?.id || o.regulation_id) === form.regulationId)
            )
            .map((o) => {
              const yr = first(o.academic_years);
              return yr
                ? {
                    id: yr.id || o.academic_year_id,
                    order: yr.year_number || 0,
                    label: yr.label || `B.Tech Year ${yr.year_number}`,
                  }
                : null;
            })
        ).sort((a, b) => a.order - b.order)
      : [];
    if (fromOfferings.length > 0) return fromOfferings;
    return (structure?.academicYears || []).map((yr) => ({
      id: yr.id,
      order: yr.year_number || 0,
      label: yr.label || `B.Tech Year ${yr.year_number}`,
    }));
  }, [offerings, activeDepartmentId, form.regulationId, structure]);

  const semesterOptions = useMemo(() => {
    if (!form.academicYearId) return [];
    const fromOfferings = activeDepartmentId
      ? uniqueById(
          offerings
            .filter(
              (o) =>
                (first(o.departments)?.id || o.department_id) === activeDepartmentId &&
                (!form.regulationId ||
                  (first(o.regulations)?.id || o.regulation_id) === form.regulationId) &&
                (first(o.academic_years)?.id || o.academic_year_id) === form.academicYearId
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
        ).sort((a, b) => a.order - b.order)
      : [];
    if (fromOfferings.length > 0) return fromOfferings;
    return (structure?.semesters || [])
      .filter((s) => s.academic_year_id === form.academicYearId)
      .map((sem) => ({
        id: sem.id,
        order: sem.semester_number || 0,
        label: sem.label || `Semester ${sem.semester_number}`,
      }));
  }, [offerings, activeDepartmentId, form.regulationId, form.academicYearId, structure]);

  const subjectOfferingOptions = useMemo(() => {
    if (!activeDepartmentId || !form.semesterId) return [];
    return offerings
      .filter(
        (o) =>
          (first(o.departments)?.id || o.department_id) === activeDepartmentId &&
          (!form.regulationId ||
            (first(o.regulations)?.id || o.regulation_id) === form.regulationId) &&
          (!form.academicYearId ||
            (first(o.academic_years)?.id || o.academic_year_id) === form.academicYearId) &&
          (first(o.semesters)?.id || o.semester_id) === form.semesterId
      )
      .map((o) => {
        const subject = first(o.subjects);
        return {
          id: o.id,
          label: subject
            ? `${subject.subject_code} · ${subject.name}`
            : `Offering ${o.id.slice(0, 8)}`,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [offerings, activeDepartmentId, form.regulationId, form.academicYearId, form.semesterId]);

  const unitOptions = useMemo(() => {
    if (!form.subjectOfferingId) return [];
    return (unitsByOffering[form.subjectOfferingId] || []).map((unit) => ({
      id: unit.id,
      label: `Unit ${unit.unit_number} · ${unit.title}`,
    }));
  }, [unitsByOffering, form.subjectOfferingId]);

  const topicOptions = useMemo(() => {
    if (!form.syllabusUnitId) return [];
    return (topicsByUnit[form.syllabusUnitId] || []).map((topic) => ({
      id: topic.id,
      label: `${topic.topic_order ? `${topic.topic_order}. ` : ""}${topic.title}`,
    }));
  }, [topicsByUnit, form.syllabusUnitId]);

  const selectedOffering = useMemo(
    () => offerings.find((o) => o.id === form.subjectOfferingId) || null,
    [offerings, form.subjectOfferingId]
  );

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleFileChange(event) {
    setError("");
    const picked = event.target.files?.[0] || null;
    if (!picked) {
      setFile(null);
      return;
    }
    const lower = String(picked.name || "").toLowerCase();
    const hasAllowedExt = ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      setError(`Unsupported file type. Allowed formats: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}`);
      event.target.value = "";
      setFile(null);
      return;
    }
    if (picked.size > MAX_UPLOAD_SIZE_BYTES) {
      setError("File exceeds the 15 MB upload limit.");
      event.target.value = "";
      setFile(null);
      return;
    }
    setFile(picked);
  }

  async function submitWithProgress(formData) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/v1/content/resources", true);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        let payload = null;
        try {
          payload = JSON.parse(xhr.responseText);
        } catch {
          payload = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && payload?.success) {
          resolve(payload);
        } else {
          const detail = payload?.error?.details?.[0]?.message;
          reject(new Error(detail || payload?.error?.message || "Could not submit resource."));
        }
      };
      xhr.onerror = () => reject(new Error("Network error while uploading the resource."));
      xhr.send(formData);
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setMessage("");

    if (!form.subjectOfferingId) {
      setError(
        noOfferingsConfigured
          ? "No active subject offerings are configured yet. Propose a new subject below so an administrator can add and activate it."
          : "Select Department, Year, Semester, and Subject before submitting."
      );
      return;
    }
    if (form.title.trim().length < 3) {
      setError("Enter a resource title with at least 3 characters.");
      return;
    }
    if (form.resourceType === "question_paper" && form.examYear) {
      const yr = Number(form.examYear);
      if (!Number.isInteger(yr) || yr < 1900 || yr > 2200) {
        setError("Enter a valid examination year (e.g., 2025).");
        return;
      }
    }

    setBusy(true);
    setProgress(5);
    try {
      const body = new FormData();
      body.append("subjectOfferingId", form.subjectOfferingId);
      if (form.syllabusUnitId) body.append("syllabusUnitId", form.syllabusUnitId);
      if (form.topicId) body.append("topicId", form.topicId);
      body.append("title", form.title.trim());
      if (form.description.trim()) body.append("description", form.description.trim());
      body.append("resourceType", form.resourceType);
      body.append("sourceOrigin", form.sourceOrigin);
      if (form.academicYearLabel.trim()) body.append("academicYearLabel", form.academicYearLabel.trim());
      if (form.sourceReference.trim()) body.append("sourceReference", form.sourceReference.trim());
      if (form.resourceType === "question_paper") {
        if (form.examYear) body.append("examYear", String(form.examYear));
        if (form.examMonth) body.append("examMonth", String(form.examMonth));
        if (form.examType) body.append("examType", form.examType);
        if (form.paperCode.trim()) body.append("paperCode", form.paperCode.trim());
      }
      if (form.resourceType === "important_questions" && form.classification) {
        body.append("classification", form.classification);
      }
      if (isAdmin && form.publicationStatus) {
        body.append("publicationStatus", form.publicationStatus);
      }
      if (file) {
        body.append("file", file);
      }

      await submitWithProgress(body);
      setProgress(100);
      setMessage(
        isAdmin && form.publicationStatus === "approved"
          ? "Resource uploaded and published to the Student Library."
          : isAdmin && form.publicationStatus === "draft"
            ? "Resource saved as a draft."
            : "Resource submitted for administrator review."
      );
      setForm(buildInitialForm(mode, fixedDepartmentId || ""));
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (typeof onSubmitted === "function") {
        await onSubmitted();
      }
    } catch (err) {
      setError(err.message || "Could not submit resource.");
    } finally {
      setBusy(false);
      setTimeout(() => setProgress(0), 600);
    }
  }

  const academicPathSummary = selectedOffering
    ? [
        first(selectedOffering.departments)?.code,
        first(selectedOffering.regulations)?.code,
        first(selectedOffering.academic_years)?.year_number
          ? `Year ${first(selectedOffering.academic_years).year_number}`
          : null,
        first(selectedOffering.semesters)?.semester_number
          ? `Sem ${first(selectedOffering.semesters).semester_number}`
          : null,
        first(selectedOffering.subjects)?.subject_code
          ? `${first(selectedOffering.subjects).subject_code} · ${first(selectedOffering.subjects).name}`
          : null,
        unitOptions.find((u) => u.id === form.syllabusUnitId)?.label || null,
        topicOptions.find((t) => t.id === form.topicId)?.label || null,
      ]
        .filter(Boolean)
        .join(" → ")
    : fixedDepartmentLabel
      ? `${fixedDepartmentLabel} (select an active subject to enable submission)`
      : "Not selected yet";

  return (
    <form
      id="upload-academic-materials"
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-border-subtle bg-background p-5 sm:p-6"
    >
      <div>
        <h2 className="text-lg font-bold text-primary">Upload Academic Materials</h2>
        <p className="mt-1 text-sm text-slate-600">
          {isAdmin
            ? "Upload verified college materials to any active academic scope and control publication status."
            : "Upload notes, question papers, syllabus, assignments, and study materials for any active subject in your approved department. All faculty submissions remain pending administrator review before appearing to students."}
        </p>
      </div>

      {noOfferingsConfigured ? (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <p className="font-semibold">
            {isAdmin
              ? "No active subject offerings are configured yet."
              : "No active subject offerings are configured in your department yet."}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            {isAdmin ? (
              <>
                Configure regulations, subjects, and subject offerings in{" "}
                <Link href="/admin/academics/subject-offerings" className="font-semibold underline">
                  Academic Management
                </Link>{" "}
                to enable resource uploads.
              </>
            ) : (
              <>
                The upload form stays ready below. As soon as an administrator approves and
                activates a subject offering for your department, it will automatically appear in
                the Subject dropdown. Need a subject added? Use{" "}
                <a href="#propose-new-subject" className="font-semibold underline">
                  Propose a New Subject
                </a>{" "}
                below.
              </>
            )}
          </p>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {message ? (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      {/* Section 1: Academic Information */}
      <fieldset className="space-y-3 rounded-lg border border-border-subtle bg-surface/60 p-4">
        <legend className="px-2 text-xs font-semibold tracking-wide text-primary uppercase">
          1. Academic Information
        </legend>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor={`${mode}-res-dept`} className={labelClass}>
              Department {!isAdmin && fixedDepartmentId ? "(verified)" : "*"}
            </label>
            {!isAdmin && fixedDepartmentId ? (
              <input
                id={`${mode}-res-dept`}
                type="text"
                readOnly
                value={fixedDepartmentLabel || departmentOptions[0]?.label || "Approved department"}
                className={`${inputClass} bg-surface text-slate-700`}
              />
            ) : (
              <select
                id={`${mode}-res-dept`}
                value={form.departmentId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    departmentId: e.target.value,
                    regulationId: "",
                    academicYearId: "",
                    semesterId: "",
                    subjectOfferingId: "",
                    syllabusUnitId: "",
                    topicId: "",
                  }))
                }
                className={inputClass}
                disabled={noOfferingsConfigured}
                required
              >
                <option value="">
                  {noOfferingsConfigured ? "No active departments yet" : "Select department"}
                </option>
                {departmentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label htmlFor={`${mode}-res-reg`} className={labelClass}>
              Regulation / Curriculum
            </label>
            <select
              id={`${mode}-res-reg`}
              value={form.regulationId}
              disabled={!activeDepartmentId || regulationOptions.length === 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  regulationId: e.target.value,
                  academicYearId: "",
                  semesterId: "",
                  subjectOfferingId: "",
                  syllabusUnitId: "",
                  topicId: "",
                }))
              }
              className={inputClass}
            >
              <option value="">
                {!activeDepartmentId
                  ? "Select department first"
                  : regulationOptions.length === 0
                    ? "No regulations configured yet"
                    : "Select regulation"}
              </option>
              {regulationOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${mode}-res-year`} className={labelClass}>
              B.Tech Year *
            </label>
            <select
              id={`${mode}-res-year`}
              value={form.academicYearId}
              disabled={!activeDepartmentId || yearOptions.length === 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  academicYearId: e.target.value,
                  semesterId: "",
                  subjectOfferingId: "",
                  syllabusUnitId: "",
                  topicId: "",
                }))
              }
              className={inputClass}
              required
            >
              <option value="">
                {!activeDepartmentId
                  ? "Select department first"
                  : yearOptions.length === 0
                    ? "No academic years configured"
                    : "Select year"}
              </option>
              {yearOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${mode}-res-sem`} className={labelClass}>
              Semester *
            </label>
            <select
              id={`${mode}-res-sem`}
              value={form.semesterId}
              disabled={!form.academicYearId || semesterOptions.length === 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  semesterId: e.target.value,
                  subjectOfferingId: "",
                  syllabusUnitId: "",
                  topicId: "",
                }))
              }
              className={inputClass}
              required
            >
              <option value="">
                {!form.academicYearId ? "Select year first" : "Select semester"}
              </option>
              {semesterOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${mode}-res-offering`} className={labelClass}>
              Subject *
            </label>
            <select
              id={`${mode}-res-offering`}
              value={form.subjectOfferingId}
              disabled={!form.semesterId || subjectOfferingOptions.length === 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  subjectOfferingId: e.target.value,
                  syllabusUnitId: "",
                  topicId: "",
                }))
              }
              className={inputClass}
              required
            >
              <option value="">
                {!form.semesterId
                  ? "Select semester first"
                  : subjectOfferingOptions.length === 0
                    ? "No active subjects configured for this semester yet"
                    : "Select subject"}
              </option>
              {subjectOfferingOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${mode}-res-unit`} className={labelClass}>
              Unit (optional)
            </label>
            <select
              id={`${mode}-res-unit`}
              value={form.syllabusUnitId}
              disabled={!form.subjectOfferingId || unitOptions.length === 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  syllabusUnitId: e.target.value,
                  topicId: "",
                }))
              }
              className={inputClass}
            >
              <option value="">
                {!form.subjectOfferingId
                  ? "Select subject first"
                  : unitOptions.length === 0
                    ? "No units configured yet"
                    : "All units / subject level"}
              </option>
              {unitOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${mode}-res-topic`} className={labelClass}>
              Topic (optional)
            </label>
            <select
              id={`${mode}-res-topic`}
              value={form.topicId}
              disabled={!form.syllabusUnitId || topicOptions.length === 0}
              onChange={(e) => updateField("topicId", e.target.value)}
              className={inputClass}
            >
              <option value="">
                {!form.syllabusUnitId
                  ? "Select unit first"
                  : topicOptions.length === 0
                    ? "No topics configured yet"
                    : "All topics / unit level"}
              </option>
              {topicOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      {/* Section 2: Resource Information */}
      <fieldset className="space-y-3 rounded-lg border border-border-subtle bg-surface/60 p-4">
        <legend className="px-2 text-xs font-semibold tracking-wide text-primary uppercase">
          2. Resource Information
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${mode}-res-category`} className={labelClass}>
              Resource category *
            </label>
            <select
              id={`${mode}-res-category`}
              value={form.resourceType}
              onChange={(e) => updateField("resourceType", e.target.value)}
              className={inputClass}
            >
              {RESOURCE_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${mode}-res-origin`} className={labelClass}>
              Source / provenance *
            </label>
            <select
              id={`${mode}-res-origin`}
              value={form.sourceOrigin}
              onChange={(e) => updateField("sourceOrigin", e.target.value)}
              className={inputClass}
            >
              {SOURCE_ORIGIN_OPTIONS.map((origin) => (
                <option key={origin.value} value={origin.value}>
                  {origin.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${mode}-res-title`} className={labelClass}>
            Resource title *
          </label>
          <input
            id={`${mode}-res-title`}
            type="text"
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder="e.g., Unit 1 Lecture Notes"
            className={inputClass}
            required
            minLength={3}
            maxLength={200}
          />
        </div>

        <div>
          <label htmlFor={`${mode}-res-description`} className={labelClass}>
            Description (optional)
          </label>
          <textarea
            id={`${mode}-res-description`}
            rows={2}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Concise summary of topics covered or examination instructions"
            className={inputClass}
            maxLength={4000}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${mode}-res-academic-year`} className={labelClass}>
              Academic year (optional)
            </label>
            <input
              id={`${mode}-res-academic-year`}
              type="text"
              value={form.academicYearLabel}
              onChange={(e) => updateField("academicYearLabel", e.target.value)}
              placeholder="e.g., 2025-26"
              className={inputClass}
              maxLength={40}
            />
          </div>
          <div>
            <label htmlFor={`${mode}-res-source-ref`} className={labelClass}>
              Source reference / attribution (optional)
            </label>
            <input
              id={`${mode}-res-source-ref`}
              type="text"
              value={form.sourceReference}
              onChange={(e) => updateField("sourceReference", e.target.value)}
              placeholder="e.g., Department handout, textbook edition, exam session"
              className={inputClass}
              maxLength={300}
            />
          </div>
        </div>

        {form.resourceType === "question_paper" ? (
          <div className="grid gap-3 rounded-lg border border-border-subtle bg-background p-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor={`${mode}-res-exam-year`} className={labelClass}>
                Exam year
              </label>
              <input
                id={`${mode}-res-exam-year`}
                type="number"
                min={1900}
                max={2200}
                value={form.examYear}
                onChange={(e) => updateField("examYear", e.target.value)}
                placeholder="e.g., 2025"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${mode}-res-exam-month`} className={labelClass}>
                Exam month (1–12)
              </label>
              <input
                id={`${mode}-res-exam-month`}
                type="number"
                min={1}
                max={12}
                value={form.examMonth}
                onChange={(e) => updateField("examMonth", e.target.value)}
                placeholder="e.g., 5"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${mode}-res-exam-type`} className={labelClass}>
                Exam type
              </label>
              <select
                id={`${mode}-res-exam-type`}
                value={form.examType}
                onChange={(e) => updateField("examType", e.target.value)}
                className={inputClass}
              >
                {EXAM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${mode}-res-paper-code`} className={labelClass}>
                Paper code
              </label>
              <input
                id={`${mode}-res-paper-code`}
                type="text"
                value={form.paperCode}
                onChange={(e) => updateField("paperCode", e.target.value)}
                placeholder="Optional"
                className={inputClass}
                maxLength={60}
              />
            </div>
          </div>
        ) : null}

        {form.resourceType === "important_questions" ? (
          <div className="max-w-sm rounded-lg border border-border-subtle bg-background p-3">
            <label htmlFor={`${mode}-res-classification`} className={labelClass}>
              Question set classification
            </label>
            <select
              id={`${mode}-res-classification`}
              value={form.classification}
              onChange={(e) => updateField("classification", e.target.value)}
              className={inputClass}
            >
              {QUESTION_SET_CLASSIFICATIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {isAdmin ? (
          <div className="max-w-sm">
            <label htmlFor="admin-res-pub-status" className={labelClass}>
              Publication status
            </label>
            <select
              id="admin-res-pub-status"
              value={form.publicationStatus}
              onChange={(e) => updateField("publicationStatus", e.target.value)}
              className={inputClass}
            >
              <option value="approved">Publish immediately (Approved)</option>
              <option value="pending_review">Keep in review queue</option>
              <option value="draft">Save as draft</option>
            </select>
          </div>
        ) : null}
      </fieldset>

      {/* Section 3: File Upload */}
      <fieldset className="space-y-3 rounded-lg border border-border-subtle bg-surface/60 p-4">
        <legend className="px-2 text-xs font-semibold tracking-wide text-primary uppercase">
          3. File Upload
        </legend>

        <div>
          <label htmlFor={`${mode}-res-file`} className={labelClass}>
            Attachment (PDF, DOCX, PPTX, PNG, or JPG up to 15 MB)
          </label>
          <input
            ref={fileInputRef}
            id={`${mode}-res-file`}
            type="file"
            accept=".pdf,.docx,.pptx,image/png,image/jpeg"
            onChange={handleFileChange}
            className="mt-1.5 block w-full rounded-lg border border-dashed border-border-subtle bg-background p-3 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground hover:file:bg-primary-hover"
          />
          {file ? (
            <p className="mt-2 text-xs text-slate-700">
              Selected: <strong>{file.name}</strong> ({formatFileSize(file.size)})
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              Files are validated server-side by extension, MIME type, size, and binary signature.
            </p>
          )}
        </div>

        {busy && progress > 0 ? (
          <div className="space-y-1" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-2 w-full overflow-hidden rounded-full bg-border-subtle">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-slate-600">Uploading... {progress}%</p>
          </div>
        ) : null}
      </fieldset>

      {/* Section 4: Review and Submit */}
      <fieldset className="space-y-3 rounded-lg border border-border-subtle bg-surface/60 p-4">
        <legend className="px-2 text-xs font-semibold tracking-wide text-primary uppercase">
          4. Review and Submit
        </legend>

        <dl className="grid gap-2 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-primary">Academic path</dt>
            <dd className="text-slate-700">{academicPathSummary}</dd>
          </div>
          <div>
            <dt className="font-semibold text-primary">Category</dt>
            <dd className="text-slate-700">{getResourceCategoryLabel(form.resourceType)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-primary">Title</dt>
            <dd className="text-slate-700">{form.title.trim() || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-primary">Attachment</dt>
            <dd className="text-slate-700">
              {file ? `${file.name} (${formatFileSize(file.size)})` : "None attached"}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy || !form.subjectOfferingId}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy
              ? "Uploading..."
              : isAdmin && form.publicationStatus === "approved"
                ? "Upload and publish resource"
                : isAdmin && form.publicationStatus === "draft"
                  ? "Save draft resource"
                  : "Submit resource for review"}
          </button>
          {!form.subjectOfferingId ? (
            <span className="text-xs text-slate-500">
              {noOfferingsConfigured
                ? "Enabled automatically after an administrator activates a subject offering."
                : "Select an active subject above to submit."}
            </span>
          ) : null}
        </div>
      </fieldset>
    </form>
  );
}
