import { AppError } from "@/server/errors";
import {
  assertAdmin,
  assertFacultyApproved,
  assertFacultyDepartmentOfferingAccess,
  assertStudent,
  assertActiveProfile,
} from "@/server/policies/authPolicies";
import * as contentRepository from "@/server/repositories/contentRepository";
import * as userRepository from "@/server/repositories/userRepository";
import * as academicRepository from "@/server/repositories/academicRepository";

function getRepo(deps) {
  return deps?.contentRepo || contentRepository;
}

function getUserRepo(deps) {
  return deps?.userRepo || userRepository;
}

function getAcademicRepo(deps) {
  return deps?.academicRepo || academicRepository;
}

function canManageContent(context) {
  if (context.role === "admin") return true;
  if (context.role === "faculty" && context.facultyProfile?.approval_status === "approved") return true;
  return false;
}

function assertCanManageContent(context) {
  if (!canManageContent(context)) {
    throw new AppError("FORBIDDEN_ROLE", "You do not have permission to manage academic content.", { status: 403 });
  }
}

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

async function assertAcademicHierarchyForSubmission({ subjectOfferingId, syllabusUnitId, topicId, repo }) {
  if (syllabusUnitId && typeof repo.findSyllabusUnitById === "function") {
    const unit = await repo.findSyllabusUnitById(syllabusUnitId);
    if (!unit || unit.subject_offering_id !== subjectOfferingId) {
      throw new AppError(
        "INVALID_ACADEMIC_SELECTION",
        "The selected syllabus unit does not belong to the chosen subject offering.",
        { status: 400 }
      );
    }
  }
  if (topicId && typeof repo.findTopicById === "function") {
    const topic = await repo.findTopicById(topicId);
    if (!topic) {
      throw new AppError(
        "INVALID_ACADEMIC_SELECTION",
        "The selected topic does not exist.",
        { status: 400 }
      );
    }
    if (syllabusUnitId && topic.syllabus_unit_id !== syllabusUnitId) {
      throw new AppError(
        "INVALID_ACADEMIC_SELECTION",
        "The selected topic does not belong to the chosen syllabus unit.",
        { status: 400 }
      );
    }
  }
}

async function assertFacultyScopeIfNeeded(context, subjectOfferingId, repo) {
  if (context.role !== "faculty") return;
  assertFacultyApproved(context);
  if (!subjectOfferingId) {
    throw new AppError("VALIDATION_ERROR", "Subject offering is required.", { status: 400 });
  }
  const offering =
    typeof repo.findSubjectOfferingById === "function"
      ? await repo.findSubjectOfferingById(subjectOfferingId)
      : null;
  assertFacultyDepartmentOfferingAccess(context, offering);
}

function parseMissingSubjectPayload(row) {
  try {
    const parsed = JSON.parse(row.description || "{}");
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // Plain text fallback if legacy record.
  }
  return { reason: row.description || "" };
}

