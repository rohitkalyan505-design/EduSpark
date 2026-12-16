const FIREBASE_ERROR_MESSAGES = {
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/invalid-login-credentials": "The email or password is incorrect.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/user-not-found": "The email or password is incorrect.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
  "auth/weak-password": "Choose a stronger password with at least 8 characters, a letter and a number.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/user-disabled": "This account is disabled. Contact support for help.",
  "auth/config-missing": "Authentication is not configured yet. Contact the administrator.",
  "auth/no-current-user": "You are not signed in.",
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
