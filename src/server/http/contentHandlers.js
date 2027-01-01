import crypto from "node:crypto";
import { z } from "zod";
import { getDefaultAuthDeps, authenticateRequest, authenticateRequestOptional } from "@/server/auth/context";
import { handleApiError, jsonSuccess, parseJsonWithSchema } from "@/server/http/apiResponse";
import { AppError } from "@/server/errors";
import * as contentRepository from "@/server/repositories/contentRepository";
import * as userRepository from "@/server/repositories/userRepository";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/content/resourceCategories";
import {
  resourceSubmissionSchema,
  resourceUpdateSchema,
  questionSubmissionSchema,
  contentReviewDecisionSchema,
  assessmentSubmissionSchema,
  answerSubmissionSchema,
  taskStatusSchema,
  studyPlanGenerationSchema,
  personalExamSchema,
  profileStatusSchema,
  systemSettingSchema,
  attemptSubmissionSchema,
  answerAttemptSchema,
  bookmarkCreateSchema,
  missingSubjectRequestSchema,
  missingSubjectRequestStatusSchema,
} from "@/lib/validation/contentSchemas";
import {
  submitResourceService,
  updateResourceService,
  reviewResourceService,
  submitMissingSubjectRequestService,
  listMissingSubjectRequestsService,
  updateMissingSubjectRequestStatusService,
  getMissingSubjectRequestAttachmentUrlService,
  submitQuestionService,
  reviewQuestionService,
  submitAnswerService,
  reviewAnswerService,
  createAssessmentService,
  reviewAssessmentService,
  listResourcesService,
  listQuestionsService,
  listAssessmentsService,
  startPracticeAttemptService,
  submitPracticeAnswerService,
  finalizePracticeAttemptService,
  generateStudyPlanService,
  updateStudyTaskStatusService,
  createPersonalExamService,
  listUsersService,
  updateUserStatusService,
  listAuditLogsService,
  listSystemSettingsService,
  updateSystemSettingService,
  createBookmarkService,
  deleteBookmarkService,
  getSignedResourceUrlService,
} from "@/server/services/contentService";

const uuidSchema = z.string().uuid();
function formatIssuesWrapper(error) {
  return error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
}
const formatZodIssues = formatIssuesWrapper;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export function getDefaultContentDeps() {
  return {
    ...getDefaultAuthDeps(),
    contentRepo: contentRepository,
  };
}

function formatIssues(error) {
  return error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
}

function getUserRepo(deps) {
  return deps?.userRepo || userRepository;
}

function extractSafeExtension(filename) {
  const lower = String(filename || "").toLowerCase();
  const dot = lower.lastIndexOf(".");
  if (dot === -1) return "";
  return lower.slice(dot);
}

function validateUploadedFileBuffer({ buffer, mimeType, extension }) {
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(extension)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Unsupported file extension. Allowed formats: PDF, DOCX, PPTX, PNG, JPG.",
      { status: 400 }
    );
  }
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(mimeType)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Unsupported file type. Allowed formats: PDF, DOCX, PPTX, PNG, JPG.",
      { status: 400 }
    );
  }
  if (mimeType === "application/pdf") {
    const valid =
      extension === ".pdf" &&
      buffer.length >= 5 &&
      buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    if (!valid) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Uploaded file contents do not match a valid PDF document.",
        { status: 400 }
      );
    }
    return;
  }
  if (mimeType === "image/png") {
    const valid =
      extension === ".png" &&
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    if (!valid) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Uploaded file contents do not match a valid PNG image.",
        { status: 400 }
      );
    }
    return;
  }
  if (mimeType === "image/jpeg") {
    const valid =
      (extension === ".jpg" || extension === ".jpeg") &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    if (!valid) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Uploaded file contents do not match a valid JPEG image.",
        { status: 400 }
      );
    }
    return;
  }
  // OOXML ZIP validation for DOCX / PPTX (checks PK header + Content_Types + word/ or ppt/)
  const isZip =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;
  if (!isZip) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Uploaded file contents do not match a valid Office document.",
      { status: 400 }
    );
  }
  const hasContentTypes = buffer.includes(Buffer.from("[Content_Types].xml", "ascii"));
  const expectedDir =
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ? "word/"
      : "ppt/";
  const expectedExt =
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ? ".docx"
      : ".pptx";
  if (extension !== expectedExt || !hasContentTypes || !buffer.includes(Buffer.from(expectedDir, "ascii"))) {
    throw new AppError(
      "VALIDATION_ERROR",
      `Uploaded file contents do not match a valid ${expectedExt.slice(1).toUpperCase()} document.`,
      { status: 400 }
    );
  }
}

