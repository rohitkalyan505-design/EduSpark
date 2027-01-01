const FIREBASE_ERROR_MESSAGES = {
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/invalid-login-credentials": "The email or password is incorrect.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/user-not-found": "The email or password is incorrect.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
  "auth/weak-password": "Choose a stronger password with at least 8 characters, a letter and a number.",
  "auth/too-many-requests":
    "Too many verification or sign-in attempts. Wait a few minutes before requesting another email.",
  "auth/quota-exceeded":
    "Verification email sending quota was temporarily reached. Try again later or contact the administrator.",
  "auth/unauthorized-continue-uri":
    "Verification link domain is not allowlisted in Firebase Authentication settings.",
  "auth/invalid-continue-uri": "Verification redirect URL configuration is invalid.",
  "auth/missing-continue-uri": "Verification redirect URL is missing.",
  "auth/expired-action-code": "This verification or reset link has expired. Request a new one.",
  "auth/invalid-action-code":
    "This verification or reset link has already been used or is invalid.",
  "auth/user-token-expired":
    "Your browser sign-in session expired. Sign in again to refresh verification status.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/user-disabled": "This account is disabled. Contact support for help.",
  "auth/config-missing": "Authentication is not configured yet. Contact the administrator.",
  "auth/no-current-user":
    "Sign in on this device again before checking or resending your verification email.",
};

/**
 * Maps a Firebase or API error to a short, safe user-facing message.
 * @param {any} error
 * @param {string} [fallback]
 * @returns {string}
 */
export function getAuthErrorMessage(error, fallback = "Something went wrong. Try again.") {
  if (!error) return fallback;
  if (error.code && FIREBASE_ERROR_MESSAGES[error.code]) {
    return FIREBASE_ERROR_MESSAGES[error.code];
  }
  if (typeof error.message === "string" && error.message.length > 0 && !error.code) {
    return error.message;
  }
  return fallback;
}

/**
 * Appends honest verification-email request status when redirecting to /verify-email.
 * Never leaks secrets or tokens in query params.
 * @param {string} nextPath
 * @param {{ verificationEmailRequested?: boolean, verificationErrorCode?: string | null }} [verificationResult]
 * @returns {string}
 */
export function buildVerificationNextPath(nextPath, verificationResult) {
  const target = nextPath || "/verify-email";
  if (target !== "/verify-email") {
    return target;
  }
  if (!verificationResult) {
    return target;
  }
  const params = new URLSearchParams();
  if (verificationResult.verificationEmailRequested) {
    params.set("emailStatus", "sent");
  } else {
    params.set("emailStatus", "failed");
    if (verificationResult.verificationErrorCode) {
      params.set("code", String(verificationResult.verificationErrorCode));
    }
  }
  return `/verify-email?${params.toString()}`;
}
