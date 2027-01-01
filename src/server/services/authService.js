import { AppError, ConfigurationError } from "@/server/errors";
import {
  SESSION_MAX_AGE_MS,
  getSessionCookieFromRequest,
  getBearerTokenFromRequest,
} from "@/server/auth/cookies";
import { getDefaultAuthDeps, resolveAuthContext } from "@/server/auth/context";
import { logFirebaseAuthFailure } from "@/server/firebase/admin";
import * as defaultAcademicRepository from "@/server/repositories/academicRepository";
import {
  assertAdmin,
  assertActiveProfile,
  assertEmailVerified,
  assertFacultyApproved,
  getRedirectPathForContext,
  sanitizeAuthContext,
} from "@/server/policies/authPolicies";

function mapFirebaseAuthError(error, operation = "verify") {
  logFirebaseAuthFailure(operation, error);
  const code = error?.code || "";
  if (code === "app/invalid-credential" || code === "auth/invalid-credential") {
    return new ConfigurationError(
      "Firebase Admin credentials could not be authenticated on the server."
    );
  }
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
    throw mapFirebaseAuthError(error, "verifyIdToken");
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
    throw mapFirebaseAuthError(error, "createSessionCookie");
  }

  return {
    sessionCookie,
    user: sanitizeAuthContext(context),
    nextPath: getRedirectPathForContext(context),
  };
}

function academicSelectionError(field, message) {
  return new AppError("INVALID_ACADEMIC_SELECTION", message, {
    status: 400,
    details: [{ field, message }],
  });
}

async function validateStudentAcademicSelection(input, resolvedDeps) {
  const academicRepo = resolvedDeps.academicRepo || defaultAcademicRepository;
  const structure = await academicRepo.listActiveAcademicStructure();

  const institution = (structure.institutions || []).find(
    (row) => row.id === input.institutionId
  );
  if (!institution) {
    throw academicSelectionError("institutionId", "Selected institution is not available.");
  }

  const department = (structure.departments || []).find(
    (row) => row.id === input.departmentId && row.institution_id === institution.id
  );
  if (!department) {
    throw academicSelectionError(
      "departmentId",
      "Selected department is not valid for the chosen institution."
    );
  }

  const program = (structure.academicPrograms || []).find(
    (row) => row.id === input.academicProgramId && row.institution_id === institution.id
  );
  if (!program) {
    throw academicSelectionError(
      "academicProgramId",
      "Selected academic programme is not valid for the chosen institution."
    );
  }

  const matchingRegulations = (structure.regulations || []).filter(
    (row) =>
      row.institution_id === institution.id && row.academic_program_id === program.id
  );
  let validatedRegulationId = null;
  if (matchingRegulations.length > 0) {
    if (!input.regulationId) {
      throw academicSelectionError("regulationId", "Regulation is required.");
    }
    const regulation = matchingRegulations.find((row) => row.id === input.regulationId);
    if (!regulation) {
      throw academicSelectionError(
        "regulationId",
        "Selected regulation is not valid for the chosen programme."
      );
    }
    validatedRegulationId = regulation.id;
  } else if (input.regulationId) {
    throw academicSelectionError(
      "regulationId",
      "No active regulation matches the selected programme."
    );
  }

  const academicYear = (structure.academicYears || []).find(
    (row) => row.id === input.academicYearId && row.academic_program_id === program.id
  );
  if (!academicYear) {
    throw academicSelectionError(
      "academicYearId",
      "Selected academic year is not valid for the chosen programme."
    );
  }

  const semester = (structure.semesters || []).find(
    (row) => row.id === input.semesterId && row.academic_year_id === academicYear.id
  );
  if (!semester) {
    throw academicSelectionError(
      "semesterId",
      "Selected semester is not valid for the chosen academic year."
    );
  }

  return validatedRegulationId;
}

async function validateFacultyAcademicSelection(input, resolvedDeps) {
  const academicRepo = resolvedDeps.academicRepo || defaultAcademicRepository;
  const structure = await academicRepo.listActiveAcademicStructure();

  const institution = (structure.institutions || []).find(
    (row) => row.id === input.institutionId
  );
  if (!institution) {
    throw academicSelectionError("institutionId", "Selected institution is not available.");
  }

  const department = (structure.departments || []).find(
    (row) => row.id === input.departmentId && row.institution_id === institution.id
  );
  if (!department) {
    throw academicSelectionError(
      "departmentId",
      "Selected department is not valid for the chosen institution."
    );
  }
}

/**
 * Creates the student profile, student role and academic placement for a
 * verified Firebase user. The UID, email and role come from the server only.
 * @param {{ context: any, input: any, deps?: any }} params
 */
