import { getApps, initializeApp } from "firebase/app";
import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  getAuth,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  verifyPasswordResetCode,
} from "firebase/auth";
import {
  assertFirebasePublicConfig,
  getFirebasePublicConfig,
} from "@/lib/firebase/config";
import { ensureFirebaseAuth } from "@/lib/firebase/ensureApp";

/**
 * Returns the canonical EduSpark application origin used for email action links.
 * Reads only the public NEXT_PUBLIC_APP_URL variable so it is safe for the browser.
 * @returns {string}
 */
export function getEduSparkAppOrigin() {
  const raw =
    typeof process !== "undefined" && process.env?.NEXT_PUBLIC_APP_URL
      ? process.env.NEXT_PUBLIC_APP_URL
      : "";
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).origin;
  } catch {
    return "";
  }
}

/**
 * Builds Firebase ActionCodeSettings that return users to an EduSpark page after
 * Firebase handles the email action. Returns null when no safe origin is configured.
 * @param {string} [path]
 * @returns {{ url: string } | null}
 */
export function buildActionCodeSettings(path = "/verify-email") {
  const origin = getEduSparkAppOrigin();
  if (!origin) return null;
  const normalizedPath =
    typeof path === "string" && path.startsWith("/") ? path : "/verify-email";
  return { url: `${origin}${normalizedPath}` };
}

/**
 * Sends a Firebase email action, falling back to the default action URL when a
 * custom continue URL is not allowlisted. This keeps delivery working while still
 * returning users to EduSpark whenever the domain is authorized.
 * @param {(settings?: any) => Promise<void>} send
 * @param {any} settings
 * @returns {Promise<void>}
 */
export async function sendFirebaseEmailWithFallback(send, settings) {
  if (!settings) {
    await send(undefined);
    return;
  }
  try {
    await send(settings);
  } catch (error) {
    if (error?.code === "auth/unauthorized-continue-uri") {
      await send(undefined);
      return;
    }
    throw error;
  }
}

/**
 * Returns the shared Firebase Auth instance for the browser.
 * The Firebase app is created lazily and reused on later calls.
 */
export function getFirebaseClientAuth() {
  const config = getFirebasePublicConfig();
  assertFirebasePublicConfig(config);
  return ensureFirebaseAuth({
    getApps,
    initializeApp,
    getAuth,
    config,
  });
}

/**
 * Signs in with email and password and returns a fresh Firebase ID token.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ idToken: string, emailVerified: boolean }>}
 */
export async function signInWithEmailPassword(email, password) {
  const auth = getFirebaseClientAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const idToken = await credential.user.getIdToken();
  return { idToken, emailVerified: credential.user.emailVerified };
}

/**
 * Creates a Firebase account and sends the verification email without swallowing delivery errors.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ idToken: string, emailVerified: boolean, verificationEmailRequested: boolean, verificationErrorCode: string | null }>}
 */
export async function registerFirebaseAccount(email, password) {
  const auth = getFirebaseClientAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  let verificationEmailRequested = false;
  let verificationErrorCode = null;
  try {
    await sendFirebaseEmailWithFallback(
      (settings) => sendEmailVerification(credential.user, settings),
      buildActionCodeSettings("/verify-email")
    );
    verificationEmailRequested = true;
  } catch (error) {
    verificationErrorCode =
      typeof error?.code === "string" && error.code.length > 0
        ? error.code
        : "auth/verification-send-failed";
  }
  const idToken = await credential.user.getIdToken();
  return {
    idToken,
    emailVerified: credential.user.emailVerified,
    verificationEmailRequested,
    verificationErrorCode,
  };
}

/**
 * Waits for Firebase Auth persistence hydration before reading currentUser.
 */
async function waitForAuthUser(auth) {
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }
  return auth.currentUser || null;
}

/**
 * Returns a fresh ID token for the currently signed-in Firebase user.
 * @param {boolean} [forceRefresh]
 * @returns {Promise<string>}
 */
export async function getFreshIdToken(forceRefresh = false) {
  const auth = getFirebaseClientAuth();
  const user = await waitForAuthUser(auth);
  if (!user) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  return user.getIdToken(forceRefresh);
}

/**
 * Sends a Firebase password reset email.
 * @param {string} email
 */
export async function sendPasswordResetEmailSafe(email) {
  const auth = getFirebaseClientAuth();
  await sendFirebaseEmailWithFallback(
    (settings) => sendPasswordResetEmail(auth, email, settings),
    buildActionCodeSettings("/login")
  );
}

export async function verifyPasswordResetCodeSafe(code) {
  const auth = getFirebaseClientAuth();
  return verifyPasswordResetCode(auth, code);
}

export async function confirmPasswordResetSafe(code, newPassword) {
  const auth = getFirebaseClientAuth();
  await confirmPasswordReset(auth, code, newPassword);
}

/**
 * Applies a Firebase email-verification action code (`oobCode`).
 * Validates the code before applying so expired/used links surface exact codes.
 * @param {string} code
 */
export async function applyEmailVerificationCodeSafe(code) {
  const auth = getFirebaseClientAuth();
  await checkActionCode(auth, code);
  await applyActionCode(auth, code);
  if (auth.currentUser) {
    await reload(auth.currentUser);
  }
}

/**
 * Reloads the current Firebase user and resends the verification email.
 * @returns {Promise<{ emailVerified: boolean }>}
 */
export async function resendVerificationEmail() {
  const auth = getFirebaseClientAuth();
  const user = await waitForAuthUser(auth);
  if (!user) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  await reload(user);
  if (!user.emailVerified) {
    await sendFirebaseEmailWithFallback(
      (settings) => sendEmailVerification(user, settings),
      buildActionCodeSettings("/verify-email")
    );
  }
  return { emailVerified: user.emailVerified === true };
}

/**
 * Signs the browser Firebase SDK out. Best-effort: server session cookies
 * are cleared separately by the logout API.
 */
export async function signOutFirebaseClient() {
  try {
    if (getApps().length > 0) {
      await signOut(getAuth(getApps()[0]));
    }
  } catch {
    // Cookie clearing on the server remains authoritative.
  }
}

/**
 * Returns a small summary of the currently signed-in Firebase user, or null.
 * @returns {Promise<{ email: string | null, emailVerified: boolean } | null>}
 */
export async function getCurrentFirebaseUserSummary() {
  const auth = getFirebaseClientAuth();
  const user = await waitForAuthUser(auth);
  if (!user) return null;
  return {
    email: user.email || null,
    emailVerified: user.emailVerified === true,
  };
}

/**
 * Reloads the current Firebase user and returns the verification status.
 * @returns {Promise<{ email: string | null, emailVerified: boolean }>}
 */
export async function refreshCurrentFirebaseUser() {
  const auth = getFirebaseClientAuth();
  const user = await waitForAuthUser(auth);
  if (!user) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  await reload(user);
  return {
    email: user.email || null,
    emailVerified: user.emailVerified === true,
  };
}

