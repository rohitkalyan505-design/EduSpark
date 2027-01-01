/**
 * Session cookie helpers shared by route handlers and server pages.
 * The cookie stores a Firebase session cookie value issued by firebase-admin.
 * It is never readable from browser JavaScript.
 */

export const SESSION_COOKIE_NAME = "eduspark_session";

/** Session lifetime: 5 days. Firebase allows up to 14 days. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;

/**
 * Returns the secure cookie options for the session cookie.
 * `Secure` is enabled in production; local HTTP development keeps it off so
 * the cookie works on http://localhost.
 * @param {{ isProduction?: boolean }} [options]
 * @returns {{ httpOnly: true, secure: boolean, sameSite: "lax", path: string, maxAge: number }}
 */
export function getSessionCookieOptions(options = {}) {
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

/**
 * Serializes a Set-Cookie header value for the session cookie.
 * @param {string} value
 * @param {{ isProduction?: boolean }} [options]
 * @returns {string}
 */
export function serializeSessionCookie(value, options = {}) {
  const opts = getSessionCookieOptions(options);
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    `Path=${opts.path}`,
    `Max-Age=${opts.maxAge}`,
    `HttpOnly`,
    `SameSite=Lax`,
  ];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

/**
 * Serializes a Set-Cookie header value that clears the session cookie.
 * @param {{ isProduction?: boolean }} [options]
 * @returns {string}
 */
export function serializeClearedSessionCookie(options = {}) {
  const opts = getSessionCookieOptions(options);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    `Path=${opts.path}`,
    "Max-Age=0",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

/**
 * Parses a Cookie request header into a simple key/value map.
 * @param {string | null | undefined} header
 * @returns {Record<string, string>}
 */
export function parseCookieHeader(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    if (!name) continue;
    let value = part.slice(separator + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      // Keep the raw value if it is not valid URI encoding.
    }
    cookies[name] = value;
  }
  return cookies;
}

/**
 * Reads the session cookie value from a Web Request.
 * @param {Request} request
 * @returns {string | null}
 */
export function getSessionCookieFromRequest(request) {
  const cookies = parseCookieHeader(request?.headers?.get?.("cookie"));
  return cookies[SESSION_COOKIE_NAME] || null;
}

/**
 * Extracts a Bearer token from the Authorization header.
 * @param {Request} request
 * @returns {string | null}
 */
export function getBearerTokenFromRequest(request) {
  const header = request?.headers?.get?.("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

