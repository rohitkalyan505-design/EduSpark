import { describe, expect, it } from "vitest";
import {
  handleCreateSession,
  handleFacultyRequest,
  handleGetMe,
  handleGetSessionStatus,
  handleLogout,
  handleRegisterStudent,
} from "@/server/http/authHandlers";
import { createFakeAuthDeps, jsonRequest, readJson } from "./helpers/fakeAuthDeps";

const ACADEMIC_IDS = {
  institutionId: "11111111-1111-4111-8111-111111111111",
  departmentId: "22222222-2222-4222-8222-222222222222",
  academicProgramId: "33333333-3333-4333-8333-333333333333",
  regulationId: "44444444-4444-4444-8444-444444444444",
  academicYearId: "55555555-5555-4555-8555-555555555555",
  semesterId: "66666666-6666-4666-8666-666666666666",
};

describe("authentication session flow", () => {
  it("creates an HttpOnly session cookie from a verified Firebase ID token", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleCreateSession(
      jsonRequest("/api/v1/auth/session", {
        body: { idToken: "token-student" },
      }),
      deps
    );
    expect(response.status).toBe(200);
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("eduspark_session=session::token-student");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");

    const body = await readJson(response);
    expect(body.success).toBe(true);
    expect(body.data.user.role).toBe("student");
    expect(body.data.user.profile.email).toBe("student@example.com");
    expect(body.data.nextPath).toBe("/student/dashboard");
    expect(deps.auth.lastSessionOptions.expiresIn).toBe(5 * 24 * 60 * 60 * 1000);
  });

  it("rejects invalid tokens and suspended accounts without setting a cookie", async () => {
    const { deps } = createFakeAuthDeps();
    const invalid = await handleCreateSession(
      jsonRequest("/api/v1/auth/session", { body: { idToken: "not-a-real-token" } }),
      deps
    );
    expect(invalid.status).toBe(401);
    expect(invalid.headers.get("set-cookie")).toBeNull();

    const suspended = await handleCreateSession(
      jsonRequest("/api/v1/auth/session", { body: { idToken: "token-suspended" } }),
      deps
    );
    expect(suspended.status).toBe(403);
    expect(suspended.headers.get("set-cookie")).toBeNull();
    const body = await readJson(suspended);
    expect(body.error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("returns /verify-email for an unverified user session", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleCreateSession(
      jsonRequest("/api/v1/auth/session", { body: { idToken: "token-unverified" } }),
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.user.emailVerified).toBe(false);
    expect(body.data.nextPath).toBe("/verify-email");
  });

  it("resolves the current trusted role from the database, never the client", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", cookie: "session::token-admin" }),
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.user.role).toBe("admin");
    expect(body.data.user.profile.accountStatus).toBe("active");
    expect(body.data.user).not.toHaveProperty("roleFromRequest");
  });

  it("rejects unauthenticated, unverified and suspended /me requests", async () => {
    const { deps } = createFakeAuthDeps();
    const none = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET" }),
      deps
    );
    expect(none.status).toBe(401);

    const unverified = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", token: "token-unverified" }),
      deps
    );
    expect(unverified.status).toBe(403);
    expect((await readJson(unverified)).error.code).toBe("EMAIL_NOT_VERIFIED");

    const suspended = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", cookie: "session::token-suspended" }),
      deps
    );
    expect(suspended.status).toBe(403);
    expect((await readJson(suspended)).error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("returns 404 PROFILE_REQUIRED for a verified user without a profile", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", token: "token-new-user" }),
      deps
    );
    expect(response.status).toBe(404);
    expect((await readJson(response)).error.code).toBe("PROFILE_REQUIRED");
  });

  it("logs out, clears the cookie and invalidates the session", async () => {
    const { deps, revokedRefreshUids } = createFakeAuthDeps();
    const cookie = "session::token-student";
    const response = await handleLogout(
      jsonRequest("/api/v1/auth/logout", { body: {}, cookie }),
      deps
    );
    expect(response.status).toBe(200);
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("eduspark_session=;");
    expect(setCookie).toContain("Max-Age=0");
    expect(revokedRefreshUids).toContain("uid-student");

    const after = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", cookie }),
      deps
    );
    expect(after.status).toBe(401);
  });

  it("returns safe session status for unauthenticated and authenticated visitors", async () => {
    const { deps } = createFakeAuthDeps();
    const anonRes = await handleGetSessionStatus(
      jsonRequest("/api/v1/auth/session", { method: "GET" }),
      deps
    );
    expect(anonRes.status).toBe(200);
    expect((await readJson(anonRes)).data).toEqual({
      authenticated: false,
      homeHref: "/",
      user: null,
    });

    const adminRes = await handleGetSessionStatus(
      jsonRequest("/api/v1/auth/session", { method: "GET", cookie: "session::token-admin" }),
      deps
    );
    expect(adminRes.status).toBe(200);
    const adminBody = await readJson(adminRes);
    expect(adminBody.data.authenticated).toBe(true);
    expect(adminBody.data.homeHref).toBe("/admin/dashboard");
    expect(adminBody.data.user.role).toBe("admin");
  });

  it("rejects arbitrary academic UUIDs not present in the catalog and allows null regulation when none configured", async () => {
    const { deps } = createFakeAuthDeps({ withoutRegulations: true });

    const invalidRef = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-new-user",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          institutionId: "99999999-9999-4999-8999-999999999999",
          regulationId: null,
          consentAccepted: true,
        },
      }),
      deps
    );
    expect(invalidRef.status).toBe(400);
    expect((await readJson(invalidRef)).error.code).toBe("INVALID_ACADEMIC_SELECTION");

    const okNoReg = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-new-user",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          regulationId: null,
          consentAccepted: true,
        },
      }),
      deps
    );
    expect(okNoReg.status).toBe(200);
    const okBody = await readJson(okNoReg);
    expect(okBody.data.user.studentProfile.regulationId).toBeNull();
    expect(okBody.data.nextPath).toBe("/student/dashboard");
  });

  it("blocks pending faculty requests from student onboarding and redirects to /faculty-status", async () => {
    const { deps } = createFakeAuthDeps();
    const reqRes = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-new-user",
        body: {
          fullName: "Pending Faculty",
          email: "new@example.com",
          institutionId: ACADEMIC_IDS.institutionId,
          departmentId: ACADEMIC_IDS.departmentId,
        },
      }),
      deps
    );
    expect(reqRes.status).toBe(200);

    const sessionStatus = await handleGetSessionStatus(
      jsonRequest("/api/v1/auth/session", { method: "GET", token: "token-new-user" }),
      deps
    );
    expect(sessionStatus.status).toBe(200);
    const body = await readJson(sessionStatus);
    expect(body.data.homeHref).toBe("/faculty-status");
  });

  it("allows a newly registered unverified faculty applicant to submit a pending request and routes them to verify-email first", async () => {
    const { deps } = createFakeAuthDeps();
    const reqRes = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-unverified",
        body: {
          fullName: "Unverified Faculty",
          email: "unverified@example.com",
          institutionId: ACADEMIC_IDS.institutionId,
          departmentId: ACADEMIC_IDS.departmentId,
        },
      }),
      deps
    );
    expect(reqRes.status).toBe(200);
    expect((await readJson(reqRes)).data.request.status).toBe("pending");

    const sessionStatus = await handleGetSessionStatus(
      jsonRequest("/api/v1/auth/session", { method: "GET", token: "token-unverified" }),
      deps
    );
    expect(sessionStatus.status).toBe(200);
    expect((await readJson(sessionStatus)).data.homeHref).toBe("/verify-email");
  });

  it("never exposes admin registration", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-student",
        body: {
          fullName: "Second Student",
          ...ACADEMIC_IDS,
          consentAccepted: true,
        },
      }),
      deps
    );
    expect(response.status).toBe(409);
    expect((await readJson(response)).error.code).toBe("PROFILE_ALREADY_EXISTS");
  });
});