function normalizeKey(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

const VALID_REVIEW_DECISIONS = ["approve", "reject", "changes_requested"];

function assertValidReviewDecision(decision) {
  if (!VALID_REVIEW_DECISIONS.includes(decision)) {
    throw new AppError("VALIDATION_ERROR", "Invalid review decision.", { status: 400 });
  }
}

function reviewPublicationStatus(decision) {
  return decision === "approve" ? "approved" : decision === "changes_requested" ? "draft" : "rejected";
}

function reviewDecisionValue(decision) {
  return decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "changes_requested";
}

export async function submitMissingSubjectRequestService({ context, input, file = null, deps }) {
  assertFacultyApproved(context);
  const approvedDepartmentId = context.facultyProfile?.primary_department_id;
  if (!approvedDepartmentId) {
    throw new AppError(
      "FORBIDDEN_DEPARTMENT",
      "Your faculty profile is missing an approved department. Contact an administrator.",
      { status: 403 }
    );
  }

  const academicRepo = getAcademicRepo(deps);
  const structure = await academicRepo.listActiveAcademicStructure();
  const department = (structure.departments || []).find((d) => d.id === approvedDepartmentId);
  const year = (structure.academicYears || []).find((y) => y.id === input.academicYearId);
  const semester = (structure.semesters || []).find(
    (s) => s.id === input.semesterId && (!year || s.academic_year_id === year.id)
  );
  if (!year) {
    throw new AppError("INVALID_ACADEMIC_SELECTION", "Selected B.Tech year is not valid.", {
      status: 400,
    });
  }
  if (!semester) {
    throw new AppError(
      "INVALID_ACADEMIC_SELECTION",
      "Selected semester is not valid for the chosen B.Tech year.",
      { status: 400 }
    );
  }
  let regulation = null;
  if (input.regulationId) {
    regulation = (structure.regulations || []).find((r) => r.id === input.regulationId);
    if (!regulation) {
      throw new AppError("INVALID_ACADEMIC_SELECTION", "Selected regulation is not valid.", {
        status: 400,
      });
    }
  }

  const repo = getRepo(deps);
  const existingOpen = await repo.listMissingSubjectRequests({
    departmentId: approvedDepartmentId,
  });
  const targetName = normalizeKey(input.proposedSubjectName);
  const targetCode = normalizeKey(input.proposedSubjectCode);
  const duplicate = (existingOpen || []).find((row) => {
    if (!["open", "in_review"].includes(row.status)) return false;
    const meta = parseMissingSubjectPayload(row);
    if (meta.semesterId !== input.semesterId) return false;
    const sameName = targetName && normalizeKey(meta.proposedSubjectName) === targetName;
    const sameCode = targetCode && normalizeKey(meta.proposedSubjectCode) === targetCode;
    return sameName || sameCode;
  });
  if (duplicate) {
    throw new AppError(
      "DUPLICATE_REQUEST",
      "An open request for this subject already exists in your department for this semester.",
      { status: 409 }
    );
  }

  const deptLabel = department ? `${department.code} · ${department.name}` : approvedDepartmentId;
  const yearLabel = year.label || `Year ${year.year_number}`;
  const semesterLabel = semester.label || `Semester ${semester.semester_number}`;
  const regulationLabel = regulation ? `${regulation.code} · ${regulation.name}` : null;
  const codeSuffix = input.proposedSubjectCode ? ` (${input.proposedSubjectCode})` : "";
  const subjectTitle = `[${department?.code || "DEPT"}] ${yearLabel} · ${semesterLabel} — ${input.proposedSubjectName}${codeSuffix}`;

  let attachment = null;
  if (file) {
    await repo.uploadStorageFile({
      bucketName: "academic-resources",
      storagePath: file.storagePath,
      fileBuffer: file.buffer,
      mimeType: file.mimeType,
    });
    attachment = {
      bucketName: "academic-resources",
      storagePath: file.storagePath,
      originalFilename: file.originalFilename,
      mimeType: file.mimeType,
      fileSizeBytes: file.fileSizeBytes,
      checksumSha256: file.checksumSha256 || null,
    };
  }

  const metadata = {
    departmentId: approvedDepartmentId,
    departmentLabel: deptLabel,
    regulationId: regulation?.id || null,
    regulationLabel,
    academicYearId: year.id,
    yearLabel,
    semesterId: semester.id,
    semesterLabel,
    proposedSubjectName: input.proposedSubjectName,
    proposedSubjectCode: input.proposedSubjectCode || null,
    reason: input.reason || null,
    attachment,
    adminFeedback: null,
  };

  const created = await repo.createMissingSubjectRequest({
    profileId: context.profile.id,
    contactEmail: context.profile.email || context.email,
    departmentId: approvedDepartmentId,
    subject: subjectTitle.slice(0, 200),
    description: JSON.stringify(metadata),
  });

  if (typeof repo.writeAuditLog === "function") {
    try {
      await repo.writeAuditLog({
        actorProfileId: context.profile.id,
        actorRole: "faculty",
        action: "subject_request.created",
        targetTable: "support_requests",
        targetId: created.id,
        metadata: {
          departmentId: approvedDepartmentId,
          semesterId: semester.id,
          proposedSubjectName: input.proposedSubjectName,
          proposedSubjectCode: input.proposedSubjectCode || null,
        },
      });
    } catch {
      // Non-blocking audit fallback.
    }
  }

  return {
    item: {
      id: created.id,
      subject: created.subject,
      status: created.status,
      createdAt: created.created_at,
      ...metadata,
    },
  };
}

export async function listMissingSubjectRequestsService({ context, filters = {}, deps }) {
  assertActiveProfile(context);
  if (context.role !== "admin" && context.role !== "faculty") {
    throw new AppError("FORBIDDEN_ROLE", "Faculty or administrator access required.", {
      status: 403,
    });
  }
  if (context.role === "faculty") {
    assertFacultyApproved(context);
  }
  const repo = getRepo(deps);
  const queryFilters = {
    status: filters.status || undefined,
    departmentId:
      context.role === "admin"
        ? filters.departmentId || undefined
        : context.facultyProfile?.primary_department_id || undefined,
    profileId: context.role === "faculty" ? context.profile.id : undefined,
  };
  const rows = await repo.listMissingSubjectRequests(queryFilters);
  return {
    items: (rows || []).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const meta = parseMissingSubjectPayload(row);
      return {
        id: row.id,
        subject: row.subject,
        status: row.status,
        createdAt: row.created_at,
        requestedByName: profile?.full_name || "Faculty",
        requestedByEmail: context.role === "admin" ? row.contact_email : undefined,
        departmentId: row.related_entity_id,
        ...meta,
      };
    }),
  };
}

