"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AcademicResourceUploadForm from "@/components/content/AcademicResourceUploadForm";
import ResourceDownloadButton from "@/components/student/ResourceDownloadButton";
import { inputClass, labelClass } from "@/components/auth/formFieldStyles";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  PUBLICATION_STATUS_BADGE_CLASSES,
  formatFileSize,
  getPublicationStatusLabel,
  getResourceCategoryLabel,
  getSourceOriginLabel,
} from "@/lib/content/resourceCategories";

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function formatResourcePath(item) {
  const offering = first(item.subject_offerings);
  const subject = first(offering?.subjects);
  const dept = first(offering?.departments);
  const year = first(offering?.academic_years);
  const sem = first(offering?.semesters);
  const unit = first(item.syllabus_units);
  const topic = first(item.topics);
  return [
    dept?.code,
    year?.year_number ? `Year ${year.year_number}` : null,
    sem?.semester_number ? `Sem ${sem.semester_number}` : null,
    subject ? `${subject.subject_code} · ${subject.name}` : null,
    unit ? `Unit ${unit.unit_number}` : null,
    topic ? topic.title : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const PROPOSAL_STATUS_META = {
  open: { label: "Pending review", className: "border-indigo-200 bg-accent/10 text-accent" },
  in_review: { label: "In review", className: "border-amber-200 bg-amber-50 text-amber-800" },
  resolved: { label: "Approved / Added", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  closed: { label: "Rejected / Closed", className: "border-red-200 bg-red-50 text-red-800" },
};

function ProposalAttachmentButton({ requestId, label = "Preview document" }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function open() {
    setBusy(true);
    setErr("");
    try {
      const response = await fetch(`/api/v1/academics/subject-requests/${requestId}/signed-url`, {
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error?.message || "Could not open supporting document.");
      }
      window.open(payload.data.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setErr(e.message || "Could not open supporting document.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={busy}
        onClick={open}
        className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60"
      >
        {busy ? "Opening..." : label}
      </button>
      {err ? <span className="mt-1 text-xs text-red-700">{err}</span> : null}
    </div>
  );
}

export default function FacultyResourcesPanel({
  approvedDepartmentId = null,
  departmentLabel = "",
}) {
  const proposalFileRef = useRef(null);
  const [items, setItems] = useState([]);
  const [catalog, setCatalog] = useState({ offerings: [], unitsByOffering: {}, topicsByUnit: {} });
  const [structure, setStructure] = useState({
    regulations: [],
    academicYears: [],
    semesters: [],
  });
  const [subjectRequests, setSubjectRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reqBusy, setReqBusy] = useState(false);
  const [reqError, setReqError] = useState("");
  const [reqMessage, setReqMessage] = useState("");
  const [proposalFile, setProposalFile] = useState(null);
  const [reqForm, setReqForm] = useState({
    regulationId: "",
    academicYearId: "",
    semesterId: "",
    proposedSubjectName: "",
    proposedSubjectCode: "",
    reason: "",
  });

  const load = useCallback(async () => {
    setError("");
    try {
      const [resResponse, catalogResponse, structureResponse, reqResponse] = await Promise.all([
        fetch("/api/v1/content/resources?mine=true", {
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/v1/academics/catalog", {
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/v1/academics/structure", {
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/v1/academics/subject-requests", {
          cache: "no-store",
          credentials: "same-origin",
        }),
      ]);
      const [resPayload, catalogPayload, structurePayload, reqPayload] = await Promise.all([
        resResponse.json().catch(() => null),
        catalogResponse.json().catch(() => null),
        structureResponse.json().catch(() => null),
        reqResponse.json().catch(() => null),
      ]);
      if (!resResponse.ok || !resPayload?.success) {
        throw new Error(resPayload?.error?.message || "Could not load resources.");
      }
      setItems(resPayload.data?.items || []);
      if (catalogResponse.ok && catalogPayload?.success && catalogPayload?.data) {
        setCatalog({
          offerings: catalogPayload.data.offerings || [],
          unitsByOffering: catalogPayload.data.unitsByOffering || {},
          topicsByUnit: catalogPayload.data.topicsByUnit || {},
        });
      }
      if (structureResponse.ok && structurePayload?.success && structurePayload?.data) {
        setStructure({
          regulations: structurePayload.data.regulations || [],
          academicYears: structurePayload.data.academicYears || [],
          semesters: structurePayload.data.semesters || [],
        });
      }
      if (reqResponse.ok && reqPayload?.success) {
        setSubjectRequests(reqPayload.data?.items || []);
      }
    } catch (err) {
      setError(err.message || "Could not load resources.");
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

  // Department-based access: show all active offerings inside the faculty's approved department.
  const departmentOfferings = useMemo(() => {
    if (!approvedDepartmentId) return [];
    return (catalog.offerings || []).filter((o) => {
      const deptId = first(o.departments)?.id || o.department_id;
      return deptId === approvedDepartmentId;
    });
  }, [catalog.offerings, approvedDepartmentId]);

  const semesterOptions = useMemo(() => {
    if (!reqForm.academicYearId) return [];
    return (structure.semesters || []).filter(
      (s) => s.academic_year_id === reqForm.academicYearId
    );
  }, [structure.semesters, reqForm.academicYearId]);

  function handleProposalFileChange(event) {
    setReqError("");
    const picked = event.target.files?.[0] || null;
    if (!picked) {
      setProposalFile(null);
      return;
    }
    const lower = String(picked.name || "").toLowerCase();
    const okExt = ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!okExt) {
      setReqError(`Unsupported file type. Allowed formats: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}`);
      event.target.value = "";
      setProposalFile(null);
      return;
    }
    if (picked.size > MAX_UPLOAD_SIZE_BYTES) {
      setReqError("Supporting document exceeds the 15 MB limit.");
      event.target.value = "";
      setProposalFile(null);
      return;
    }
    setProposalFile(picked);
  }

  async function submitSubjectProposal(event) {
    event.preventDefault();
    if (reqBusy) return;
    setReqError("");
    setReqMessage("");
    if (
      !reqForm.academicYearId ||
      !reqForm.semesterId ||
      reqForm.proposedSubjectName.trim().length < 2
    ) {
      setReqError("Select B.Tech year, semester, and enter the proposed subject name.");
      return;
    }
    setReqBusy(true);
    try {
      const body = new FormData();
      if (reqForm.regulationId) body.append("regulationId", reqForm.regulationId);
      body.append("academicYearId", reqForm.academicYearId);
      body.append("semesterId", reqForm.semesterId);
      body.append("proposedSubjectName", reqForm.proposedSubjectName.trim());
      if (reqForm.proposedSubjectCode.trim()) {
        body.append("proposedSubjectCode", reqForm.proposedSubjectCode.trim());
      }
      if (reqForm.reason.trim()) body.append("reason", reqForm.reason.trim());
      if (proposalFile) body.append("file", proposalFile);

      const response = await fetch("/api/v1/academics/subject-requests", {
        method: "POST",
        credentials: "same-origin",
        body,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.success) {
        const detail = payload?.error?.details?.[0]?.message;
        throw new Error(detail || payload?.error?.message || "Could not submit subject proposal.");
      }
      setReqMessage("Subject proposal submitted for administrator review.");
      setReqForm({
        regulationId: "",
        academicYearId: "",
        semesterId: "",
        proposedSubjectName: "",
        proposedSubjectCode: "",
        reason: "",
      });
      setProposalFile(null);
      if (proposalFileRef.current) proposalFileRef.current.value = "";
      await load();
    } catch (err) {
      setReqError(err.message || "Could not submit subject proposal.");
    } finally {
      setReqBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {departmentLabel ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-sm">
          <p className="text-slate-700">
            Authorized department:{" "}
            <strong className="text-primary">{departmentLabel}</strong>
          </p>
          <span className="text-xs text-slate-500">
            {departmentOfferings.length}{" "}
            {departmentOfferings.length === 1 ? "active subject offering" : "active subject offerings"}{" "}
            across all B.Tech years &amp; semesters
          </span>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {/* SECTION 1 — PRIMARY: Upload Academic Materials */}
      {!loading ? (
        <AcademicResourceUploadForm
          mode="faculty"
          offerings={departmentOfferings}
          unitsByOffering={catalog.unitsByOffering}
          topicsByUnit={catalog.topicsByUnit}
          fixedDepartmentId={approvedDepartmentId}
          fixedDepartmentLabel={departmentLabel}
          structure={structure}
          onSubmitted={load}
        />
      ) : (
        <p className="text-sm text-slate-600">Loading academic upload form...</p>
      )}

      {/* SECTION 2 — DISTINCT: Propose a New Subject */}
      <section
        id="propose-new-subject"
        className="scroll-mt-24 space-y-4 rounded-xl border border-border-subtle bg-background p-5 sm:p-6"
      >
        <div>
          <h2 className="text-lg font-bold text-primary">Propose a New Subject</h2>
          <p className="mt-1 text-sm text-slate-600">
            Subject proposals are separate from resource uploads. If an official subject in your
            approved department is not configured yet, propose it here with an optional supporting
            syllabus document for administrator review. Faculty cannot create or publish official
            academic records directly.
          </p>
        </div>

        {reqError ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {reqError}
          </div>
        ) : null}
        {reqMessage ? (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {reqMessage}
          </div>
        ) : null}

        <form onSubmit={submitSubjectProposal} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="req-dept-fixed" className={labelClass}>
              Department (verified)
            </label>
            <input
              id="req-dept-fixed"
              type="text"
              value={departmentLabel || "Approved department"}
              readOnly
              className={`${inputClass} bg-surface text-slate-600`}
            />
          </div>

          <div>
            <label htmlFor="req-regulation" className={labelClass}>
              Regulation (optional)
            </label>
            <select
              id="req-regulation"
              value={reqForm.regulationId}
              onChange={(e) => setReqForm((prev) => ({ ...prev, regulationId: e.target.value }))}
              className={inputClass}
            >
              <option value="">
                {structure.regulations.length > 0 ? "Select regulation" : "No regulations configured yet"}
              </option>
              {structure.regulations.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.code} · {reg.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="req-year" className={labelClass}>
              B.Tech Year *
            </label>
            <select
              id="req-year"
              value={reqForm.academicYearId}
              onChange={(e) =>
                setReqForm((prev) => ({
                  ...prev,
                  academicYearId: e.target.value,
                  semesterId: "",
                }))
              }
              className={inputClass}
              required
            >
              <option value="">Select year</option>
              {structure.academicYears.map((yr) => (
                <option key={yr.id} value={yr.id}>
                  {yr.label || `Year ${yr.year_number}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="req-sem" className={labelClass}>
              Semester *
            </label>
            <select
              id="req-sem"
              value={reqForm.semesterId}
              disabled={!reqForm.academicYearId}
              onChange={(e) => setReqForm((prev) => ({ ...prev, semesterId: e.target.value }))}
              className={inputClass}
              required
            >
              <option value="">{reqForm.academicYearId ? "Select semester" : "Select year first"}</option>
              {semesterOptions.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.label || `Semester ${sem.semester_number}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="req-subject-name" className={labelClass}>
              Proposed subject name *
            </label>
            <input
              id="req-subject-name"
              type="text"
              value={reqForm.proposedSubjectName}
              onChange={(e) =>
                setReqForm((prev) => ({ ...prev, proposedSubjectName: e.target.value }))
              }
              placeholder="e.g., Data Structures"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label htmlFor="req-subject-code" className={labelClass}>
              Subject code (optional)
            </label>
            <input
              id="req-subject-code"
              type="text"
              value={reqForm.proposedSubjectCode}
              onChange={(e) =>
                setReqForm((prev) => ({ ...prev, proposedSubjectCode: e.target.value }))
              }
              placeholder="Optional official code"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="req-reason" className={labelClass}>
              Supporting details / reason (optional)
            </label>
            <textarea
              id="req-reason"
              rows={2}
              value={reqForm.reason}
              onChange={(e) => setReqForm((prev) => ({ ...prev, reason: e.target.value }))}
              placeholder="Include syllabus reference, unit outline notes, or curriculum context"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="req-supporting-file" className={labelClass}>
              Supporting syllabus / document file (optional PDF, DOCX, PPTX, PNG, JPG up to 15 MB)
            </label>
            <input
              ref={proposalFileRef}
              id="req-supporting-file"
              type="file"
              accept=".pdf,.docx,.pptx,image/png,image/jpeg"
              onChange={handleProposalFileChange}
              className="mt-1.5 block w-full rounded-lg border border-dashed border-border-subtle bg-surface p-3 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground hover:file:bg-primary-hover"
            />
            {proposalFile ? (
              <p className="mt-1.5 text-xs text-slate-700">
                Attached: <strong>{proposalFile.name}</strong> ({formatFileSize(proposalFile.size)})
              </p>
            ) : null}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={reqBusy}
              className="rounded-lg border border-primary bg-surface px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
            >
              {reqBusy ? "Submitting proposal..." : "Submit subject proposal"}
            </button>
          </div>
        </form>

        <div className="space-y-2 border-t border-border-subtle pt-4">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Your subject proposals
          </h3>
          {subjectRequests.length === 0 ? (
            <p className="text-xs text-slate-500">No subject proposals submitted yet.</p>
          ) : (
            <ul className="space-y-2">
              {subjectRequests.map((req) => {
                const statusMeta = PROPOSAL_STATUS_META[req.status] || PROPOSAL_STATUS_META.open;
                return (
                  <li
                    key={req.id}
                    className="rounded-lg border border-border-subtle bg-surface p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-primary">{req.subject}</p>
                        {req.reason ? <p className="text-slate-600">{req.reason}</p> : null}
                        {req.attachment?.originalFilename ? (
                          <p className="text-slate-500">
                            Attachment: {req.attachment.originalFilename}
                            {req.attachment.fileSizeBytes
                              ? ` (${formatFileSize(req.attachment.fileSizeBytes)})`
                              : ""}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                        {req.attachment?.storagePath ? (
                          <ProposalAttachmentButton requestId={req.id} />
                        ) : null}
                      </div>
                    </div>
                    {req.adminFeedback ? (
                      <p className="mt-2 rounded-md border border-border-subtle bg-background px-3 py-2 text-slate-700">
                        <strong>Administrator feedback:</strong> {req.adminFeedback}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* SECTION 3 — Uploaded Academic Material History */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-primary">Resource submission history</h2>
          <span className="text-xs font-medium text-slate-500">
            {items.length} {items.length === 1 ? "submission" : "submissions"}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-600">Loading resources...</p>
        ) : items.length === 0 ? (
          <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
            No academic resources submitted yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const file = (item.resource_files || [])[0] || null;
              const latestReview = (item.content_reviews || []).find(
                (r) => r.decision && r.decision !== "pending"
              );
              const badgeClass =
                PUBLICATION_STATUS_BADGE_CLASSES[item.publication_status] ||
                "border-border-subtle bg-surface text-slate-700";

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-border-subtle bg-background p-4 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-primary">{item.title}</p>
                      <p className="text-xs text-slate-600">
                        {getResourceCategoryLabel(item.resource_type, true)} ·{" "}
                        {getSourceOriginLabel(item.source_origin)}
                        {item.academic_year_label ? ` · ${item.academic_year_label}` : ""}
                      </p>
                      <p className="text-xs text-slate-500">{formatResourcePath(item)}</p>
                      {file ? (
                        <p className="text-xs text-slate-500">
                          File: {file.original_filename}
                          {file.file_size_bytes ? ` (${formatFileSize(file.file_size_bytes)})` : ""}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                        {getPublicationStatusLabel(item.publication_status)}
                      </span>
                      {file ? <ResourceDownloadButton resourceId={item.id} label="Preview file" /> : null}
                    </div>
                  </div>
                  {latestReview?.comments ? (
                    <p
                      className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                        item.publication_status === "rejected"
                          ? "border-red-200 bg-red-50 text-red-800"
                          : "border-border-subtle bg-surface text-slate-700"
                      }`}
                    >
                      <strong>Reviewer note:</strong> {latestReview.comments}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
