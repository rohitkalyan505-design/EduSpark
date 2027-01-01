import {
  getFacultyAccessState,
  getRedirectPathForContext,
} from "@/server/policies/authPolicies";

/**
 * Evaluates whether a trusted auth context may view a protected page.
 * This is pure server-side authorization logic; it never reads browser
 * supplied roles or status.
 * @param {any} context
 * @param {{ allowedRoles?: readonly string[] | null, allowNoProfile?: boolean, allowInactive?: boolean }} [options]
 * @returns {{ status: "redirect", to: string } | { status: "ok", context: any, nextPath: string }}
 */
export function evaluatePageUserAccess(context, options = {}) {
  const {
    allowedRoles = null,
    allowNoProfile = false,
    allowPendingFaculty = false,
    allowInactive = false,
  } = options;

  if (!context || !context.uid) {
    return { status: "redirect", to: "/login" };
  }

  const nextPath = getRedirectPathForContext(context);

  if (context.emailVerified !== true) {
    return { status: "redirect", to: "/verify-email" };
  }

  if (!context.profile) {
    if (context.facultyRequest) {
      if (allowPendingFaculty) {
        return { status: "ok", context, nextPath };
      }
      return { status: "redirect", to: "/faculty-status" };
    }
    if (!allowNoProfile) {
      return { status: "redirect", to: "/onboarding" };
    }
    return { status: "ok", context, nextPath };
  }

  const accountStatus = context.profile.account_status;
  if (accountStatus !== "active" && !allowInactive) {
    return { status: "redirect", to: "/account-status" };
  }
  if (accountStatus !== "active") {
    return { status: "ok", context, nextPath };
  }

  if (allowedRoles) {
    if (!allowedRoles.includes(context.role)) {
      if (
        context.role === "faculty" &&
        getFacultyAccessState(context) !== "approved"
      ) {
        return { status: "redirect", to: "/faculty-status" };
      }
      return {
        status: "redirect",
        to: nextPath === "/onboarding" ? "/account-status" : nextPath,
      };
    }
    if (
      allowedRoles.includes("faculty") &&
      context.role === "faculty" &&
      context.facultyProfile?.approval_status !== "approved" &&
      !allowPendingFaculty
    ) {
      return { status: "redirect", to: "/faculty-status" };
    }
  }

  return { status: "ok", context, nextPath };
}

