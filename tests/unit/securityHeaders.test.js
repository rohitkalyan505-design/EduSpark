import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";

describe("next.config.mjs baseline security headers", () => {
  it("defines required baseline HTTP security headers across all routes", async () => {
    expect(typeof nextConfig.headers).toBe("function");

    const headerRules = await nextConfig.headers();
    expect(headerRules.length).toBeGreaterThan(0);
    expect(headerRules[0].source).toBe("/(.*)");

    const headerMap = Object.fromEntries(
      headerRules[0].headers.map((entry) => [entry.key, entry.value])
    );

    expect(headerMap["X-Content-Type-Options"]).toBe("nosniff");
    expect(headerMap["Referrer-Policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(headerMap["X-Frame-Options"]).toBe("DENY");
    expect(headerMap["Permissions-Policy"]).toContain("camera=()");
    expect(headerMap["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(headerMap["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'"
    );
  });
});