// Resources
export async function handleListResources(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = {
      status: url.searchParams.get("status") || undefined,
      subjectOfferingId: url.searchParams.get("subjectOfferingId") || undefined,
      syllabusUnitId: url.searchParams.get("syllabusUnitId") || undefined,
      topicId: url.searchParams.get("topicId") || undefined,
      resourceType: url.searchParams.get("resourceType") || undefined,
      search: url.searchParams.get("search") || undefined,
    };
    if (url.searchParams.get("mine") === "true") {
      if (!context.profile) {
        throw new AppError("PROFILE_REQUIRED", "Complete your EduSpark profile first.", {
          status: 404,
        });
      }
      filters.createdBy = context.profile.id;
    }
    const result = await listResourcesService({ context, filters, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitResource(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const formData = await request.formData();
    const input = {
      subjectOfferingId: formData.get("subjectOfferingId"),
      syllabusUnitId: formData.get("syllabusUnitId") || undefined,
      topicId: formData.get("topicId") || undefined,
      title: formData.get("title"),
      description: formData.get("description") || undefined,
      resourceType: formData.get("resourceType"),
      sourceOrigin: formData.get("sourceOrigin"),
      academicYearLabel: formData.get("academicYearLabel") || undefined,
      sourceReference: formData.get("sourceReference") || undefined,
      examYear: formData.get("examYear") || undefined,
      examMonth: formData.get("examMonth") || undefined,
      examType: formData.get("examType") || undefined,
      paperCode: formData.get("paperCode") || undefined,
      classification: formData.get("classification") || undefined,
      publicationStatus: formData.get("publicationStatus") || undefined,
    };
    const parsed = resourceSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Resource validation failed.", { status: 400, details: formatIssues(parsed.error) });
    }
    const file = formData.get("file");
    let filePayload = null;
    if (file && typeof file === "object" && "arrayBuffer" in file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      if (buffer.length === 0) throw new AppError("VALIDATION_ERROR", "Uploaded file is empty.", { status: 400 });
      if (buffer.length > MAX_UPLOAD_SIZE_BYTES) throw new AppError("VALIDATION_ERROR", "File is too large (max 15 MB).", { status: 400 });
      const extension = extractSafeExtension(file.name);
      const mimeType = String(file.type || "").trim() || (
        extension === ".pdf" ? "application/pdf"
          : extension === ".png" ? "image/png"
          : extension === ".jpg" || extension === ".jpeg" ? "image/jpeg"
          : extension === ".docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : extension === ".pptx" ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
          : ""
      );
      validateUploadedFileBuffer({ buffer, mimeType, extension });
      const safeName = String(file.name || "upload").replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `academic-resources/${parsed.data.subjectOfferingId}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeName}`;
      const checksumSha256 = crypto.createHash("sha256").update(buffer).digest("hex");
      filePayload = {
        storagePath,
        buffer,
        mimeType,
        originalFilename: file.name || safeName,
        fileSizeBytes: buffer.length,
        checksumSha256,
      };
    }
    const result = await submitResourceService({ context, input: parsed.data, file: filePayload, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleUpdateResource(request, resourceId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(resourceId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid resource id.", { status: 400 });
    const body = await parseJsonWithSchema(request, resourceUpdateSchema, formatZodIssues);
    const result = await updateResourceService({ context, resourceId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleReviewResource(request, resourceId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(resourceId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid resource id.", { status: 400 });
    const body = await parseJsonWithSchema(request, contentReviewDecisionSchema, formatZodIssues);
    const result = await reviewResourceService({ context, resourceId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetSignedResourceUrl(request, resourceId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(resourceId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid resource id.", { status: 400 });
    const result = await getSignedResourceUrlService({ context, resourceId: idResult.data, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Questions
export async function handleListQuestions(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = {
      status: url.searchParams.get("status") || undefined,
      subjectOfferingId: url.searchParams.get("subjectOfferingId") || undefined,
    };
    const result = await listQuestionsService({ context, filters, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitQuestion(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, questionSubmissionSchema, formatZodIssues);
    const result = await submitQuestionService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleReviewQuestion(request, questionId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(questionId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid question id.", { status: 400 });
    const body = await parseJsonWithSchema(request, contentReviewDecisionSchema, formatZodIssues);
    const result = await reviewQuestionService({ context, questionId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Answers
export async function handleSubmitAnswer(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, answerSubmissionSchema, formatZodIssues);
    const result = await submitAnswerService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleReviewAnswer(request, answerId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(answerId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid answer id.", { status: 400 });
    const body = await parseJsonWithSchema(request, contentReviewDecisionSchema, formatZodIssues);
    const result = await reviewAnswerService({ context, answerId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Assessments
export async function handleListAssessments(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = {
      status: url.searchParams.get("status") || undefined,
      subjectOfferingId: url.searchParams.get("subjectOfferingId") || undefined,
    };
    const result = await listAssessmentsService({ context, filters, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitAssessment(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, assessmentSubmissionSchema, formatZodIssues);
    const result = await createAssessmentService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleReviewAssessment(request, assessmentId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(assessmentId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid assessment id.", { status: 400 });
    const body = await parseJsonWithSchema(request, contentReviewDecisionSchema, formatZodIssues);
    const result = await reviewAssessmentService({ context, assessmentId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Practice
export async function handleStartPracticeAttempt(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, attemptSubmissionSchema, formatZodIssues);
    const result = await startPracticeAttemptService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitPracticeAnswer(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, answerAttemptSchema, formatZodIssues);
    const result = await submitPracticeAnswerService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleFinalizePracticeAttempt(request, attemptId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(attemptId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid attempt id.", { status: 400 });
    const result = await finalizePracticeAttemptService({ context, attemptId: idResult.data, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Planner
export async function handleGenerateStudyPlan(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, studyPlanGenerationSchema, formatZodIssues);
    const result = await generateStudyPlanService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleUpdateStudyTask(request, taskId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(taskId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid task id.", { status: 400 });
    const body = await parseJsonWithSchema(request, taskStatusSchema, formatZodIssues);
    const result = await updateStudyTaskStatusService({ context, taskId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleCreatePersonalExam(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, personalExamSchema, formatZodIssues);
    const result = await createPersonalExamService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

// Bookmarks
export async function handleCreateBookmark(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, bookmarkCreateSchema, formatZodIssues);
    const result = await createBookmarkService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleDeleteBookmark(request, bookmarkId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(bookmarkId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid bookmark id.", { status: 400 });
    const result = await deleteBookmarkService({ context, bookmarkId: idResult.data, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Users, audit, settings
export async function handleListUsers(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = { accountStatus: url.searchParams.get("accountStatus") || undefined };
    const result = await listUsersService({ context, filters, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleUpdateUserStatus(request, profileId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(profileId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid profile id.", { status: 400 });
    const body = await parseJsonWithSchema(request, profileStatusSchema, formatZodIssues);
    const result = await updateUserStatusService({ context, profileId: idResult.data, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleListAuditLogs(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = { action: url.searchParams.get("action") || undefined, limit: Number(url.searchParams.get("limit") || 100) };
    const result = await listAuditLogsService({ context, filters, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleListSystemSettings(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const result = await listSystemSettingsService({ context, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleUpdateSystemSetting(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(request, systemSettingSchema, formatZodIssues);
    const result = await updateSystemSettingService({ context, input: body, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleListMissingSubjectRequests(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const filters = {
      status: url.searchParams.get("status") || undefined,
      departmentId: url.searchParams.get("departmentId") || undefined,
    };
    const result = await listMissingSubjectRequestsService({
      context,
      filters,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitMissingSubjectRequest(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const contentType = String(request.headers?.get("content-type") || "").toLowerCase();

    let rawInput;
    let filePayload = null;
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      rawInput = {
        regulationId: formData.get("regulationId") || undefined,
        academicYearId: formData.get("academicYearId") || undefined,
        semesterId: formData.get("semesterId") || undefined,
        proposedSubjectName: formData.get("proposedSubjectName") || "",
        proposedSubjectCode: formData.get("proposedSubjectCode") || undefined,
        reason: formData.get("reason") || undefined,
      };
      const file = formData.get("file");
      if (file && typeof file === "object" && "arrayBuffer" in file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        if (buffer.length === 0) {
          throw new AppError("VALIDATION_ERROR", "Uploaded file is empty.", { status: 400 });
        }
        if (buffer.length > MAX_UPLOAD_SIZE_BYTES) {
          throw new AppError("VALIDATION_ERROR", "File is too large (max 15 MB).", { status: 400 });
        }
        const extension = extractSafeExtension(file.name);
        const mimeType =
          String(file.type || "").trim() ||
          (extension === ".pdf"
            ? "application/pdf"
            : extension === ".png"
              ? "image/png"
              : extension === ".jpg" || extension === ".jpeg"
                ? "image/jpeg"
                : extension === ".docx"
                  ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  : extension === ".pptx"
                    ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    : "");
        validateUploadedFileBuffer({ buffer, mimeType, extension });
        const safeName = String(file.name || "syllabus").replace(/[^a-zA-Z0-9._-]/g, "_");
        const deptScope = context.facultyProfile?.primary_department_id || "unknown";
        filePayload = {
          storagePath: `subject-proposals/${deptScope}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeName}`,
          buffer,
          mimeType,
          originalFilename: file.name || safeName,
          fileSizeBytes: buffer.length,
          checksumSha256: crypto.createHash("sha256").update(buffer).digest("hex"),
        };
      }
      const parsed = missingSubjectRequestSchema.safeParse(rawInput);
      if (!parsed.success) {
        throw new AppError("VALIDATION_ERROR", "Subject proposal validation failed.", {
          status: 400,
          details: formatIssues(parsed.error),
        });
      }
      const result = await submitMissingSubjectRequestService({
        context,
        input: parsed.data,
        file: filePayload,
        deps: resolvedDeps,
      });
      return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
    }

    const body = await parseJsonWithSchema(
      request,
      missingSubjectRequestSchema,
      formatZodIssues
    );
    const result = await submitMissingSubjectRequestService({
      context,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetMissingSubjectRequestSignedUrl(request, requestId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(requestId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid proposal id.", { status: 400 });
    }
    const result = await getMissingSubjectRequestAttachmentUrlService({
      context,
      requestId: idResult.data,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleUpdateMissingSubjectRequestStatus(request, requestId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(requestId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid request id.", { status: 400 });
    }
    const body = await parseJsonWithSchema(
      request,
      missingSubjectRequestStatusSchema,
      formatZodIssues
    );
    const result = await updateMissingSubjectRequestStatusService({
      context,
      requestId: idResult.data,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetSignedResourceUrlWrapped(request, resourceId, deps) {
  return handleGetSignedResourceUrl(request, resourceId, deps);
}


// Library aliases and extra handlers
export async function handleGetResource(request, resourceId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(resourceId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid resource id.", { status: 400 });
    const repo = resolvedDeps.contentRepo || contentRepository;
    const resource = await repo.findResourceById(idResult.data);
    if (!resource) throw new AppError("NOT_FOUND", "Resource not found.", { status: 404 });
    if (context.role === "student" && resource.publication_status !== "approved") {
      throw new AppError("FORBIDDEN", "This resource is not published.", { status: 403 });
    }
    if (
      context.role === "faculty" &&
      resource.publication_status !== "approved" &&
      resource.created_by !== context.profile?.id
    ) {
      throw new AppError("FORBIDDEN", "You do not have access to this unpublished resource.", {
        status: 403,
      });
    }
    try {
      await repo.logResourceAccess({ profileId: context.profile.id, resourceId: idResult.data, actionType: "view" });
    } catch {}
    return jsonSuccess({ item: resource }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetQuestionAnswers(request, questionId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(questionId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid question id.", { status: 400 });
    const answers = await contentRepository.listAnswersByQuestion(idResult.data);
    const published = context.role === "student" ? answers.filter((a) => a.publication_status === "approved") : answers;
    return jsonSuccess({ items: published }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleListBookmarks(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const items = await userRepository.listBookmarksByProfile(context.profile.id);
    return jsonSuccess({ items }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleLibraryReport(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await request.json().catch(() => ({}));
    // Store as audit log entry for now.
    await contentRepository.writeAuditLog({
      actorProfileId: context.profile.id,
      actorRole: context.role,
      action: "library.content_reported",
      targetTable: body.resourceId ? "resources" : "questions",
      targetId: body.resourceId || body.questionId || null,
      metadata: { reason: body.reason || null, details: body.details || null },
    });
    return jsonSuccess({ item: { reported: true } }, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

// Assessment attempt aliases
export async function handleStartAssessmentAttempt(request, assessmentId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(assessmentId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid assessment id.", { status: 400 });
    const body = await request.json().catch(() => ({}));
    const input = { assessmentId: idResult.data, ...body };
    const parsed = attemptSubmissionSchema.safeParse(input);
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", "Attempt validation failed.", { status: 400, details: formatZodIssues(parsed.error) });
    const result = await startPracticeAttemptService({ context, input: parsed.data, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleSubmitAssessmentAttempt(request, attemptId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(attemptId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid attempt id.", { status: 400 });
    const result = await finalizePracticeAttemptService({ context, attemptId: idResult.data, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetAssessmentAttemptReview(request, attemptId, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(attemptId);
    if (!idResult.success) throw new AppError("VALIDATION_ERROR", "Invalid attempt id.", { status: 400 });
    const attempt = await contentRepository.findAssessmentAttemptById(idResult.data);
    if (!attempt) throw new AppError("NOT_FOUND", "Attempt not found.", { status: 404 });
    const answers = await contentRepository.listAttemptAnswers(idResult.data);
    return jsonSuccess({ item: attempt, answers }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Early support
export async function handleEarlySupportSummary(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    const performance = await userRepo.listTopicPerformanceByStudent(studentProfile.id);
    return jsonSuccess({ items: performance }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleEarlySupportRecommendations(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    const listFn = userRepo.listLearningRecommendationsByStudent || userRepository.listLearningRecommendationsByStudent;
    const items = await listFn(studentProfile.id);
    return jsonSuccess({ items }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleFacultyStudentProgress(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    if (context.role !== "faculty" && context.role !== "admin") throw new AppError("FORBIDDEN_ROLE", "Faculty access required.", { status: 403 });
    // Return empty list for now; faculty scope enforcement should be added per assignment.
    return jsonSuccess({ items: [] }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

// Planner aliases and preferences
export async function handlePlannerPreferences(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    if (request.method === "GET") {
      const prefs = await contentRepository.findPlannerPreferences(studentProfile.id);
      return jsonSuccess({ item: prefs }, undefined, NO_STORE_HEADERS);
    }
    const body = await parseJsonWithSchema(request, z.object({ dailyStudyHours: z.number().min(0.5).max(16).optional(), weeklyStudyDays: z.number().int().min(1).max(7).optional(), breakDurationMinutes: z.number().int().min(0).max(60).optional(), preferredStartTime: z.string().optional(), dailyStudyHoursLimit: z.number().min(0.5).max(24).optional(), preferredBreakMinutes: z.number().int().min(0).max(240).optional(), maxSessionsPerDay: z.number().int().min(1).max(24).optional(), weeklyTargetHours: z.number().min(0).max(168).optional(), preferredDaysMask: z.number().int().min(0).max(127).optional() }).passthrough(), formatZodIssues);
    const dailyHours = body.dailyStudyHoursLimit ?? body.dailyStudyHours ?? 2;
    const weeklyDays = body.weeklyStudyDays ?? 5;
    const updated = await contentRepository.upsertPlannerPreferences({
      studentProfileId: studentProfile.id,
      dailyStudyHoursLimit: dailyHours,
      preferredBreakMinutes: body.preferredBreakMinutes ?? body.breakDurationMinutes ?? 15,
      maxSessionsPerDay: body.maxSessionsPerDay ?? 4,
      weeklyTargetHours: body.weeklyTargetHours ?? (dailyHours * weeklyDays),
      preferredDaysMask: body.preferredDaysMask ?? 127,
    });
    return jsonSuccess({ item: updated }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handlePlannerPersonalDates(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    if (request.method === "GET") {
      const items = await contentRepository.listExamSchedules({ studentProfileId: studentProfile.id, scheduleSource: "student_personal" });
      return jsonSuccess({ items }, undefined, NO_STORE_HEADERS);
    }
    const body = await request.json().catch(() => ({}));
    const item = await contentRepository.createExamSchedule({
      scheduleSource: "student_personal",
      institutionId: body.institutionId || studentProfile.institution_id,
      regulationId: body.regulationId || studentProfile.regulation_id,
      semesterId: body.semesterId || studentProfile.semester_id,
      subjectOfferingId: body.subjectOfferingId,
      studentProfileId: studentProfile.id,
      examTitle: body.examTitle,
      examDate: body.examDate,
      examType: body.examType,
      createdBy: context.profile.id,
    });
    return jsonSuccess({ item }, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handlePlannerPlans(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    const plans = await userRepo.listStudyPlansByStudent(studentProfile.id);
    const items = await Promise.all(plans.map(async (plan) => {
      const tasks = await userRepo.listStudyTasksByPlan(plan.id);
      return { ...plan, tasks };
    }));
    return jsonSuccess({ items }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handlePlannerTasks(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const userRepo = getUserRepo(resolvedDeps);
    const studentProfile = await userRepo.findStudentProfile(context.profile.id);
    if (!studentProfile) throw new AppError("PROFILE_REQUIRED", "Student profile is required.", { status: 404 });
    if (request.method === "GET") {
      const plans = await userRepo.listStudyPlansByStudent(studentProfile.id);
      const items = [];
      for (const plan of plans) {
        const tasks = await userRepo.listStudyTasksByPlan(plan.id);
        items.push(...tasks.map((task) => ({ ...task, study_plan_id: plan.id })));
      }
      return jsonSuccess({ items }, undefined, NO_STORE_HEADERS);
    }
    if (request.method === "PATCH") {
      const body = await parseJsonWithSchema(request, taskStatusSchema, formatZodIssues);
      const taskId = body.taskId || (request.url ? new URL(request.url).searchParams.get("taskId") : null);
      if (!taskId) throw new AppError("VALIDATION_ERROR", "taskId is required.", { status: 400 });
      const result = await updateStudyTaskStatusService({ context, taskId, input: body, deps: resolvedDeps });
      return jsonSuccess(result, undefined, NO_STORE_HEADERS);
    }
    return jsonSuccess({ items: [] }, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handlePlannerSessions(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await request.json().catch(() => ({}));
    await contentRepository.writeAuditLog({
      actorProfileId: context.profile.id,
      actorRole: context.role,
      action: "planner.session_logged",
      targetTable: "study_tasks",
      targetId: body.taskId || null,
      metadata: body,
    });
    return jsonSuccess({ item: { logged: true } }, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleAdminApprovals(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultContentDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    if (context.role !== "admin") throw new AppError("FORBIDDEN_ROLE", "Admin access required.", { status: 403 });
    if (request.method === "GET") {
      const [resources, questions, assessments] = await Promise.all([
        contentRepository.listResources({ status: "pending_review" }),
        contentRepository.listQuestions({ status: "pending_review" }),
        contentRepository.listAssessments({ status: "pending_review" }),
      ]);
      return jsonSuccess({ items: [...(resources || []), ...(questions || []), ...(assessments || [])] }, undefined, NO_STORE_HEADERS);
    }
    const body = await request.json();
    const entityType = body.entityType || body.type;
    const entityId = body.entityId || body.id;
    const decision = body.decision;
    const comments = body.comments;
    let result;
    if (entityType === "resource") result = await reviewResourceService({ context, resourceId: entityId, input: { decision, comments }, deps: resolvedDeps });
    else if (entityType === "question") result = await reviewQuestionService({ context, questionId: entityId, input: { decision, comments }, deps: resolvedDeps });
    else if (entityType === "assessment") result = await reviewAssessmentService({ context, assessmentId: entityId, input: { decision, comments }, deps: resolvedDeps });
    else if (entityType === "answer") result = await reviewAnswerService({ context, answerId: entityId, input: { decision, comments }, deps: resolvedDeps });
    else throw new AppError("VALIDATION_ERROR", "Unsupported entity type.", { status: 400 });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}
