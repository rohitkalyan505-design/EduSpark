import { cookies } from "next/headers";
import { connection } from "next/server";
import { AppError } from "@/server/errors";
import {
  SESSION_COOKIE_NAME,
  getBearerTokenFromRequest,
  getSessionCookieFromRequest,
} from "@/server/auth/cookies";
import {
  getFirebaseAdminAuth,
  logFirebaseAuthFailure,
  verifyFirebaseIdToken,
  verifyFirebaseSessionCookie,
} from "@/server/firebase/admin";
import { resolvePrimaryRole } from "@/server/policies/authPolicies";
import * as defaultUserRepository from "@/server/repositories/userRepository";

/**
 * Builds the default server dependencies for auth operations.
 * Tests can pass their own dependencies instead of touching Firebase/Supabase.
 * @returns {{ auth: any, repo: any }}
 */
export function getDefaultAuthDeps() {
  return {
    auth: {
      verifyIdToken: (token) => verifyFirebaseIdToken(token),
      verifySessionCookie: (cookie) => verifyFirebaseSessionCookie(cookie),
      createSessionCookie: (idToken, options) =>
        getFirebaseAdminAuth().createSessionCookie(idToken, options),
      revokeRefreshTokens: (uid) =>
        getFirebaseAdminAuth().revokeRefreshTokens(uid),
      getUser: (uid) => getFirebaseAdminAuth().getUser(uid),
    },
    repo: defaultUserRepository,
  };
}

/**
 * Resolves trusted profile, role and scope data from a verified Firebase
 * token payload. Never accepts a role or account status from the client.
 * @param {import("firebase-admin/auth").DecodedIdToken | any} decoded
 * @param {any} repo
 * @returns {Promise<any>}
 */
export async function resolveAuthContext(decoded, repo) {
  const uid = decoded?.uid || decoded?.user_id || decoded?.sub || null;
  if (!uid) {
    throw new AppError("UNAUTHENTICATED", "The provided token is invalid.", {
      status: 401,
    });
  }

  const emailVerified =
    decoded.email_verified === true || decoded.email_verified === "true";
  const email =
    typeof decoded.email === "string" ? decoded.email.toLowerCase() : null;

  const context = {
    uid,
    email,
    emailVerified,
    profile: null,
    role: null,
    studentProfile: null,
    facultyProfile: null,
    facultyRequest: null,
    entitlement: null,
    tokenType: null,
  };

  let profile = await repo.findProfileByFirebaseUid(uid);
  if (!profile) {
    if (typeof repo.findLatestFacultyRequest === "function") {
      context.facultyRequest =
        (await repo.findLatestFacultyRequest({ firebaseUid: uid, email })) || null;
    }
    return context;
  }

  if (emailVerified === true && profile.email_verified !== true) {
    const updated = await repo.updateProfileEmailVerified(profile.id, true);
    profile = updated || { ...profile, email_verified: true };
  }

  const roleRows = await repo.findActiveRolesForProfile(profile.id);
  const role = resolvePrimaryRole(roleRows);

  context.profile = profile;
  context.role = role;

  if (role === "student") {
    const [studentProfile, entitlement] = await Promise.all([
      repo.findStudentProfile(profile.id),
      repo.findActiveEntitlement(profile.id),
    ]);
    context.studentProfile = studentProfile;
    context.entitlement = entitlement;
  }
  if (role === "faculty") {
    context.facultyProfile = await repo.findFacultyProfile(profile.id);
    if (
      context.facultyProfile?.id &&
      typeof repo.listFacultyAssignmentsByProfile === "function"
    ) {
      const assignments = await repo.listFacultyAssignmentsByProfile(
        context.facultyProfile.id
      );
      context.facultyAssignments = (assignments || []).filter(
        (row) => row && row.is_active !== false
      );
    }
  }

  return context;
}

/**
 * Authenticates a Route Handler request using either the Authorization Bearer
 * Firebase ID token or the HttpOnly session cookie, then resolves the trusted
 * application context.
 * @param {Request} request
 * @param {{ auth: any, repo: any }} deps
 * @returns {Promise<any>}
 */
export async function authenticateRequest(request, deps) {
  if (!request || typeof request.headers?.get !== "function") {
    throw new AppError("UNAUTHENTICATED", "Authentication is required.", {
      status: 401,
    });
  }
  const bearerToken = getBearerTokenFromRequest(request);
  const sessionCookie = getSessionCookieFromRequest(request);

  let decoded;
  try {
    if (bearerToken) {
      decoded = await deps.auth.verifyIdToken(bearerToken);
      decoded = { ...decoded, tokenType: "id_token" };
    } else if (sessionCookie) {
      decoded = await deps.auth.verifySessionCookie(sessionCookie);
      decoded = { ...decoded, tokenType: "session_cookie" };
    } else {
      throw new AppError("UNAUTHENTICATED", "Authentication is required.", {
        status: 401,
      });
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    logFirebaseAuthFailure(
      bearerToken ? "authenticateRequest.verifyIdToken" : "authenticateRequest.verifySessionCookie",
      error
    );
    throw new AppError(
      "INVALID_SESSION",
      "Your session is invalid or has expired. Sign in again.",
      { status: 401 }
    );
  }

  const context = await resolveAuthContext(decoded, deps.repo);
  context.tokenType = decoded.tokenType;
  return context;
}

/**
 * Authenticates a request when credentials are present; returns null when no
 * credentials were supplied. Invalid credentials still fail with 401.
 * @param {Request} request
 * @param {{ auth: any, repo: any }} deps
 * @returns {Promise<any | null>}
 */
export async function authenticateRequestOptional(request, deps) {
  if (!request || typeof request.headers?.get !== "function") return null;
  const hasBearer = Boolean(getBearerTokenFromRequest(request));
  const hasCookie = Boolean(getSessionCookieFromRequest(request));
  if (!hasBearer && !hasCookie) return null;
  return authenticateRequest(request, deps);
}

/**
 * Reads the session cookie in a Server Component, verifies it with Firebase
 * Admin, and resolves the trusted context. Returns null when unauthenticated.
 * Configuration errors are returned as a separate status so pages can show a
 * safe service-unavailable state.
 * @param {{ auth?: any, repo?: any }} [deps]
 * @returns {Promise<{ status: "unauthenticated" | "config_missing" | "authenticated", context: any | null, error?: any }>}
 */
export async function getServerPageAuth(deps) {
  await connection();
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return { status: "unauthenticated", context: null };
  }

  const resolvedDeps = deps || getDefaultAuthDeps();
  let decoded;
  try {
    decoded = await resolvedDeps.auth.verifySessionCookie(sessionCookie);
  } catch (error) {
    if (error?.code === "SERVICE_NOT_CONFIGURED") {
      return { status: "config_missing", context: null, error };
    }
    logFirebaseAuthFailure("getServerPageAuth.verifySessionCookie", error);
    return { status: "unauthenticated", context: null };
  }

  try {
    const context = await resolveAuthContext(decoded, resolvedDeps.repo);
    context.tokenType = "session_cookie";
    return { status: "authenticated", context };
  } catch (error) {
    if (error?.code === "SERVICE_NOT_CONFIGURED") {
      return { status: "config_missing", context: null, error };
    }
    return { status: "unauthenticated", context: null };
  }
}

