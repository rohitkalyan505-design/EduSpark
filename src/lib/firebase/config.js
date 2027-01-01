/**
 * Public Firebase Web SDK configuration helpers.
 * Only NEXT_PUBLIC_* variables are read here; these values are safe for the
 * browser. Server-only credentials live in src/server/firebase.
 */

export const FIREBASE_PUBLIC_ENV_KEYS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
];

/**
 * Reads the public Firebase configuration from explicit environment
 * references so Next.js can inline each value for the browser bundle.
 * @returns {{ apiKey: string, authDomain: string, projectId: string, storageBucket: string, messagingSenderId: string, appId: string }}
 */
export function getFirebasePublicConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  };
}

const REQUIRED_PUBLIC_FIELDS = [
  "apiKey",
  "authDomain",
  "projectId",
  "appId",
];

/**
 * Returns true when every required public Firebase field is present and is
 * not a placeholder copied from .env.example.
 * @param {Record<string, string>} config
 * @returns {boolean}
 */
export function isFirebasePublicConfigComplete(config) {
  return REQUIRED_PUBLIC_FIELDS.every((key) => {
    const value = config?.[key];
    if (typeof value !== "string" || value.trim().length === 0) return false;
    if (value.startsWith("your_") || value.includes("your_project_id")) {
      return false;
    }
    return true;
  });
}

/**
 * Throws a safe configuration error when Firebase public config is missing.
 * @param {Record<string, string>} config
 */
export function assertFirebasePublicConfig(config) {
  if (!isFirebasePublicConfigComplete(config)) {
    const error = new Error(
      "Firebase client configuration is missing. Set the NEXT_PUBLIC_FIREBASE_* variables in .env.local."
    );
    error.code = "auth/config-missing";
    throw error;
  }
}

