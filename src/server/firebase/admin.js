import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { ConfigurationError } from "@/server/errors";

const ADMIN_APP_NAME = "eduspark-admin";

/**
 * Reads server-only Firebase Admin configuration from environment variables.
 * Values are never logged and never returned to clients.
 * @returns {{ projectId: string, clientEmail: string, privateKey: string }}
 */
export function getFirebaseAdminConfig() {
  return {
    projectId: (process.env.FIREBASE_PROJECT_ID || "").trim(),
    clientEmail: (process.env.FIREBASE_CLIENT_EMAIL || "").trim(),
    privateKey: process.env.FIREBASE_PRIVATE_KEY || "",
  };
}

/**
 * Converts escaped newlines in a PEM private key to real newlines.
 * @param {string} privateKey
 * @returns {string}
 */
export function normalizePrivateKey(privateKey) {
  if (typeof privateKey !== "string") return "";
  let value = privateKey.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return value.replace(/\\n/g, "\n");
}

/**
 * Returns true when every required Firebase Admin field is set and is not a
 * placeholder copied from .env.example.
 * @param {{ projectId?: string, clientEmail?: string, privateKey?: string }} config
 * @returns {boolean}
 */
export function isFirebaseAdminConfigured(config) {
  if (!config) return false;
  const { projectId, clientEmail, privateKey } = config;
  if (!projectId || !clientEmail || !privateKey) return false;
  if (projectId.startsWith("your_") || projectId.includes("your_project_id")) {
    return false;
  }
  if (clientEmail.includes("your_project_id") || clientEmail.startsWith("your_")) {
    return false;
  }
  const normalizedKey = normalizePrivateKey(privateKey);
  if (normalizedKey.includes("REPLACE_WITH_PRIVATE_KEY") || normalizedKey.includes("your_private_key")) {
    return false;
  }
  return normalizedKey.includes("BEGIN PRIVATE KEY") && normalizedKey.includes("END PRIVATE KEY");
}

/**
 * Returns the Firebase Admin Auth instance, creating the Admin app lazily.
 * Throws ConfigurationError with a safe message when config is missing.
 * @returns {import("firebase-admin/auth").Auth}
 */
export function getFirebaseAdminAuth() {
  const config = getFirebaseAdminConfig();
  if (!isFirebaseAdminConfigured(config)) {
    throw new ConfigurationError(
      "Firebase Admin credentials are not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY on the server."
    );
  }

  const existingApp = getApps().find((app) => app.name === ADMIN_APP_NAME);
  const app =
    existingApp ||
    initializeApp(
      {
        credential: cert({
          projectId: config.projectId,
          clientEmail: config.clientEmail,
          privateKey: normalizePrivateKey(config.privateKey),
        }),
        projectId: config.projectId,
      },
      ADMIN_APP_NAME
    );

  return getAuth(app);
}

/**
 * Verifies a Firebase ID token with revocation checks enabled.
 * @param {string} idToken
 * @param {import("firebase-admin/auth").Auth} [authInstance]
 * @returns {Promise<import("firebase-admin/auth").DecodedIdToken>}
 */
export async function verifyFirebaseIdToken(idToken, authInstance) {
  const auth = authInstance || getFirebaseAdminAuth();
  return auth.verifyIdToken(idToken, true);
}

/**
 * Verifies a Firebase session cookie with revocation checks enabled.
 * @param {string} sessionCookie
 * @param {import("firebase-admin/auth").Auth} [authInstance]
 * @returns {Promise<import("firebase-admin/auth").DecodedIdToken>}
 */
export async function verifyFirebaseSessionCookie(sessionCookie, authInstance) {
  const auth = authInstance || getFirebaseAdminAuth();
  return auth.verifySessionCookie(sessionCookie, true);
}
