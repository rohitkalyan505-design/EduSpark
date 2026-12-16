import { AppError } from "@/server/errors";
import {
  SESSION_MAX_AGE_MS,
  getSessionCookieFromRequest,
  getBearerTokenFromRequest,
} from "@/server/auth/cookies";
import { getDefaultAuthDeps, resolveAuthContext } from "@/server/auth/context";
import {
  assertAdmin,
  assertActiveProfile,
  assertEmailVerified,
  assertFacultyApproved,
  getRedirectPathForContext,
  sanitizeAuthContext,
} from "@/server/policies/authPolicies";

function mapFirebaseAuthError(error) {
  const code = error?.code || "";
  if (
    code === "auth/id-token-expired" ||
    code === "auth/session-cookie-expired" ||
    code === "auth/session-cookie-revoked" ||
    code === "auth/user-disabled" ||
    code === "auth/user-not-found" ||
    code === "auth/revoked-id-token"
  ) {
    return new AppError(
      "INVALID_SESSION",
      "Your session is invalid or has expired. Sign in again.",
      { status: 401 }
    );
  }
  if (code === "auth/argument-error" || code === "auth/invalid-id-token") {
    return new AppError("INVALID_TOKEN", "The identity token is invalid.", {
      status: 401,
    });
  }
  return new AppError(
    "INVALID_TOKEN",
    "The identity token could not be verified.",
    { status: 401 }
  );
}

/**
 * Exchanges a freshly verified Firebase ID token for an HttpOnly session cookie.
 * Rejects suspended/disabled accounts and returns the trusted next route.
 * @param {{ idToken: string, deps?: any }} params
 */
export async function createSessionService({ idToken, deps }) {
  const resolvedDeps = deps || getDefaultAuthDeps();

  let decoded;
  try {
    decoded = await resolvedDeps.auth.verifyIdToken(idToken);
  } catch (error) {
    if (error?.code === "SERVICE_NOT_CONFIGURED") throw error;
    throw mapFirebaseAuthError(error);
  }

  const context = await resolveAuthContext(decoded, resolvedDeps.repo);

  if (context.profile) {
    const status = context.profile.account_status;
    if (status === "suspended") {
      throw new AppError(
        "ACCOUNT_SUSPENDED",
        "This account is suspended. Contact support for help.",
        { status: 403 }
      );
    }
    if (status === "deleted" || status === "deleted_requested" || status === "pending") {
      throw new AppError(
        "ACCOUNT_INACTIVE",
        "This account is not active. Contact support for help.",
        { status: 403 }
      );
    }
  }

  let sessionCookie;
  try {
    sessionCookie = await resolvedDeps.auth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_MS,
    });
  } catch (error) {
    if (error?.code === "SERVICE_NOT_CONFIGURED") throw error;
    throw mapFirebaseAuthError(error);
  }

  return {
    sessionCookie,
    user: sanitizeAuthContext(context),
    nextPath: getRedirectPathForContext(context),
  };
}

/**
 * Creates the student profile, student role and academic placement for a
 * verified Firebase user. The UID, email and role come from the server only.
 * @param {{ context: any, input: any, deps?: any }} params
 */
export async function registerStudentService({ context, input, deps }) {
  assertEmailVerified(context);
  if (context.profile) {
    throw new AppError(
      "PROFILE_ALREADY_EXISTS",
      "A profile already exists for this account.",
      { status: 409 }
    );
  }
  if (!context.email) {
    throw new AppError(
      "EMAIL_REQUIRED",
      "Your verified account must include an email address.",
      { status: 400 }
    );
  }

  const resolvedDeps = deps || getDefaultAuthDeps();
  try {
    await resolvedDeps.repo.createStudentAccount({
      firebaseUid: context.uid,
      email: context.email,
      fullName: input.fullName,
      institutionId: input.institutionId,
      departmentId: input.departmentId,
      academicProgramId: input.academicProgramId,
      regulationId: input.regulationId,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      rollNumber: input.rollNumber || null,
    });
  } catch (error) {
    if (error?.category === "conflict") {
      throw new AppError(
        "PROFILE_ALREADY_EXISTS",
        "A profile already exists for this account or email.",
        { status: 409 }
      );
    }
    if (error?.category === "foreign_key") {
      throw new AppError(
        "INVALID_ACADEMIC_SELECTION",
        "One of the selected academic values is not valid.",
        { status: 400 }
      );
    }
    throw error;
  }

  const refreshed = await resolveAuthContext(
    {
      uid: context.uid,
      email: context.email,
      email_verified: true,
    },
    resolvedDeps.repo
  );
  return {
    user: sanitizeAuthContext(refreshed),
    nextPath: getRedirectPathForContext(refreshed),
  };
}

