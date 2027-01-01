import { AppError } from "@/server/errors";

export const ROLE_CODES = /** @type {const} */ (["student", "faculty", "admin"]);

// Higher index wins when a profile has more than one active role.
const ROLE_PRIORITY = { student: 1, faculty: 2, admin: 3 };

/**
 * Returns the highest-privilege role code from an array of role rows.
 * @param {Array<{ code?: string } | string>} roles
 * @returns {"student" | "faculty" | "admin" | null}
 */
export function resolvePrimaryRole(roles) {
  if (!Array.isArray(roles) || roles.length === 0) return null;
  let best = null;
  for (const role of roles) {
    const code = typeof role === "string" ? role : role?.code;
    if (!ROLE_CODES.includes(code)) continue;
    if (!best || ROLE_PRIORITY[code] > ROLE_PRIORITY[best]) {
      best = code;
    }
  }
  return best;
}

/**
 * Throws 401 when no verified identity is present.
 * @param {any} context
 */
export function assertAuthenticated(context) {
  if (!context || !context.uid) {
    throw new AppError("UNAUTHENTICATED", "Authentication is required.", {
      status: 401,
    });
  }
}

/**
 * Requires a verified email before app access.
 * @param {any} context
 */
export function assertEmailVerified(context) {
  assertAuthenticated(context);
  if (context.emailVerified !== true) {
    throw new AppError(
      "EMAIL_NOT_VERIFIED",
      "Verify your email address before using this feature.",
      { status: 403 }
    );
  }
}

/**
 * Requires an existing trusted profile whose account_status is active.
 * @param {any} context
 */
export function assertActiveProfile(context) {
  assertEmailVerified(context);
  if (!context.profile) {
    throw new AppError(
      "PROFILE_REQUIRED",
      "Complete your EduSpark profile before using this feature.",
      { status: 404 }
    );
  }
  const status = context.profile.account_status;
  if (status === "suspended") {
    throw new AppError(
      "ACCOUNT_SUSPENDED",
      "This account is suspended. Contact support for help.",
      { status: 403 }
    );
  }
  if (status === "deleted" || status === "deleted_requested") {
    throw new AppError(
      "ACCOUNT_DISABLED",
      "This account is disabled or scheduled for deletion.",
      { status: 403 }
    );
  }
  if (status !== "active") {
    throw new AppError(
      "ACCOUNT_INACTIVE",
      "This account is not active. Contact support for help.",
      { status: 403 }
    );
  }
}

/**
 * Requires an active profile with one of the allowed database roles.
 * @param {any} context
 * @param {readonly string[]} allowedRoles
 */
export function assertRole(context, allowedRoles) {
  assertActiveProfile(context);
  if (!context.role || !allowedRoles.includes(context.role)) {
    throw new AppError(
      "FORBIDDEN_ROLE",
      "You do not have permission to perform this action.",
      { status: 403 }
    );
  }
}

/**
 * Administrator-only guard.
 * @param {any} context
 */
export function assertAdmin(context) {
  assertRole(context, ["admin"]);
}

/**
 * Student-only guard.
 * @param {any} context
 */
export function assertStudent(context) {
  assertRole(context, ["student"]);
}

/**
 * Approved-faculty guard. Pending or rejected faculty accounts are blocked.
 * @param {any} context
 */
export function assertFacultyApproved(context) {
  assertRole(context, ["faculty"]);
  const approval = context.facultyProfile?.approval_status;
  if (approval !== "approved") {
    throw new AppError(
      "FACULTY_NOT_APPROVED",
      "Faculty access is available only after administrator approval.",
      { status: 403 }
    );
  }
}

/**
 * Checks that an approved faculty member has an active assignment to the
 * requested subject offering. Returns the matching assignment or throws 403.
 * @param {any} context
 * @param {string} subjectOfferingId
 * @param {Array<{ subject_offering_id?: string, is_active?: boolean, faculty_profile_id?: string }>} [assignments]
 * @returns {any}
 */
export function assertFacultyOfferingAccess(context, subjectOfferingId, assignments) {
  assertFacultyApproved(context);
  if (!subjectOfferingId) {
    throw new AppError("VALIDATION_ERROR", "Subject offering is required.", {
      status: 400,
    });
  }
  const facultyProfileId = context.facultyProfile?.id;
  const rows = Array.isArray(assignments) ? assignments : [];
  const assignment = rows.find(
    (row) =>
      row &&
      row.is_active === true &&
      row.subject_offering_id === subjectOfferingId &&
      (!row.faculty_profile_id || row.faculty_profile_id === facultyProfileId)
  );
  if (!assignment) {
    throw new AppError(
      "FORBIDDEN_SUBJECT",
      "You are not assigned to this subject offering.",
      { status: 403 }
    );
  }
  return assignment;
}

/**
 * Returns true when the context can view a given subject offering.
 * @param {any} context
 * @param {string} subjectOfferingId
 * @param {Array<{ subject_offering_id?: string, is_active?: boolean }>} [assignments]
 * @returns {boolean}
 */
export function canAccessOffering(context, subjectOfferingId, assignments) {
  try {
    assertFacultyOfferingAccess(context, subjectOfferingId, assignments);
    return true;
  } catch {
    return false;
  }
}

