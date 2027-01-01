import { createPrivateKey } from "node:crypto";
import { ConfigurationError } from "@/server/errors";

const ADMIN_APP_NAME = "eduspark-admin";
const SAFE_ERROR_CODE_RE = /^[A-Za-z0-9_/:.-]{1,80}$/;
const SERVICE_ACCOUNT_EMAIL_RE = /^[^@\s]+@[^@\s]+\.iam\.gserviceaccount\.com$/i;
const PEM_HEADER = ["-----", "BEGIN PRIVATE KEY", "-----"].join("");
const PEM_FOOTER = ["-----", "END PRIVATE KEY", "-----"].join("");

/**
 * Strips matching outer single or double quotes from an env value without
 * altering interior content.
 * @param {string} value
 * @returns {string}
 */
function stripOptionalQuotes(value) {
  if (typeof value !== "string") return "";
  let out = value.trim();
  while (
    out.length >= 2 &&
    ((out.startsWith('"') && out.endsWith('"')) ||
      (out.startsWith("'") && out.endsWith("'")))
  ) {
    out = out.slice(1, -1).trim();
  }
  return out;
}

/**
 * Reads server-only Firebase Admin configuration from environment variables.
 * @returns {{ projectId: string, clientEmail: string, privateKey: string }}
 */
export function getFirebaseAdminConfig() {
  return {
    projectId: stripOptionalQuotes(process.env.FIREBASE_PROJECT_ID || ""),
    clientEmail: stripOptionalQuotes(process.env.FIREBASE_CLIENT_EMAIL || ""),
    privateKey: process.env.FIREBASE_PRIVATE_KEY || "",
  };
}

/**
 * Converts escaped newlines (including double-escaped \\n and CRLF variants)
 * in a PEM private key to real LF newlines.
 * @param {string} privateKey
 * @returns {string}
 */
export function normalizePrivateKey(privateKey) {
  if (typeof privateKey !== "string") return "";
  let value = stripOptionalQuotes(privateKey);
  return value
    .replace(/\\\\r\\\\n/g, "\n")
    .replace(/\\\\n/g, "\n")
    .replace(/\\\\r/g, "\n")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
}

/**
 * Validates that a normalized PEM string can be parsed as a private key
 * without ever exposing its contents.
 * @param {string} normalizedKey
 * @returns {boolean}
 */
export function isValidPemPrivateKey(normalizedKey) {
  if (typeof normalizedKey !== "string" || !normalizedKey) return false;
  if (!normalizedKey.includes(PEM_HEADER) || !normalizedKey.includes(PEM_FOOTER)) {
    return false;
  }
  try {
    createPrivateKey({ key: normalizedKey, format: "pem" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns true when every required Firebase Admin field is set and not a placeholder.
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
  if (
    normalizedKey.includes("REPLACE_WITH_PRIVATE_KEY") ||
    normalizedKey.includes("your_private_key")
  ) {
    return false;
  }
  return (
    normalizedKey.includes("BEGIN PRIVATE KEY") &&
    normalizedKey.includes("END PRIVATE KEY")
  );
}

/**
 * Builds non-sensitive structural diagnostics for Firebase Admin config.
 * Never includes private keys, tokens, cookies, or client email values.
 * @param {{ projectId?: string, clientEmail?: string, privateKey?: string }} [config]
 */
export function getFirebaseAdminDiagnostics(config = getFirebaseAdminConfig()) {
  const projectId = config?.projectId || "";
  const clientEmail = config?.clientEmail || "";
  const rawPrivateKey = config?.privateKey || "";
  const normalizedKey = normalizePrivateKey(rawPrivateKey);
  const hasBegin = normalizedKey.includes(PEM_HEADER);
  const hasEnd = normalizedKey.includes(PEM_FOOTER);

  return {
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown",
    projectId: projectId || null,
    hasProjectId: Boolean(projectId),
    hasClientEmail: Boolean(clientEmail),
    hasPrivateKey: Boolean(rawPrivateKey),
    clientEmailFormatValid: SERVICE_ACCOUNT_EMAIL_RE.test(clientEmail),
    pemStructureValid: hasBegin && hasEnd && isValidPemPrivateKey(normalizedKey),
  };
}

/**
 * Emits a strictly non-sensitive structured server log for Firebase auth failures.
 * @param {string} operation
 * @param {any} error
 */
export function logFirebaseAuthFailure(operation, error) {
  const rawCode = typeof error?.code === "string" ? error.code : "";
  const errorCode = SAFE_ERROR_CODE_RE.test(rawCode) ? rawCode : null;
  const rawName = typeof error?.name === "string" ? error.name : "Error";
  const errorName = SAFE_ERROR_CODE_RE.test(rawName) ? rawName : "Error";

  console.error("EduSpark Firebase auth failure", {
    operation,
    errorCode,
    errorName,
    ...getFirebaseAdminDiagnostics(),
  });
}

/**
 * Lazily loads firebase-admin modules at runtime to avoid bundler external-ESM issues.
 * @returns {{ cert: Function, getApp: Function, getApps: Function, initializeApp: Function, getAuth: Function }}
 */
function loadFirebaseAdmin() {
  // Use runtime require so the ESM-only transitive deps (jose) load via Node's
  // native require(esm) support instead of the bundler's external-import shim.
  const appMod = require("firebase-admin/app");
  const authMod = require("firebase-admin/auth");
  return {
    cert: appMod.cert,
    getApp: appMod.getApp,
    getApps: appMod.getApps,
    initializeApp: appMod.initializeApp,
    getAuth: authMod.getAuth,
  };
}

/**
 * @returns {any}
 */
export function getFirebaseAdminAuth() {
  const config = getFirebaseAdminConfig();
  if (!isFirebaseAdminConfigured(config)) {
    throw new ConfigurationError(
      "Firebase Admin credentials are not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY on the server."
    );
  }

  const normalizedKey = normalizePrivateKey(config.privateKey);
  if (!isValidPemPrivateKey(normalizedKey)) {
    logFirebaseAuthFailure(
      "initialize",
      Object.assign(new Error("Invalid PEM format"), {
        name: "InvalidPemError",
        code: "app/invalid-pem-format",
      })
    );
    throw new ConfigurationError(
      "Firebase Admin private key configuration is invalid on the server."
    );
  }

  try {
    const { cert, getApps, initializeApp, getAuth } = loadFirebaseAdmin();
    const existingApp = getApps().find((app) => app.name === ADMIN_APP_NAME);
    const app =
      existingApp ||
      initializeApp(
        {
          credential: cert({
            projectId: config.projectId,
            clientEmail: config.clientEmail,
            privateKey: normalizedKey,
          }),
          projectId: config.projectId,
        },
        ADMIN_APP_NAME
      );

    return getAuth(app);
  } catch (error) {
    logFirebaseAuthFailure("initialize", error);
    throw new ConfigurationError(
      "Firebase Admin SDK failed to initialize on the server."
    );
  }
}

export async function verifyFirebaseIdToken(idToken, authInstance) {
  const auth = authInstance || getFirebaseAdminAuth();
  return auth.verifyIdToken(idToken, true);
}

export async function verifyFirebaseSessionCookie(sessionCookie, authInstance) {
  const auth = authInstance || getFirebaseAdminAuth();
  return auth.verifySessionCookie(sessionCookie, true);
}