/**
 * Submits a pending faculty access request. Requires an authenticated verified
 * Firebase user when a token is present, and never grants any role.
 * @param {{ context: any | null, input: any, deps?: any }} params
 */
export async function submitFacultyRequestService({ context, input, deps }) {
  if (context) {
    if (context.emailVerified !== true) {
      throw new AppError(
        "EMAIL_NOT_VERIFIED",
        "Verify your email address before submitting a faculty request.",
        { status: 403 }
      );
    }
    if (context.profile && context.profile.account_status !== "active") {
      throw new AppError(
        "ACCOUNT_INACTIVE",
        "This account is not active. Contact support for help.",
        { status: 403 }
      );
    }
    if (context.email && context.email !== input.email.toLowerCase()) {
      throw new AppError(
        "EMAIL_MISMATCH",
        "The request email must match your signed-in account email.",
        { status: 400 }
      );
    }
    if (context.role === "faculty" && context.facultyProfile?.approval_status === "approved") {
      throw new AppError(
        "ALREADY_FACULTY",
        "This account already has approved faculty access.",
        { status: 409 }
      );
    }
    if (context.role === "admin") {
      throw new AppError(
        "ALREADY_ADMIN",
        "Administrator accounts cannot submit faculty requests.",
        { status: 409 }
      );
    }
  }

  const resolvedDeps = deps || getDefaultAuthDeps();
  const firebaseUid = context?.uid || null;
  const email = input.email.toLowerCase();

  const existing = await resolvedDeps.repo.findPendingFacultyRequest({
    firebaseUid,
    email,
  });
  if (existing) {
    throw new AppError(
      "REQUEST_ALREADY_PENDING",
      "A pending faculty request already exists for this account or email.",
      { status: 409 }
    );
  }

  const request = await resolvedDeps.repo.createFacultyRequest({
    firebaseUid,
    email,
    fullName: input.fullName,
    institutionId: input.institutionId,
    departmentId: input.departmentId,
    designation: input.designation || null,
    notes: input.notes || null,
  });

  return {
    request: {
      id: request.id,
      status: request.request_status,
      email: request.email,
    },
  };
}

/**
 * Lists faculty requests for administrators.
 * @param {{ context: any, status?: string, deps?: any }} params
 */
