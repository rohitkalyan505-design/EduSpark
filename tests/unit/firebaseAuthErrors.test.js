import { describe, expect, it } from "vitest";
import {
  buildVerificationNextPath,
  getAuthErrorMessage,
} from "@/lib/firebase/errorMessages";

describe("Firebase auth error messages and verification redirect helpers", () => {
  it("maps email verification and rate-limit error codes safely", () => {
    expect(getAuthErrorMessage({ code: "auth/too-many-requests" })).toMatch(/Wait a few minutes/i);
    expect(getAuthErrorMessage({ code: "auth/quota-exceeded" })).toMatch(/quota/i);
    expect(getAuthErrorMessage({ code: "auth/unauthorized-continue-uri" })).toMatch(/allowlisted/i);
    expect(getAuthErrorMessage({ code: "auth/user-token-expired" })).toMatch(/expired/i);
    expect(getAuthErrorMessage({ code: "auth/no-current-user" })).toMatch(/Sign in/i);
  });

  it("builds honest /verify-email redirect paths based on send outcome", () => {
    expect(
      buildVerificationNextPath("/verify-email", {
        verificationEmailRequested: true,
        verificationErrorCode: null,
      })
    ).toBe("/verify-email?emailStatus=sent");

    expect(
      buildVerificationNextPath("/verify-email", {
        verificationEmailRequested: false,
        verificationErrorCode: "auth/too-many-requests",
      })
    ).toBe("/verify-email?emailStatus=failed&code=auth%2Ftoo-many-requests");

    expect(
      buildVerificationNextPath("/onboarding", {
        verificationEmailRequested: true,
      })
    ).toBe("/onboarding");
  });
});