/**
 * Authorizes an approved faculty member to contribute content for any active
 * subject offering within their approved department. Never trusts a
 * client-supplied department id; always compares the offering's persisted
 * department_id against context.facultyProfile.primary_department_id.
 * @param {any} context
 * @param {{ id?: string, department_id?: string, is_active?: boolean } | null} subjectOffering
 */
export function assertFacultyDepartmentOfferingAccess(context, subjectOffering) {
  assertFacultyApproved(context);
  const approvedDepartmentId = context.facultyProfile?.primary_department_id;
  if (!approvedDepartmentId) {
    throw new AppError(
      "FORBIDDEN_DEPARTMENT",
      "Your faculty profile is missing an approved department. Contact an administrator.",
      { status: 403 }
    );
  }
  if (!subjectOffering) {
    throw new AppError("NOT_FOUND", "Subject offering was not found.", {
      status: 404,
    });
  }
  if (subjectOffering.is_active === false) {
    throw new AppError(
      "VALIDATION_ERROR",
      "The selected subject offering is not active.",
      { status: 400 }
    );
  }
  if (subjectOffering.department_id !== approvedDepartmentId) {
    throw new AppError(
      "FORBIDDEN_DEPARTMENT",
      "You can only upload or manage content for subjects in your approved department.",
      { status: 403 }
    );
  }
  return true;
}

/**
 * Resolves the canonical faculty access state from trusted server records.
 * Department-based model: approved faculty with a linked faculty_profile have
 * immediate workspace access for their approved department without requiring
 * individual subject assignments.
 * @param {any} context
 * @returns {"pending" | "approved" | "approved_unlinked" | "rejected" | "suspended"}
 */
export function getFacultyAccessState(context) {
  const approval =
    context?.facultyProfile?.approval_status ||
    context?.facultyRequest?.request_status ||
    "pending";
  if (approval === "rejected") return "rejected";
  if (approval === "suspended") return "suspended";
  if (approval === "approved") {
    if (context?.facultyProfile?.approval_status === "approved") {
      return "approved";
    }
    return "approved_unlinked";
  }
  return "pending";
}

/**
 * Returns the redirect path for an auth context, following the documented
 * role and account-status redirect table.
 * @param {any} context
 * @returns {string}
 */
export function getRedirectPathForContext(context) {
  if (!context || !context.uid) return "/login";
  if (context.emailVerified !== true) return "/verify-email";
  if (!context.profile) {
    if (context.facultyRequest) return "/faculty-status";
    return "/onboarding";
  }

  const status = context.profile.account_status;
  if (status === "pending") return "/account-status";
  if (status === "suspended") return "/account-status";
  if (status === "deleted" || status === "deleted_requested") {
    return "/account-status";
  }

  if (context.role === "admin") return "/admin/dashboard";
  if (context.role === "student") return "/student/dashboard";
  if (context.role === "faculty") {
    if (getFacultyAccessState(context) === "approved" && context.facultyProfile?.approval_status === "approved") {
      return "/faculty/dashboard";
    }
    return "/faculty-status";
  }
  return "/account-status";
}

/**
 * Returns a narrow, client-safe view of an auth context. Tokens, secrets and
 * internal row metadata are never included.
 * @param {any} context
 */
export function sanitizeAuthContext(context) {
  if (!context || !context.uid) return null;
  return {
    uid: context.uid,
    email: context.email || context.profile?.email || null,
    emailVerified: context.emailVerified === true,
    role: context.role || null,
    profile: context.profile
      ? {
          id: context.profile.id,
          email: context.profile.email,
          fullName: context.profile.full_name,
          accountStatus: context.profile.account_status,
          emailVerified: context.profile.email_verified === true,
        }
      : null,
    studentProfile: context.studentProfile
      ? {
          id: context.studentProfile.id,
          institutionId: context.studentProfile.institution_id,
          departmentId: context.studentProfile.department_id,
          academicProgramId: context.studentProfile.academic_program_id,
          regulationId: context.studentProfile.regulation_id,
          academicYearId: context.studentProfile.academic_year_id,
          semesterId: context.studentProfile.semester_id,
          rollNumber: context.studentProfile.roll_number || null,
        }
      : null,
    facultyProfile: context.facultyProfile
      ? {
          id: context.facultyProfile.id,
          institutionId: context.facultyProfile.institution_id,
          primaryDepartmentId: context.facultyProfile.primary_department_id,
          designation: context.facultyProfile.designation || null,
          approvalStatus: context.facultyProfile.approval_status,
          accessState: getFacultyAccessState(context),
          activeAssignmentCount: Array.isArray(context.facultyAssignments)
            ? context.facultyAssignments.filter((row) => row && row.is_active !== false).length
            : null,
        }
      : null,
    facultyRequest: context.facultyRequest
      ? {
          id: context.facultyRequest.id,
          status: context.facultyRequest.request_status,
          rejectionReason: context.facultyRequest.rejection_reason || null,
        }
      : null,
    entitlement: context.entitlement
      ? {
          status: context.entitlement.entitlement_status,
          startsAt: context.entitlement.starts_at,
          expiresAt: context.entitlement.expires_at || null,
        }
      : null,
  };
}