export async function updateMissingSubjectRequestStatusService({ context, requestId, input, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const existing = await repo.findMissingSubjectRequestById(requestId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Subject request was not found.", { status: 404 });
  }
  const existingMeta = parseMissingSubjectPayload(existing);
  const updatedMeta = {
    ...existingMeta,
    adminFeedback:
      input.adminFeedback !== undefined ? input.adminFeedback || null : existingMeta.adminFeedback || null,
    reviewedAt: new Date().toISOString(),
  };
  const updated = await repo.updateMissingSubjectRequestStatus({
    requestId,
    status: input.status,
    resolvedBy: context.profile.id,
    description: JSON.stringify(updatedMeta),
  });
  if (typeof repo.writeAuditLog === "function") {
    try {
      await repo.writeAuditLog({
        actorProfileId: context.profile.id,
        actorRole: "admin",
        action: "subject_request.status_updated",
        targetTable: "support_requests",
        targetId: requestId,
        metadata: { status: input.status, hasFeedback: Boolean(input.adminFeedback) },
      });
    } catch {
      // Non-blocking audit fallback.
    }
  }
  const userRepo = getUserRepo(deps);
  if (existing.profile_id && typeof userRepo.createNotification === "function") {
    try {
      const feedbackNote = input.adminFeedback ? ` Note: ${input.adminFeedback}` : "";
      await userRepo.createNotification({
        recipientProfileId: existing.profile_id,
        category: "system",
        title: "Subject proposal update",
        message: `Your subject proposal "${existing.subject}" is now marked ${input.status.replace("_", " ")}.${feedbackNote}`,
        actionUrl: "/faculty/resources",
      });
    } catch {
      // Non-blocking notification fallback.
    }
  }
  return { item: { id: updated.id, status: updated.status, adminFeedback: updatedMeta.adminFeedback } };
}

export async function getMissingSubjectRequestAttachmentUrlService({ context, requestId, deps }) {
  assertActiveProfile(context);
  const repo = getRepo(deps);
  const existing = await repo.findMissingSubjectRequestById(requestId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Subject proposal was not found.", { status: 404 });
  }
  if (context.role !== "admin" && existing.profile_id !== context.profile.id) {
    throw new AppError("FORBIDDEN", "You do not have access to this supporting document.", {
      status: 403,
    });
  }
  const meta = parseMissingSubjectPayload(existing);
  const attachment = meta?.attachment;
  if (!attachment?.storagePath) {
    throw new AppError("NOT_FOUND", "No supporting document is attached to this proposal.", {
      status: 404,
    });
  }
  const url = await repo.createSignedStorageUrl({
    bucketName: attachment.bucketName || "academic-resources",
    storagePath: attachment.storagePath,
    expiresInSeconds: 300,
  });
  return { url, file: attachment };
}

export async function submitResourceService({ context, input, file, deps }) {
  assertActiveProfile(context);
  assertCanManageContent(context);
  const repo = getRepo(deps);

  // Department-based authorization: faculty may submit for any active offering in their approved department.
  await assertFacultyScopeIfNeeded(context, input.subjectOfferingId, repo);

  // Validate parent-child unit/topic relationships when provided.
  await assertAcademicHierarchyForSubmission({
    subjectOfferingId: input.subjectOfferingId,
    syllabusUnitId: input.syllabusUnitId || null,
    topicId: input.topicId || null,
    repo,
  });

  // Faculty submissions always enter pending_review; only admins may choose draft or publish directly.
  const isAdmin = context.role === "admin";
  const publicationStatus =
    isAdmin && input.publicationStatus && ["draft", "pending_review", "approved"].includes(input.publicationStatus)
      ? input.publicationStatus
      : "pending_review";

  const nowIso = new Date().toISOString();
  const resource = await repo.createResource({
    subjectOfferingId: input.subjectOfferingId,
    syllabusUnitId: input.syllabusUnitId || null,
    topicId: input.topicId || null,
    title: input.title,
    description: input.description || null,
    resourceType: input.resourceType,
    sourceOrigin: input.sourceOrigin,
    publicationStatus,
    createdBy: context.profile.id,
    academicYearLabel: input.academicYearLabel || null,
    sourceReference: input.sourceReference || null,
    approvedBy: publicationStatus === "approved" ? context.profile.id : null,
    publishedAt: publicationStatus === "approved" ? nowIso : null,
  });

  if (
    input.resourceType === "question_paper" &&
    input.examYear &&
    typeof repo.upsertQuestionPaperMetadata === "function"
  ) {
    await repo.upsertQuestionPaperMetadata({
      resourceId: resource.id,
      subjectOfferingId: input.subjectOfferingId,
      examYear: input.examYear,
      examMonth: input.examMonth || null,
      examType: input.examType || "unknown",
      paperCode: input.paperCode || null,
    });
  }

  if (
    input.resourceType === "important_questions" &&
    typeof repo.upsertImportantQuestionSetMetadata === "function"
  ) {
    await repo.upsertImportantQuestionSetMetadata({
      resourceId: resource.id,
      subjectOfferingId: input.subjectOfferingId,
      syllabusUnitId: input.syllabusUnitId || null,
      classification: input.classification || "unit_wise",
    });
  }

  if (file) {
    await repo.uploadStorageFile({
      bucketName: "academic-resources",
      storagePath: file.storagePath,
      fileBuffer: file.buffer,
      mimeType: file.mimeType,
    });
    await repo.createResourceFile({
      resourceId: resource.id,
      bucketName: "academic-resources",
      storagePath: file.storagePath,
      originalFilename: file.originalFilename,
      mimeType: file.mimeType,
      fileSizeBytes: file.fileSizeBytes,
      checksumSha256: file.checksumSha256 || null,
      uploadedBy: context.profile.id,
    });
  }

  await repo.createContentReview({
    entityType: "resource",
    entityId: resource.id,
    submittedBy: context.profile.id,
    reviewerId: publicationStatus === "approved" ? context.profile.id : null,
    decision: publicationStatus === "approved" ? "approved" : "pending",
    comments: publicationStatus === "approved" ? "Published by administrator." : null,
    reviewedAt: publicationStatus === "approved" ? nowIso : null,
  });

  if (typeof repo.writeAuditLog === "function") {
    try {
      await repo.writeAuditLog({
        actorProfileId: context.profile.id,
        actorRole: context.role,
        action: publicationStatus === "approved" ? "resource.published_by_admin" : "resource.submitted",
        targetTable: "resources",
        targetId: resource.id,
        metadata: {
          subjectOfferingId: input.subjectOfferingId,
          resourceType: input.resourceType,
          publicationStatus,
          hasFile: Boolean(file),
        },
      });
    } catch {
      // Non-blocking audit fallback for minimal test mocks.
    }
  }

  return { item: resource };
}

export async function updateResourceService({ context, resourceId, input, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const existing = await repo.findResourceById(resourceId);
  if (!existing) throw new AppError("NOT_FOUND", "Resource not found.", { status: 404 });

  const changes = {};
  if (input.title !== undefined) changes.title = input.title;
  if (input.description !== undefined) changes.description = input.description;
  if (input.resourceType !== undefined) changes.resource_type = input.resourceType;
  if (input.sourceOrigin !== undefined) changes.source_origin = input.sourceOrigin;
  if (input.academicYearLabel !== undefined) changes.academic_year_label = input.academicYearLabel;
  if (input.sourceReference !== undefined) changes.source_reference = input.sourceReference;
  if (input.publicationStatus !== undefined) {
    changes.publication_status = input.publicationStatus;
    if (input.publicationStatus === "approved") {
      changes.approved_by = context.profile.id;
      changes.published_at = existing.published_at || new Date().toISOString();
    }
  }
  const updated = await repo.updateResource(resourceId, changes);

  if (typeof repo.writeAuditLog === "function") {
    try {
      await repo.writeAuditLog({
        actorProfileId: context.profile.id,
        actorRole: "admin",
        action: "resource.updated",
        targetTable: "resources",
        targetId: resourceId,
        metadata: { fields: Object.keys(changes), publicationStatus: updated.publication_status },
      });
    } catch {
      // Non-blocking audit fallback.
    }
  }

  return { item: updated };
}

export async function reviewResourceService({ context, resourceId, input, deps }) {
  assertAdmin(context);
  assertValidReviewDecision(input?.decision);
  const repo = getRepo(deps);
  const resource = await repo.findResourceById(resourceId);
  if (!resource) throw new AppError("NOT_FOUND", "Resource not found.", { status: 404 });
  if (resource.publication_status !== "pending_review") {
    throw new AppError("INVALID_STATE", "This resource is not awaiting review.", { status: 409 });
  }
  const status = reviewPublicationStatus(input.decision);
  const decision = reviewDecisionValue(input.decision);
  const updated = await repo.updateResourceStatus({
    resourceId,
    status,
    reviewerId: context.profile.id,
  });
  try {
    await repo.createContentReview({
      entityType: "resource",
      entityId: resourceId,
      submittedBy: resource.created_by,
      reviewerId: context.profile.id,
      decision,
      comments: input.comments || null,
      reviewedAt: new Date().toISOString(),
    });
  } catch (error) {
    // Roll back the publication-state change so a failed review record cannot
    // leave an inconsistent resource state behind.
    try {
      await repo.updateResourceStatus({
        resourceId,
        status: "pending_review",
        reviewerId: null,
      });
    } catch {
      // Preserve the original persistence error.
    }
    throw error;
  }
  const userRepo = getUserRepo(deps);
  try {
    await userRepo.createNotification({ recipientProfileId: resource.created_by, category: "approval", title: "Resource review update", message: `Your resource "${resource.title}" was ${status}.`, actionUrl: "/faculty/resources" });
  } catch {
    // Notification helper may not exist; ignore.
  }
  return { item: updated };
}

export async function submitQuestionService({ context, input, deps }) {
  assertActiveProfile(context);
  assertCanManageContent(context);
  const repo = getRepo(deps);
  await assertFacultyScopeIfNeeded(context, input.subjectOfferingId, repo);
  const question = await repo.createQuestion({
    subjectOfferingId: input.subjectOfferingId,
    syllabusUnitId: input.syllabusUnitId || null,
    questionType: input.questionType,
    sourceOrigin: input.sourceOrigin,
    difficultyLevel: input.difficultyLevel || null,
    promptText: input.promptText,
    marks: input.marks || 0,
    publicationStatus: "pending_review",
    createdBy: context.profile.id,
    topicIds: input.topicIds || [],
    options: input.options || [],
  });
  await repo.createContentReview({
    entityType: "question",
    entityId: question.id,
    submittedBy: context.profile.id,
    decision: "pending",
  });
  return { item: question };
}

export async function reviewQuestionService({ context, questionId, input, deps }) {
  assertAdmin(context);
  assertValidReviewDecision(input?.decision);
  const repo = getRepo(deps);
  const question = await repo.findQuestionById(questionId);
  if (!question) throw new AppError("NOT_FOUND", "Question not found.", { status: 404 });
  if (question.publication_status !== "pending_review") {
    throw new AppError("INVALID_STATE", "This question is not awaiting review.", { status: 409 });
  }
  const status = reviewPublicationStatus(input.decision);
  const decision = reviewDecisionValue(input.decision);
  const updated = await repo.updateQuestionStatus({ questionId, status, reviewerId: context.profile.id });
  try {
    await repo.createContentReview({
      entityType: "question",
      entityId: questionId,
      submittedBy: question.created_by,
      reviewerId: context.profile.id,
      decision,
      comments: input.comments || null,
      reviewedAt: new Date().toISOString(),
    });
  } catch (error) {
    try {
      await repo.updateQuestionStatus({ questionId, status: "pending_review", reviewerId: null });
    } catch {
      // Preserve the original persistence error.
    }
    throw error;
  }
  return { item: updated };
}

export async function submitAnswerService({ context, input, deps }) {
  assertActiveProfile(context);
  assertCanManageContent(context);
  const repo = getRepo(deps);
  const answer = await repo.createAnswer({
    questionId: input.questionId,
    answerText: input.answerText,
    explanation: input.explanation || null,
    supportingResourceId: input.supportingResourceId || null,
    publicationStatus: "pending_review",
    createdBy: context.profile.id,
  });
  await repo.createContentReview({
    entityType: "answer",
    entityId: answer.id,
    submittedBy: context.profile.id,
    decision: "pending",
  });
  return { item: answer };
}

export async function reviewAnswerService({ context, answerId, input, deps }) {
  assertAdmin(context);
  assertValidReviewDecision(input?.decision);
  const repo = getRepo(deps);
  const status = reviewPublicationStatus(input.decision);
  const decision = reviewDecisionValue(input.decision);
  const updated = await repo.updateAnswerStatus({ answerId, status, reviewerId: context.profile.id });
  try {
    await repo.createContentReview({
      entityType: "answer",
      entityId: answerId,
      submittedBy: updated.created_by,
      reviewerId: context.profile.id,
      decision,
      comments: input.comments || null,
      reviewedAt: new Date().toISOString(),
    });
  } catch (error) {
    try {
      await repo.updateAnswerStatus({ answerId, status: "pending_review", reviewerId: null });
    } catch {
      // Preserve the original persistence error.
    }
    throw error;
  }
  return { item: updated };
}

export async function createAssessmentService({ context, input, deps }) {
  assertActiveProfile(context);
  assertCanManageContent(context);
  const repo = getRepo(deps);
  await assertFacultyScopeIfNeeded(context, input.subjectOfferingId, repo);
  // validate questions exist and approved? Allow any existing.
  const assessment = await repo.createAssessment({
    subjectOfferingId: input.subjectOfferingId,
    topicId: input.topicId || null,
    title: input.title,
    assessmentType: input.assessmentType || "topic_practice",
    durationMinutes: input.durationMinutes || 30,
    totalMarks: input.totalMarks || 0,
    publicationStatus: "pending_review",
    createdBy: context.profile.id,
    questionIds: input.questionIds,
  });
  await repo.createContentReview({
    entityType: "assessment",
    entityId: assessment.id,
    submittedBy: context.profile.id,
    decision: "pending",
  });
  return { item: assessment };
}

export async function reviewAssessmentService({ context, assessmentId, input, deps }) {
  assertAdmin(context);
  assertValidReviewDecision(input?.decision);
  const repo = getRepo(deps);
  const status = reviewPublicationStatus(input.decision);
  const decision = reviewDecisionValue(input.decision);
  const updated = await repo.updateAssessmentStatus({ assessmentId, status, reviewerId: context.profile.id });
  try {
    await repo.createContentReview({
      entityType: "assessment",
      entityId: assessmentId,
      submittedBy: updated.created_by,
      reviewerId: context.profile.id,
      decision,
      comments: input.comments || null,
      reviewedAt: new Date().toISOString(),
    });
  } catch (error) {
    try {
      await repo.updateAssessmentStatus({ assessmentId, status: "pending_review", reviewerId: null });
    } catch {
      // Preserve the original persistence error.
    }
    throw error;
  }
  return { item: updated };
}

export async function startPracticeAttemptService({ context, input, deps }) {
  assertStudent(context);
  const repo = getRepo(deps);
  const assessment = await repo.findAssessmentById(input.assessmentId);
  if (!assessment || assessment.publication_status !== "approved") {
    throw new AppError("NOT_FOUND", "Published assessment not found.", { status: 404 });
  }
  const userRepo = getUserRepo(deps);
  const studentProfile = await userRepo.findStudentProfile(context.profile.id);
  if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
  const attempt = await repo.createAssessmentAttempt({
    assessmentId: input.assessmentId,
    studentProfileId: studentProfile.id,
    maxScore: Number(assessment.total_marks || 0),
  });
  return { item: attempt };
}

export async function submitPracticeAnswerService({ context, input, deps }) {
  assertStudent(context);
  const repo = getRepo(deps);
  const question = await repo.findQuestionById(input.questionId);
  if (!question) throw new AppError("NOT_FOUND", "Question not found.", { status: 404 });
  let isCorrect = null;
  let marksAwarded = 0;
  if (question.question_type === "mcq" && input.selectedOptionId) {
    const option = (question.question_options || []).find((o) => o.id === input.selectedOptionId);
    isCorrect = Boolean(option?.is_correct);
    if (isCorrect) marksAwarded = Number(question.marks || 0);
  }
  const answer = await repo.submitAttemptAnswer({
    attemptId: input.attemptId,
    questionId: input.questionId,
    selectedOptionId: input.selectedOptionId || null,
    textResponse: input.textResponse || null,
    isCorrect,
    marksAwarded,
  });
  return { item: answer, isCorrect };
}

export async function finalizePracticeAttemptService({ context, attemptId, deps }) {
  assertStudent(context);
  const repo = getRepo(deps);
  const attempt = await repo.findAssessmentAttemptById(attemptId);
  if (!attempt) throw new AppError("NOT_FOUND", "Attempt not found.", { status: 404 });
  const userRepo = getUserRepo(deps);
  const studentProfile = await userRepo.findStudentProfile(context.profile.id);
  if (!studentProfile || studentProfile.id !== attempt.student_profile_id) {
    throw new AppError("FORBIDDEN", "You cannot finalize this attempt.", { status: 403 });
  }
  const answers = await repo.listAttemptAnswers(attemptId);
  const assessment = await repo.findAssessmentById(attempt.assessment_id);
  const questions = await repo.listQuestions({}); // fallback; filter by assessment
  const assessmentQuestionIds = new Set((assessment?.assessment_questions || []).map((q) => q.question_id));
  const relevantQuestions = questions.filter((q) => assessmentQuestionIds.has(q.id));
  const maxScore = relevantQuestions.reduce((sum, q) => sum + Number(q.marks || 0), 0) || Number(attempt.max_score || 0);
  const score = answers.reduce((sum, a) => sum + Number(a.marks_awarded || 0), 0);
  const accuracyPct = maxScore > 0 ? Math.min(100, (score / maxScore) * 100) : 0;
  const finalized = await repo.finalizeAssessmentAttempt({
    attemptId,
    score,
    maxScore,
    accuracyPct,
  });

  // Recompute topic performance.
  const topicStats = new Map();
  for (const answer of answers) {
    const question = relevantQuestions.find((q) => q.id === answer.question_id);
    if (!question) continue;
    const topicIds = (question.question_topic_mappings || []).map((m) => m.topic_id);
    // fallback to syllabus? If no mapping, skip.
    for (const topicId of topicIds) {
      const current = topicStats.get(topicId) || { attempts: 0, correct: 0, total: 0 };
      current.attempts += 1; // per question attempt
      current.total += 1;
      if (answer.is_correct === true) current.correct += 1;
      topicStats.set(topicId, current);
    }
  }
  // Existing performance to compute previous accuracy and repeated mistakes.
  const existing = await userRepo.listTopicPerformanceByStudent(studentProfile.id);
  const existingByTopic = new Map(existing.map((row) => [row.topic_id, row]));
  await repo.deleteLearningRecommendationsByStudent(studentProfile.id);
  for (const [topicId, stats] of topicStats.entries()) {
    const prior = existingByTopic.get(topicId);
    const accuracy = stats.total > 0 ? (stats.correct / stats.total) * 100 : 0;
    const mastery = accuracy >= 80 ? "on_track" : accuracy >= 50 ? "revise_reassess" : "needs_practice";
    const repeated = prior && prior.accuracy_pct > accuracy ? (prior.repeated_mistake_count || 0) + 1 : (prior?.repeated_mistake_count || 0);
    await repo.upsertTopicPerformance({
      studentProfileId: studentProfile.id,
      topicId,
      attemptsCount: (prior?.attempts_count || 0) + stats.attempts,
      correctCount: (prior?.correct_count || 0) + stats.correct,
      totalQuestions: (prior?.total_questions || 0) + stats.total,
      accuracyPct: accuracy,
      previousAccuracyPct: prior?.accuracy_pct ?? null,
      repeatedMistakeCount: repeated,
      masteryStatus: mastery,
    });
    if (accuracy < 80) {
      await repo.createLearningRecommendation({
        studentProfileId: studentProfile.id,
        topicId,
        priorityScore: Math.max(1, 100 - accuracy),
        recommendationType: accuracy < 50 ? "practice_again" : "review_notes",
        rationaleText: `Accuracy is ${accuracy.toFixed(1)}%. ${accuracy < 50 ? "Practice more questions." : "Review notes and reassess."}`,
      });
    }
  }
  return { item: finalized, score, maxScore, accuracyPct };
}

export async function generateStudyPlanService({ context, input, deps }) {
  assertStudent(context);
  const userRepo = getUserRepo(deps);
  const repo = getRepo(deps);
  const academicRepo = getAcademicRepo(deps);
  const studentProfile = await userRepo.findStudentProfile(context.profile.id);
  if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
  const catalog = await academicRepo.listAcademicCatalog();
  const offerings = (catalog.offerings || []).filter((offering) => {
    const subject = first(offering.subjects);
    if (input.subjectOfferingIds?.length) return input.subjectOfferingIds.includes(offering.id);
    // Match student's regulation and semester.
    return offering.regulation_id === studentProfile.regulation_id && offering.semester_id === studentProfile.semester_id;
  });
  if (offerings.length === 0) {
    throw new AppError("NO_SUBJECTS", "No subject offerings are available for your profile.", { status: 400 });
  }
  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (endDate < startDate) throw new AppError("VALIDATION_ERROR", "End date must be after start date.", { status: 400 });
  const days = Math.max(1, Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1);
  const dailyMinutes = Math.round((input.dailyStudyHours || 2) * 60);
  const examDate = input.examDate ? new Date(input.examDate) : endDate;
  const topics = [];
  for (const offering of offerings) {
    const units = catalog.unitsByOffering?.[offering.id] || [];
    for (const unit of units) {
      const unitTopics = catalog.topicsByUnit?.[unit.id] || [];
      for (const topic of unitTopics) {
        topics.push({ offering, topic });
      }
    }
    if (topics.length === 0) {
      // fallback: create one task per offering
      topics.push({ offering, topic: null });
    }
  }
  // Prioritize topics by exam urgency and weakness (placeholder weakness 0.5)
  const ranked = topics.map((entry, index) => ({
    ...entry,
    priorityRank: index + 1,
    weakness: 0.5,
    urgency: Math.max(1, Math.ceil((examDate - startDate) / (1000 * 60 * 60 * 24))),
  })).sort((a, b) => (b.urgency * b.weakness) - (a.urgency * a.weakness));
  ranked.forEach((entry, index) => { entry.priorityRank = index + 1; });

  const items = ranked.map((entry) => ({
    subjectOfferingId: entry.offering.id,
    topicId: entry.topic?.id || null,
    priorityRank: entry.priorityRank,
    targetMinutes: Math.max(15, Math.round(dailyMinutes / Math.max(1, ranked.length))),
  }));

  const tasks = [];
  let taskIndex = 0;
  const totalTasks = Math.min(ranked.length * 2, days * 2);
  for (let day = 0; day < days && tasks.length < totalTasks; day += 1) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + day);
    const dateStr = date.toISOString().slice(0, 10);
    const dayEntries = ranked.slice(day % ranked.length, day % ranked.length + 1);
    for (const entry of dayEntries) {
      tasks.push({
        studyPlanItemId: null,
        topicId: entry.topic?.id || null,
        title: entry.topic ? `Study: ${entry.topic.title}` : `Study: ${first(entry.offering.subjects)?.name || "Subject"}`,
        taskType: "study",
        scheduledDate: dateStr,
        plannedMinutes: Math.max(15, Math.round(dailyMinutes / Math.max(1, dayEntries.length))),
      });
      taskIndex += 1;
    }
  }
  const plan = await repo.createStudyPlan({
    studentProfileId: studentProfile.id,
    title: input.title || `Study plan ${input.startDate} to ${input.endDate}`,
    startDate: input.startDate,
    endDate: input.endDate,
    generationMode: "rule_based",
    items,
    tasks,
  });
  return { item: plan };
}

