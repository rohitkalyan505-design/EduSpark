import { z } from "zod";
import {
  createSessionSchema,
  facultyAssignmentSchema,
  facultyAssignmentUpdateSchema,
  facultyRequestDecisionSchema,
  facultyRequestSchema,
  formatZodIssues,
  studentRegistrationSchema,
} from "@/lib/validation/authSchemas";
import {
  getDefaultAuthDeps,
  authenticateRequest,
  authenticateRequestOptional,
} from "@/server/auth/context";
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from "@/server/auth/cookies";
import { handleApiError, jsonSuccess, parseJsonWithSchema } from "@/server/http/apiResponse";
import { AppError } from "@/server/errors";
import {
  assertActiveProfile,
  getRedirectPathForContext,
  sanitizeAuthContext,
} from "@/server/policies/authPolicies";
import {
  assignFacultyService,
  createSessionService,
  listAdminFacultyAssignmentsService,
  listFacultyAssignmentsService,
  listFacultyRequestsService,
  logoutService,
  registerStudentService,
  reviewFacultyRequestService,
  submitFacultyRequestService,
  updateFacultyAssignmentService,
} from "@/server/services/authService";
import { getAcademicCatalogService, getAcademicStructureService } from "@/server/services/academicService";
import * as userRepository from "@/server/repositories/userRepository";

const uuidSchema = z.string().uuid("Identifier must be a valid UUID.");
const facultyRequestStatusSchema = z
  .enum(["pending", "approved", "rejected"])
  .optional();

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * GET /api/v1/auth/session
 * Returns safe session presence and role-aware home destination without
 * triggering 401 console errors on public pages.
 */
export async function handleGetSessionStatus(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequestOptional(request, resolvedDeps);
    if (!context) {
      return jsonSuccess(
        { authenticated: false, homeHref: "/", user: null },
        undefined,
        NO_STORE_HEADERS
      );
    }
    return jsonSuccess(
      {
        authenticated: true,
        homeHref: getRedirectPathForContext(context),
        user: sanitizeAuthContext(context),
      },
      undefined,
      NO_STORE_HEADERS
    );
  } catch {
    return jsonSuccess(
      { authenticated: false, homeHref: "/", user: null },
      undefined,
      NO_STORE_HEADERS
    );
  }
}

/**
 * POST /api/v1/auth/session
 * Verifies a Firebase ID token and sets the HttpOnly session cookie.
 */
export async function handleCreateSession(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const body = await parseJsonWithSchema(
      request,
      createSessionSchema,
      formatZodIssues
    );
    const result = await createSessionService({
      idToken: body.idToken,
      deps: resolvedDeps,
    });

    return jsonSuccess(
      { user: result.user, nextPath: result.nextPath },
      undefined,
      {
        ...NO_STORE_HEADERS,
        "Set-Cookie": serializeSessionCookie(result.sessionCookie),
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/auth/logout
 * Clears the session cookie and revokes refresh tokens when possible.
 */
export async function handleLogout(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    await logoutService({ request, deps: resolvedDeps });
    return jsonSuccess(
      { loggedOut: true },
      undefined,
      {
        ...NO_STORE_HEADERS,
        "Set-Cookie": serializeClearedSessionCookie(),
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/auth/me
 * Returns the verified profile, trusted role, placement and entitlement.
 */
export async function handleGetMe(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertActiveProfile(context);
    return jsonSuccess(
      { user: sanitizeAuthContext(context) },
      undefined,
      NO_STORE_HEADERS
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/auth/register-student
 * Creates profiles, user_roles (student) and student_profiles for the
 * verified Firebase user. Never accepts a role or account status from the client.
 */
export async function handleRegisterStudent(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(
      request,
      studentRegistrationSchema,
      formatZodIssues
    );
    const result = await registerStudentService({
      context,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/auth/faculty-request
 * Stores a pending faculty request. It never grants faculty access.
 */
export async function handleFacultyRequest(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequestOptional(request, resolvedDeps);
    const body = await parseJsonWithSchema(
      request,
      facultyRequestSchema,
      formatZodIssues
    );
    const result = await submitFacultyRequestService({
      context,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/admin/faculty-requests?status=pending
 */
export async function handleListFacultyRequests(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get("status");
    const statusResult = facultyRequestStatusSchema.safeParse(rawStatus || undefined);
    if (!statusResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid status filter.", {
        status: 400,
        details: [{ field: "status", message: "Status must be pending, approved or rejected." }],
      });
    }
    const result = await listFacultyRequestsService({
      context,
      status: statusResult.data,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/v1/admin/faculty-requests/[id]
 */
export async function handleReviewFacultyRequest(request, requestId, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(requestId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid faculty request id.", {
        status: 400,
      });
    }
    const body = await parseJsonWithSchema(
      request,
      facultyRequestDecisionSchema,
      formatZodIssues
    );
    const result = await reviewFacultyRequestService({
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

/**
 * GET /api/v1/admin/faculty-assignments
 */
export async function handleListAdminFacultyAssignments(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const result = await listAdminFacultyAssignmentsService({
      context,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/admin/faculty-assignments
 */
export async function handleCreateFacultyAssignment(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const body = await parseJsonWithSchema(
      request,
      facultyAssignmentSchema,
      formatZodIssues
    );
    const result = await assignFacultyService({
      context,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/v1/admin/faculty-assignments/[id]
 */
export async function handleUpdateFacultyAssignment(request, assignmentId, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const idResult = uuidSchema.safeParse(assignmentId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid assignment id.", {
        status: 400,
      });
    }
    const body = await parseJsonWithSchema(
      request,
      facultyAssignmentUpdateSchema,
      formatZodIssues
    );
    const result = await updateFacultyAssignmentService({
      context,
      assignmentId: idResult.data,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/faculty/assignments
 */
export async function handleListFacultyAssignments(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const result = await listFacultyAssignmentsService({
      context,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/academics/structure
 * Public read-only academic catalog used by registration forms.
 */
export async function handleGetAcademicStructure(request) {
  try {
    // Reading a request header opts this GET handler out of build-time prerendering.
    request?.headers?.get("accept");
    const result = await getAcademicStructureService();
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleGetAcademicCatalog(request) {
  try {
    request?.headers?.get("accept");
    const result = await getAcademicCatalogService();
    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleListNotifications(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const repo = resolvedDeps.repo || userRepository;
    const listFn = repo.listNotificationsByProfile || userRepository.listNotificationsByProfile;
    const items = await listFn(context.profile.id);
    return jsonSuccess({ items }, undefined, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleMarkNotificationRead(request, notificationId, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const repo = resolvedDeps.repo || userRepository;
    const fn = repo.markNotificationRead || userRepository.markNotificationRead;
    const item = await fn(notificationId, context.profile.id);
    return jsonSuccess({ item }, undefined, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function handleMarkAllNotificationsRead(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAuthDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    const repo = resolvedDeps.repo || userRepository;
    const fn = repo.markAllNotificationsRead || userRepository.markAllNotificationsRead;
    await fn(context.profile.id);
    return jsonSuccess({ ok: true }, undefined, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleApiError(error);
  }
}