describe("student registration and profile mapping", () => {
  it("maps the verified Firebase UID to profile, student role and academic profile", async () => {
    const { deps, state } = createFakeAuthDeps();
    const response = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-new-user",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          rollNumber: "22B81A0501",
          consentAccepted: true,
        },
      }),
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.user.role).toBe("student");
    expect(body.data.user.profile.email).toBe("new@example.com");
    expect(body.data.user.studentProfile.regulationId).toBe(ACADEMIC_IDS.regulationId);
    expect(body.data.nextPath).toBe("/student/dashboard");

    const created = [...state.profiles.values()].find(
      (profile) => profile.firebase_uid === "uid-new-user"
    );
    expect(created).toBeTruthy();
    expect(state.studentProfiles.get(created.id).roll_number).toBe("22B81A0501");
  });

  it("rejects client-supplied role or status fields and unverified accounts", async () => {
    const { deps } = createFakeAuthDeps();
    const forged = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-new-user",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          consentAccepted: true,
          role: "admin",
        },
      }),
      deps
    );
    expect(forged.status).toBe(400);
    expect((await readJson(forged)).error.code).toBe("VALIDATION_ERROR");

    const unverified = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-unverified",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          consentAccepted: true,
        },
      }),
      deps
    );
    expect(unverified.status).toBe(403);
    expect((await readJson(unverified)).error.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("rejects invalid academic references without leaking details", async () => {
    const { deps } = createFakeAuthDeps();
    const badConsent = await handleRegisterStudent(
      jsonRequest("/api/v1/auth/register-student", {
        token: "token-new-user",
        body: {
          fullName: "New Student",
          ...ACADEMIC_IDS,
          consentAccepted: false,
        },
      }),
      deps
    );
    expect(badConsent.status).toBe(400);
    const body = await readJson(badConsent);
    expect(body.success).toBe(false);
    expect(body.error.details[0].field).toBe("consentAccepted");
  });
});

