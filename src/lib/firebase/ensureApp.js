/**
 * Pure Firebase app initialization helper (testable without network).
 * Reuses an existing Firebase app instance instead of creating duplicates.
 * @param {{
 *   getApps: () => Array<unknown>,
 *   initializeApp: (config: Record<string, string>) => unknown,
 *   getAuth: (app: unknown) => unknown,
 *   config: Record<string, string>,
 * }} deps
 * @returns {unknown} Firebase Auth instance
 */
export function ensureFirebaseAuth({ getApps, initializeApp, getAuth, config }) {
  const existingApps = getApps();
  const app =
    existingApps && existingApps.length > 0
      ? existingApps[0]
      : initializeApp(config);
  return getAuth(app);
}

