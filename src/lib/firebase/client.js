import { getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  assertFirebasePublicConfig,
  getFirebasePublicConfig,
} from "@/lib/firebase/config";
import { ensureFirebaseAuth } from "@/lib/firebase/ensureApp";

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
 * Creates a Firebase account and sends the verification email.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ idToken: string, emailVerified: boolean }>}
 */
export async function registerFirebaseAccount(email, password) {
  const auth = getFirebaseClientAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Account creation succeeded; verification email can be resent later.
  }
  const idToken = await credential.user.getIdToken();
  return { idToken, emailVerified: credential.user.emailVerified };
}

/**
 * Returns a fresh ID token for the currently signed-in Firebase user.
 * @param {boolean} [forceRefresh]
 * @returns {Promise<string>}
 */
export async function getFreshIdToken(forceRefresh = false) {
  const auth = getFirebaseClientAuth();
  if (!auth.currentUser) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  return auth.currentUser.getIdToken(forceRefresh);
}

/**
 * Sends a Firebase password reset email.
 * @param {string} email
 */
export async function sendPasswordResetEmailSafe(email) {
  const auth = getFirebaseClientAuth();
  await sendPasswordResetEmail(auth, email);
}

/**
 * Reloads the current Firebase user and resends the verification email.
 * @returns {Promise<{ emailVerified: boolean }>}
 */
export async function resendVerificationEmail() {
  const auth = getFirebaseClientAuth();
  if (!auth.currentUser) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  await reload(auth.currentUser);
  if (!auth.currentUser.emailVerified) {
    await sendEmailVerification(auth.currentUser);
  }
  return { emailVerified: auth.currentUser.emailVerified };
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
  if (!auth.currentUser) return null;
  return {
    email: auth.currentUser.email || null,
    emailVerified: auth.currentUser.emailVerified === true,
  };
}

/**
 * Reloads the current Firebase user and returns the verification status.
 * @returns {Promise<{ email: string | null, emailVerified: boolean }>}
 */
export async function refreshCurrentFirebaseUser() {
  const auth = getFirebaseClientAuth();
  if (!auth.currentUser) {
    throw Object.assign(new Error("Not signed in"), { code: "auth/no-current-user" });
  }
  await reload(auth.currentUser);
  return {
    email: auth.currentUser.email || null,
    emailVerified: auth.currentUser.emailVerified === true,
  };
}