export async function updateStudyTaskStatusService({ context, taskId, input, deps }) {
  assertStudent(context);
  const userRepo = getUserRepo(deps);
  const repo = getRepo(deps);
  const studentProfile = await userRepo.findStudentProfile(context.profile.id);
  // Verify task belongs to student via plan.
  const plans = await userRepo.listStudyPlansByStudent(studentProfile.id);
  const planIds = new Set(plans.map((p) => p.id));
  // Need task lookup; repository has no find task. List all tasks for plans.
  let task = null;
  for (const plan of plans) {
    const tasks = await userRepo.listStudyTasksByPlan(plan.id);
    const found = tasks.find((t) => t.id === taskId);
    if (found) { task = found; break; }
  }
  if (!task || !planIds.has(task.study_plan_id)) {
    throw new AppError("NOT_FOUND", "Study task not found.", { status: 404 });
  }
  const updated = await repo.updateStudyTaskStatus({ taskId, status: input.status, rescheduleCount: task.reschedule_count || 0 });
  return { item: updated };
}

export async function createPersonalExamService({ context, input, deps }) {
  assertStudent(context);
  const userRepo = getUserRepo(deps);
  const repo = getRepo(deps);
  const studentProfile = await userRepo.findStudentProfile(context.profile.id);
  if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
  const exam = await repo.createExamSchedule({
    scheduleSource: "student_personal",
    institutionId: input.institutionId || studentProfile.institution_id,
    subjectOfferingId: input.subjectOfferingId || null,
    studentProfileId: studentProfile.id,
    examTitle: input.examTitle,
    examDate: input.examDate,
    examType: input.examType || null,
    createdBy: context.profile.id,
  });
  return { item: exam };
}

