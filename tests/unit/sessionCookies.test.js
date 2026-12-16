import { describe, expect, it } from "vitest";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  getBearerTokenFromRequest,
  getSessionCookieFromRequest,
  getSessionCookieOptions,
  parseCookieHeader,
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from "@/server/auth/cookies";

describe("session cookie helpers", () => {
  it("uses HttpOnly, SameSite=Lax and Secure in production", () => {
    const prod = getSessionCookieOptions({ isProduction: true });
    expect(prod.httpOnly).toBe(true);
    expect(prod.sameSite).toBe("lax");
    expect(prod.secure).toBe(true);
    expect(prod.path).toBe("/");
    expect(prod.maxAge).toBe(SESSION_MAX_AGE_SECONDS);

    const dev = getSessionCookieOptions({ isProduction: false });
    expect(dev.httpOnly).toBe(true);
    expect(dev.secure).toBe(false);
  });

  it("serializes and clears the session cookie safely", () => {
    const header = serializeSessionCookie("abc123", { isProduction: true });
    expect(header).toContain(`${SESSION_COOKIE_NAME}=abc123`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Secure");
    expect(header).toContain("Path=/");
    expect(header).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);

    const cleared = serializeClearedSessionCookie({ isProduction: true });
    expect(cleared).toContain(`${SESSION_COOKIE_NAME}=;`);
    expect(cleared).toContain("Max-Age=0");
    expect(cleared).toContain("HttpOnly");
    expect(cleared).toContain("Secure");
  });

  it("parses cookies and request credentials", () => {
    const parsed = parseCookieHeader(
      `theme=light; ${SESSION_COOKIE_NAME}=session-value; encoded=a%20b`
    );
    expect(parsed.theme).toBe("light");
    expect(parsed[SESSION_COOKIE_NAME]).toBe("session-value");
    expect(parsed.encoded).toBe("a b");

    const request = new Request("http://localhost/api/v1/auth/me", {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=session-value`,
        authorization: "Bearer id-token-value",
      },
    });
    expect(getSessionCookieFromRequest(request)).toBe("session-value");
    expect(getBearerTokenFromRequest(request)).toBe("id-token-value");
  });

  it("ignores malformed authorization headers", () => {
    const request = new Request("http://localhost/api/v1/auth/me", {
      headers: { authorization: "Basic abc" },
    });
    expect(getBearerTokenFromRequest(request)).toBeNull();
  });
});