export async function registerStudentService({ context, input, deps }) {
  assertEmailVerified(context);
  if (context.role === "admin") {
    throw new AppError(
      "ALREADY_ADMIN",
      "Administrator accounts cannot be converted to student profiles.",
      { status: 403 }
    );
  }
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
  const validatedRegulationId = await validateStudentAcademicSelection(input, resolvedDeps);

  try {
    await resolvedDeps.repo.createStudentAccount({
      firebaseUid: context.uid,
      email: context.email,
      fullName: input.fullName,
      institutionId: input.institutionId,
      departmentId: input.departmentId,
      academicProgramId: input.academicProgramId,
      regulationId: validatedRegulationId,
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
  await validateFacultyAcademicSelection(input, resolvedDeps);
  const firebaseUid = context?.uid || null;
  const email = input.email.toLowerCase();

  const existing = await resolvedDeps.repo.findPendingFacultyRequest({
    firebaseUid,
    email,
  });
  if (existing) {
    // Idempotent recovery: returning the existing pending request lets a
    // partially completed registration finish without creating a duplicate.
    return {
      request: {
        id: existing.id,
        status: existing.request_status,
        email: existing.email,
      },
      alreadyPending: true,
    };
  }

  let request;
  try {
    request = await resolvedDeps.repo.createFacultyRequest({
      firebaseUid,
      email,
      fullName: input.fullName,
      institutionId: input.institutionId,
      departmentId: input.departmentId,
      designation: input.designation || null,
      notes: input.notes || null,
    });
  } catch (error) {
    if (error?.category === "conflict") {
      const recovered = await resolvedDeps.repo.findPendingFacultyRequest({
        firebaseUid,
        email,
      });
      if (recovered) {
        return {
          request: {
            id: recovered.id,
            status: recovered.request_status,
            email: recovered.email,
          },
          alreadyPending: true,
        };
      }
    }
    throw error;
  }

  return {
    request: {
      id: request.id,
      status: request.request_status,
      email: request.email,
    },
  };
}

/**
 * Lists faculty requests for administrators, enriched with activation and assignment state.
 * @param {{ context: any, status?: string, deps?: any }} params
 */
export async function listFacultyRequestsService({ context, status, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const requests = await resolvedDeps.repo.listFacultyRequests({ status });
  const canLoadFacultyProfiles =
    typeof resolvedDeps.repo.listAllFacultyProfilesWithAssignments === "function";
  const facultyProfiles = canLoadFacultyProfiles
    ? await resolvedDeps.repo.listAllFacultyProfilesWithAssignments()
    : [];

  const facultyByUid = new Map();
  const facultyByEmail = new Map();
  for (const fp of facultyProfiles || []) {
    const profile = Array.isArray(fp.profiles) ? fp.profiles[0] : fp.profiles;
    if (profile?.email) {
      facultyByEmail.set(profile.email.toLowerCase(), fp);
    }
    if (profile?.firebase_uid) {
      facultyByUid.set(profile.firebase_uid, fp);
    }
  }

  return {
    requests: requests.map((request) => {
      const matchedFaculty =
        (request.firebase_uid && facultyByUid.get(request.firebase_uid)) ||
        (request.email && facultyByEmail.get(request.email.toLowerCase())) ||
        null;
      const assignments = (matchedFaculty?.faculty_assignments || []).map((a) => ({
        id: a.id,
        subjectOfferingId: a.subject_offering_id,
        studentGroupScope: a.student_group_scope || null,
        canViewStudentProgress: a.can_view_student_progress === true,
        isActive: a.is_active === true,
        assignedAt: a.assigned_at || null,
      }));
      const activeCount = assignments.filter((a) => a.isActive).length;

      let activationStatus = "awaiting_approval";
      if (request.request_status === "rejected") {
        activationStatus = "rejected";
      } else if (request.request_status === "approved") {
        activationStatus = "active";
      }

      return {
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
        facultyProfileId: matchedFaculty?.id || null,
        approvalStatus: matchedFaculty?.approval_status || null,
        activationStatus,
        activeAssignmentCount: activeCount,
        assignments,
      };
    }),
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
  let relinkFirebaseUid = false;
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
    if (
      request.firebase_uid &&
      existingProfile.firebase_uid &&
      existingProfile.firebase_uid !== request.firebase_uid
    ) {
      let oldUidExists = null;
      if (typeof resolvedDeps.auth?.getUser === "function") {
        try {
          await resolvedDeps.auth.getUser(existingProfile.firebase_uid);
          oldUidExists = true;
        } catch (err) {
          if (err?.code === "auth/user-not-found") {
            oldUidExists = false;
          } else {
            throw err;
          }
        }
      }
      if (oldUidExists === true) {
        throw new AppError(
          "ACCOUNT_UID_CONFLICT",
          "An active account with this email already exists under a different sign-in identity.",
          { status: 409 }
        );
      }
      if (oldUidExists === false) {
        relinkFirebaseUid = true;
      }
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
    relinkFirebaseUid,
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
 * Lists all faculty profiles and assignments for administrator management.
 * @param {{ context: any, deps?: any }} params
 */
export async function listAdminFacultyAssignmentsService({ context, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const profiles = await resolvedDeps.repo.listAllFacultyProfilesWithAssignments();
  return {
    faculty: (profiles || []).map((fp) => {
      const profile = Array.isArray(fp.profiles) ? fp.profiles[0] : fp.profiles;
      const assignments = (fp.faculty_assignments || []).map((a) => ({
        id: a.id,
        subjectOfferingId: a.subject_offering_id,
        studentGroupScope: a.student_group_scope || null,
        canViewStudentProgress: a.can_view_student_progress === true,
        isActive: a.is_active === true,
        assignedAt: a.assigned_at || null,
      }));
      return {
        facultyProfileId: fp.id,
        profileId: fp.profile_id,
        fullName: profile?.full_name || "Faculty",
        email: profile?.email || "",
        accountStatus: profile?.account_status || "active",
        institutionId: fp.institution_id,
        primaryDepartmentId: fp.primary_department_id,
        designation: fp.designation || null,
        approvalStatus: fp.approval_status,
        approvedAt: fp.approved_at || null,
        activeAssignmentCount: assignments.filter((a) => a.isActive).length,
        assignments,
      };
    }),
  };
}

/**
 * Updates an existing faculty assignment (active toggle, group scope, progress flag).
 * @param {{ context: any, assignmentId: string, input: any, deps?: any }} params
 */
export async function updateFacultyAssignmentService({ context, assignmentId, input, deps }) {
  assertAdmin(context);
  const resolvedDeps = deps || getDefaultAuthDeps();
  const assignment = await resolvedDeps.repo.updateFacultyAssignment({
    assignmentId,
    isActive: input.isActive,
    studentGroupScope: input.studentGroupScope,
    canViewStudentProgress: input.canViewStudentProgress,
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

