import { redirect } from "next/navigation";
import { getServerPageAuth } from "@/server/auth/context";
import { getRedirectPathForContext } from "@/server/policies/authPolicies";

/**
 * Server-side page guard. Reads and verifies the HttpOnly session cookie,
 * resolves the trusted role from the database, and redirects blocked users
 * according to the documented auth redirect table.
 * @param {{
 *   allowedRoles?: readonly string[] | null,
 *   allowNoProfile?: boolean,
 *   allowInactive?: boolean,
 *   deps?: any,
 * }} [options]
 * @returns {Promise<{ status: "config_missing", context: null } | { status: "ok", context: any, nextPath: string }>}
 */
export async function requirePageUser(options = {}) {
  const {
    allowedRoles = null,
    allowNoProfile = false,
    allowInactive = false,
    deps,
  } = options;

  const state = await getServerPageAuth(deps);
  if (state.status === "unauthenticated") redirect("/login");
  if (state.status === "config_missing") {
    return { status: "config_missing", context: null };
  }

  const context = state.context;
  const nextPath = getRedirectPathForContext(context);

  if (context.emailVerified !== true) redirect("/verify-email");

  if (!context.profile) {
    if (!allowNoProfile) redirect("/onboarding");
    return { status: "ok", context, nextPath };
  }

  const accountStatus = context.profile.account_status;
  if (accountStatus !== "active" && !allowInactive) {
    redirect("/account-status");
  }
  if (accountStatus !== "active") {
    return { status: "ok", context, nextPath };
  }

  if (allowedRoles) {
    if (!allowedRoles.includes(context.role)) {
      if (
        context.role === "faculty" &&
        context.facultyProfile?.approval_status !== "approved"
      ) {
        redirect("/faculty-status");
      }
      redirect(nextPath === "/onboarding" ? "/account-status" : nextPath);
    }
    if (
      allowedRoles.includes("faculty") &&
      context.role === "faculty" &&
      context.facultyProfile?.approval_status !== "approved"
    ) {
      redirect("/faculty-status");
    }
  }

  return { status: "ok", context, nextPath };
}
