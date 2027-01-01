import { AppError } from "@/server/errors";
import { getDefaultAuthDeps } from "@/server/auth/context";

/**
 * Provisions the initial administrator account from a verified Firebase
 * identity. This service is intended for the one-time bootstrap script only;
 * it is not exposed as a public API route.
 * @param {{ firebaseUid: string, email: string, fullName?: string, deps?: any }} params
 */
export async function provisionAdminAccountService({ firebaseUid, email, fullName, deps }) {
  if (typeof firebaseUid !== "string" || firebaseUid.trim() === "") {
    throw new AppError("VALIDATION_ERROR", "Firebase UID is required.", { status: 400 });
  }
  if (typeof email !== "string" || email.trim() === "") {
    throw new AppError("VALIDATION_ERROR", "Administrator email is required.", { status: 400 });
  }

  const resolvedDeps = deps || getDefaultAuthDeps();
  const result = await resolvedDeps.repo.ensureAdminAccount({
    firebaseUid: firebaseUid.trim(),
    email: email.trim(),
    fullName: (fullName || "").trim() || "Administrator",
  });

  return {
    profileId: result.profile.id,
    firebaseUid: result.profile.firebase_uid,
    email: result.profile.email,
    accountStatus: result.profile.account_status,
    created: result.created,
  };
}