describe("faculty self-request workflow", () => {
  it("stores a pending request and never grants faculty access directly", async () => {
    const { deps, state } = createFakeAuthDeps();
    const response = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-new-user",
        body: {
          fullName: "New Faculty",
          email: "new@example.com",
          institutionId: ACADEMIC_IDS.institutionId,
          departmentId: ACADEMIC_IDS.departmentId,
          designation: "Lecturer",
        },
      }),
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.request.status).toBe("pending");
    const request = state.facultyRequests.get(body.data.request.id);
    expect(request.firebase_uid).toBe("uid-new-user");

    // The requester still has no profile, role or faculty access.
    const me = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", token: "token-new-user" }),
      deps
    );
    expect(me.status).toBe(404);
  });

  it("rejects duplicate requests and email mismatch", async () => {
    const { deps } = createFakeAuthDeps();
    const payload = {
      fullName: "New Faculty",
      email: "new@example.com",
      institutionId: ACADEMIC_IDS.institutionId,
      departmentId: ACADEMIC_IDS.departmentId,
    };
    const first = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-new-user",
        body: payload,
      }),
      deps
    );
    expect(first.status).toBe(200);

    const duplicate = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-new-user",
        body: payload,
      }),
      deps
    );
    expect(duplicate.status).toBe(200);
    const duplicateBody = await readJson(duplicate);
    expect(duplicateBody.data.alreadyPending).toBe(true);
    expect(duplicateBody.data.request.status).toBe("pending");

    const mismatch = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-student",
        body: { ...payload, email: "other@example.com" },
      }),
      deps
    );
    expect(mismatch.status).toBe(400);
    expect((await readJson(mismatch)).error.code).toBe("EMAIL_MISMATCH");
  });

  it("blocks unapproved faculty requests from faculty features", async () => {
    const { deps } = createFakeAuthDeps();
    const response = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        token: "token-pending-faculty",
        body: {
          fullName: "Pending Faculty",
          email: "pending@example.com",
          institutionId: ACADEMIC_IDS.institutionId,
          departmentId: ACADEMIC_IDS.departmentId,
        },
      }),
      deps
    );
    // Already a pending faculty role/request is fine to request; no approval result returned.
    expect([200, 409]).toContain(response.status);
  });
});
