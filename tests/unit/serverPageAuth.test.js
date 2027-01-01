import { describe, expect, it, vi } from "vitest";

const callOrder = [];

vi.mock("next/server", () => ({
  connection: vi.fn(async () => {
    callOrder.push("connection");
  }),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => {
    callOrder.push("cookies");
    return {
      get: (name) => (name === "eduspark_session" ? { value: "valid-cookie" } : undefined),
    };
  }),
}));

import { getServerPageAuth } from "@/server/auth/context";

describe("getServerPageAuth Next.js 16 dynamic boundary", () => {
  it("awaits connection() before cookies() and verifySessionCookie()", async () => {
    callOrder.length = 0;

    const fakeDeps = {
      auth: {
        verifySessionCookie: vi.fn(async () => {
          callOrder.push("verifySessionCookie");
          return { uid: "u-1", email: "student@example.com", email_verified: true };
        }),
      },
      repo: {
        findProfileByFirebaseUid: vi.fn(async () => ({
          id: "p-1",
          email: "student@example.com",
          email_verified: true,
          account_status: "active",
        })),
        findActiveRolesForProfile: vi.fn(async () => [{ code: "student" }]),
        findStudentProfile: vi.fn(async () => ({ id: "sp-1" })),
        findActiveEntitlement: vi.fn(async () => null),
      },
    };

    const result = await getServerPageAuth(fakeDeps);
    expect(result.status).toBe("authenticated");
    expect(callOrder).toEqual(["connection", "cookies", "verifySessionCookie"]);
  });
});