export async function listUsersService({ context, filters, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const userRepo = getUserRepo(deps);
  const profiles = await repo.listProfilesForAdmin(filters || {});
  const items = await Promise.all(profiles.map(async (profile) => {
    const roles = await userRepo.findActiveRolesForProfile(profile.id);
    const studentProfile = await userRepo.findStudentProfile(profile.id);
    const facultyProfile = await userRepo.findFacultyProfile(profile.id);
    return {
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      accountStatus: profile.account_status,
      emailVerified: profile.email_verified === true,
      roles: roles.map((r) => r.code),
      studentProfileId: studentProfile?.id || null,
      facultyProfileId: facultyProfile?.id || null,
      facultyApprovalStatus: facultyProfile?.approval_status || null,
      createdAt: profile.created_at || null,
    };
  }));
  return { items };
}

export async function updateUserStatusService({ context, profileId, input, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const userRepo = getUserRepo(deps);
  const profile = await userRepo.findProfileById(profileId);
  if (!profile) throw new AppError("NOT_FOUND", "User not found.", { status: 404 });
  if (input.accountStatus !== "active") {
    if (profileId === context.profile.id) {
      throw new AppError(
        "FORBIDDEN_SELF_MODIFICATION",
        "Administrators cannot suspend or deactivate their own account.",
        { status: 403 }
      );
    }
    const targetRoles = await userRepo.findActiveRolesForProfile(profileId);
    if (targetRoles.some((role) => role.code === "admin")) {
      throw new AppError(
        "PROTECTED_ADMIN_ACCOUNT",
        "Administrator accounts cannot be suspended or deactivated from user management.",
        { status: 403 }
      );
    }
  }
  const updated = await repo.updateProfileStatus(profileId, input.accountStatus);
  await userRepo.findProfileById(profileId); // no-op ensure
  // audit
  try { await repo.writeAuditLog({ actorProfileId: context.profile.id, actorRole: "admin", action: "user.status_changed", targetTable: "profiles", targetId: profileId, metadata: { accountStatus: input.accountStatus } }); } catch { /* audit failure should not hide status change */ }
  return { item: updated };
}

export async function listAuditLogsService({ context, filters, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const items = await repo.listAuditLogs(filters || {});
  return { items };
}

export async function listSystemSettingsService({ context, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const items = await repo.listSystemSettings();
  return { items };
}

export async function updateSystemSettingService({ context, input, deps }) {
  assertAdmin(context);
  const repo = getRepo(deps);
  const item = await repo.upsertSystemSetting(input.key, input.value, input.description, context.profile.id);
  return { item };
}

export async function createBookmarkService({ context, input, deps }) {
  assertStudent(context);
  const userRepo = getUserRepo(deps);
  const bookmark = await userRepo.createBookmark({
    profileId: context.profile.id,
    resourceId: input.resourceId || null,
    questionId: input.questionId || null,
  });
  return { item: bookmark };
}

export async function deleteBookmarkService({ context, bookmarkId, deps }) {
  assertStudent(context);
  const userRepo = getUserRepo(deps);
  await userRepo.deleteBookmark(bookmarkId, context.profile.id);
  return { ok: true };
}

export async function getSignedResourceUrlService({ context, resourceId, deps }) {
  assertActiveProfile(context);
  const repo = getRepo(deps);
  const resource = await repo.findResourceById(resourceId);
  if (!resource) throw new AppError("NOT_FOUND", "Resource not found.", { status: 404 });
  if (context.role === "student" && resource.publication_status !== "approved") {
    throw new AppError("FORBIDDEN", "This resource is not published.", { status: 403 });
  }
  if (
    context.role === "faculty" &&
    resource.publication_status !== "approved" &&
    resource.created_by !== context.profile.id
  ) {
    throw new AppError("FORBIDDEN", "You do not have access to this unpublished resource.", {
      status: 403,
    });
  }
  const files = resource.resource_files || (await repo.listResourceFiles(resourceId));
  const file = (files || [])[0];
  if (!file) throw new AppError("NOT_FOUND", "No file is attached to this resource.", { status: 404 });
  const signedUrl = await repo.createSignedStorageUrl({
    bucketName: file.bucket_name,
    storagePath: file.storage_path,
    expiresInSeconds: 300,
  });
  try {
    await repo.logResourceAccess({ profileId: context.profile.id, resourceId, actionType: "view" });
  } catch {
    // optional
  }
  return { url: signedUrl, file };
}

// Add missing repository helper for audit log writing via contentRepository.
// We'll monkeypatch? Instead add function to contentRepository below? We'll implement here by calling userRepo? audit_logs repository not in userRepo. We'll add to contentRepository via dynamic import? Simpler: add function to contentRepository exports now? We didn't. Let's add a local function using getSupabaseAdminClient? Service shouldn't. Instead skip audit for user status? But admin actions should audit. We'll add repository function later. For now no audit. Could call repo.writeAuditLog if exists. We'll guard.

export async function listResourcesService({ context, filters, deps }) {
  assertActiveProfile(context);
  const repo = getRepo(deps);
  const status = context.role === "student" ? "approved" : (filters?.status || undefined);
  const items = await repo.listResources({ ...filters, status });
  if (
    context.role !== "student" &&
    items.length > 0 &&
    typeof repo.listContentReviewsByEntityIds === "function"
  ) {
    try {
      const reviews = await repo.listContentReviewsByEntityIds(
        "resource",
        items.map((item) => item.id)
      );
      const byEntity = new Map();
      for (const review of reviews || []) {
        if (!byEntity.has(review.entity_id)) byEntity.set(review.entity_id, []);
        byEntity.get(review.entity_id).push(review);
      }
      return {
        items: items.map((item) => ({
          ...item,
          content_reviews: byEntity.get(item.id) || [],
        })),
      };
    } catch {
      return { items };
    }
  }
  return { items };
}

export async function listQuestionsService({ context, filters, deps }) {
  assertActiveProfile(context);
  const repo = getRepo(deps);
  const status = context.role === "student" ? "approved" : (filters?.status || undefined);
  const items = await repo.listQuestions({ ...filters, status });
  if (context.role === "student") {
    for (const item of items) {
      if (Array.isArray(item.question_options)) {
        item.question_options = item.question_options.map((option) => ({
          id: option.id,
          question_id: option.question_id,
          option_label: option.option_label,
          option_text: option.option_text,
          display_order: option.display_order,
        }));
      }
    }
  }
  return { items };
}

export async function listAssessmentsService({ context, filters, deps }) {
  assertActiveProfile(context);
  const repo = getRepo(deps);
  const status = context.role === "student" ? "approved" : (filters?.status || undefined);
  const items = await repo.listAssessments({ ...filters, status });
  return { items };
}

export async function getSignedResourceUrlHandlerService({ context, resourceId, deps }) {
  return getSignedResourceUrlService({ context, resourceId, deps });
}

