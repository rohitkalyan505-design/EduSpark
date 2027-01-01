import { redirect } from "next/navigation";
import { getServerPageAuth } from "@/server/auth/context";
import { evaluatePageUserAccess } from "@/server/auth/pageAccess";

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
  const state = await getServerPageAuth(options.deps);
  if (state.status === "unauthenticated") redirect("/login");
  if (state.status === "config_missing") {
    return { status: "config_missing", context: null };
  }

  const evaluation = evaluatePageUserAccess(state.context, options);
  if (evaluation.status === "redirect") {
    redirect(evaluation.to);
  }
  return evaluation;
}