export async function listFacultyRequestsService({ context, status, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const requests = await resolvedDeps.repo.listFacultyRequests({ status });
  return {
    requests: requests.map((request) => ({
      id: request.id,
      firebaseUidAttached: Boolean(request.firebase_uid),
      email: request.email,
      fullName: request.full_name,
      institutionId: request.institution_id,
      departmentId: request.department_id,
      designation: request.designation || null,
      notes: request.notes || null,
      status: request.request_status,
      rejectionReason: request.rejection_reason || null,
      reviewedBy: request.reviewed_by || null,
      reviewedAt: request.reviewed_at || null,
    })),
  };
}

/**
 * Approves or rejects a pending faculty request. Admin only.
 * @param {{ context: any, requestId: string, input: any, deps?: any }} params
 */
export async function reviewFacultyRequestService({ context, requestId, input, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const request = await resolvedDeps.repo.findFacultyRequestById(requestId);
  if (!request) {
    throw new AppError("NOT_FOUND", "Faculty request was not found.", {
      status: 404,
    });
  }
  if (request.request_status !== "pending") {
    throw new AppError(
      "REQUEST_ALREADY_REVIEWED",
      "This faculty request has already been reviewed.",
      { status: 409 }
    );
  }

  if (input.decision === "reject") {
    const rejected = await resolvedDeps.repo.rejectFacultyRequest({
      request,
      actorProfileId: context.profile.id,
      rejectionReason: input.rejectionReason,
    });
    return {
      request: {
        id: rejected.request.id,
        status: rejected.request.request_status,
      },
    };
  }

  let existingProfile = null;
  if (request.firebase_uid) {
    existingProfile = await resolvedDeps.repo.findProfileByFirebaseUid(request.firebase_uid);
  }
  if (!existingProfile && request.email) {
    existingProfile = await resolvedDeps.repo.findProfileByEmail(request.email);
  }
  if (existingProfile) {
    if (existingProfile.account_status !== "active") {
      throw new AppError(
        "ACCOUNT_INACTIVE",
        "Suspended, disabled or pending accounts cannot be approved for faculty access.",
        { status: 409 }
      );
    }
    const roles = await resolvedDeps.repo.findActiveRolesForProfile(existingProfile.id);
    if (roles.some((role) => role.code === "admin")) {
      throw new AppError(
        "ALREADY_ADMIN",
        "Administrator accounts cannot receive the faculty role through this flow.",
        { status: 409 }
      );
    }
  } else if (request.firebase_uid) {
    // No profile exists yet; the repository creates an active profile on approval.
  } else {
    throw new AppError(
      "FACULTY_ACCOUNT_REQUIRED",
      "The applicant must create a Firebase account before faculty access can be approved.",
      { status: 409 }
    );
  }

  const approved = await resolvedDeps.repo.approveFacultyRequest({
    request,
    actorProfileId: context.profile.id,
  });

  return {
    request: {
      id: approved.request.id,
      status: approved.request.request_status,
    },
    profileId: approved.profile.id,
  };
}

/**
 * Creates a faculty assignment for a subject offering. Admin only.
 * @param {{ context: any, input: any, deps?: any }} params
 */
export async function assignFacultyService({ context, input, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const facultyProfile = await resolvedDeps.repo.findFacultyProfileById(
    input.facultyProfileId
  );
  if (!facultyProfile) {
    throw new AppError("NOT_FOUND", "Faculty profile was not found.", {
      status: 404,
    });
  }
  if (facultyProfile.approval_status !== "approved") {
    throw new AppError(
      "FACULTY_NOT_APPROVED",
      "Only approved faculty profiles can be assigned to subject offerings.",
      { status: 403 }
    );
  }

  try {
    const assignment = await resolvedDeps.repo.createFacultyAssignment({
      facultyProfileId: input.facultyProfileId,
      subjectOfferingId: input.subjectOfferingId,
      studentGroupScope: input.studentGroupScope || null,
      canViewStudentProgress: Boolean(input.canViewStudentProgress),
      actorProfileId: context.profile.id,
    });
    return {
      assignment: {
        id: assignment.id,
        facultyProfileId: assignment.faculty_profile_id,
        subjectOfferingId: assignment.subject_offering_id,
        studentGroupScope: assignment.student_group_scope || null,
        canViewStudentProgress: assignment.can_view_student_progress === true,
        isActive: assignment.is_active === true,
      },
    };
  } catch (error) {
    if (error?.category === "conflict") {
      throw new AppError(
        "ASSIGNMENT_EXISTS",
        "This faculty member is already assigned to that subject offering.",
        { status: 409 }
      );
    }
    if (error?.category === "foreign_key") {
      throw new AppError(
        "INVALID_REFERENCE",
        "The selected subject offering does not exist.",
        { status: 400 }
      );
    }
    throw error;
  }
}

/**
 * Lists only the approved faculty member's own assignments.
 * @param {{ context: any, deps?: any }} params
 */
export async function listFacultyAssignmentsService({ context, deps }) {
  assertFacultyApproved(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const rows = await resolvedDeps.repo.listFacultyAssignmentsByProfile(
    context.facultyProfile.id
  );
  return {
    assignments: rows.map((row) => ({
      id: row.id,
      subjectOfferingId: row.subject_offering_id,
      studentGroupScope: row.student_group_scope || null,
      canViewStudentProgress: row.can_view_student_progress === true,
      isActive: row.is_active === true,
    })),
  };
}

/**
 * Clears the session cookie and revokes Firebase refresh tokens when the
 * session was valid. Revocation is best-effort so logout always succeeds.
 * @param {{ request: Request, deps?: any }} params
 */
export async function logoutService({ request, deps }) {
  const resolvedDeps = deps || getDefaultAuthDeps();
  const sessionCookie = getSessionCookieFromRequest(request);
  const bearer = getBearerTokenFromRequest(request);

  let uid = null;
  try {
    if (sessionCookie) {
      const decoded = await resolvedDeps.auth.verifySessionCookie(sessionCookie);
      uid = decoded?.uid || decoded?.user_id || decoded?.sub || null;
    } else if (bearer) {
      const decoded = await resolvedDeps.auth.verifyIdToken(bearer);
      uid = decoded?.uid || decoded?.user_id || decoded?.sub || null;
    }
  } catch {
    // Invalid/expired sessions still get their cookie cleared.
  }

  if (uid) {
    try {
      await resolvedDeps.auth.revokeRefreshTokens(uid);
    } catch {
      // Cookie clearing remains authoritative for this browser.
    }
  }

  return { loggedOut: true };
}

/**
 * Updates a student's own profile? Not part of Phase 4; active profile guard
 * is exported for future modules.
 */
export { assertActiveProfile };
