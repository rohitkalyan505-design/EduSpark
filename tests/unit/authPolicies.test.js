import { describe, expect, it } from "vitest";
import {
  assertActiveProfile,
  assertAdmin,
  assertEmailVerified,
  assertFacultyApproved,
  assertFacultyDepartmentOfferingAccess,
  assertFacultyOfferingAccess,
  assertRole,
  canAccessOffering,
  getFacultyAccessState,
  getRedirectPathForContext,
  resolvePrimaryRole,
  sanitizeAuthContext,
} from "@/server/policies/authPolicies";

function makeContext(overrides = {}) {
  return {
    uid: "uid-1",
    email: "user@example.com",
    emailVerified: true,
    role: "student",
    profile: {
      id: "profile-1",
      email: "user@example.com",
      full_name: "Test User",
      account_status: "active",
      email_verified: true,
    },
    studentProfile: { id: "student-1" },
    facultyProfile: null,
    entitlement: null,
    tokenType: "session_cookie",
    ...overrides,
  };
}

function expectCode(fn, code, status) {
  try {
    fn();
    throw new Error("Expected guard to throw");
  } catch (error) {
    expect(error.code).toBe(code);
    if (status) expect(error.status).toBe(status);
  }
}

describe("RBAC auth policies", () => {
  it("selects the highest-priority active role", () => {
    expect(resolvePrimaryRole(["student", "faculty"])).toBe("faculty");
    expect(resolvePrimaryRole([{ code: "student" }, { code: "admin" }])).toBe("admin");
    expect(resolvePrimaryRole(["unknown"])).toBeNull();
    expect(resolvePrimaryRole([])).toBeNull();
  });

  it("blocks unauthenticated and unverified requests", () => {
    expectCode(() => assertEmailVerified(null), "UNAUTHENTICATED", 401);
    expectCode(
      () => assertEmailVerified(makeContext({ emailVerified: false })),
      "EMAIL_NOT_VERIFIED",
      403
    );
  });

  it("blocks missing profiles and suspended or disabled accounts", () => {
    expectCode(
      () => assertActiveProfile(makeContext({ profile: null })),
      "PROFILE_REQUIRED",
      404
    );
    expectCode(
      () =>
        assertActiveProfile(
          makeContext({ profile: { ...makeContext().profile, account_status: "suspended" } })
        ),
      "ACCOUNT_SUSPENDED",
      403
    );
    expectCode(
      () =>
        assertActiveProfile(
          makeContext({ profile: { ...makeContext().profile, account_status: "deleted" } })
        ),
      "ACCOUNT_DISABLED",
      403
    );
    expectCode(
      () =>
        assertActiveProfile(
          makeContext({ profile: { ...makeContext().profile, account_status: "pending" } })
        ),
      "ACCOUNT_INACTIVE",
      403
    );
  });

  it("enforces the role matrix", () => {
    const student = makeContext();
    const admin = makeContext({ role: "admin" });
    expect(() => assertAdmin(admin)).not.toThrow();
    expectCode(() => assertAdmin(student), "FORBIDDEN_ROLE", 403);
    expectCode(() => assertRole(student, ["faculty", "admin"]), "FORBIDDEN_ROLE", 403);
  });

  it("blocks unapproved faculty accounts from faculty features", () => {
    const pending = makeContext({
      role: "faculty",
      studentProfile: null,
      facultyProfile: { id: "fac-1", approval_status: "pending" },
    });
    const rejected = makeContext({
      role: "faculty",
      facultyProfile: { id: "fac-1", approval_status: "rejected" },
    });
    const approved = makeContext({
      role: "faculty",
      facultyProfile: { id: "fac-1", approval_status: "approved" },
    });
    expectCode(() => assertFacultyApproved(pending), "FACULTY_NOT_APPROVED", 403);
    expectCode(() => assertFacultyApproved(rejected), "FACULTY_NOT_APPROVED", 403);
    expect(() => assertFacultyApproved(approved)).not.toThrow();
  });

  it("distinguishes pending, approved, and rejected faculty states under department-based access", () => {
    expect(
      getFacultyAccessState(
        makeContext({
          role: null,
          profile: null,
          facultyProfile: null,
          facultyRequest: { request_status: "pending" },
        })
      )
    ).toBe("pending");
    expect(
      getFacultyAccessState(
        makeContext({
          role: "faculty",
          facultyProfile: { id: "fac-1", approval_status: "approved", primary_department_id: "dept-cse" },
          facultyAssignments: [],
        })
      )
    ).toBe("approved");
    expect(
      getRedirectPathForContext(
        makeContext({
          role: "faculty",
          facultyProfile: { id: "fac-1", approval_status: "approved", primary_department_id: "dept-cse" },
          facultyAssignments: [],
        })
      )
    ).toBe("/faculty/dashboard");
    expect(
      getFacultyAccessState(
        makeContext({
          role: null,
          profile: null,
          facultyProfile: null,
          facultyRequest: { request_status: "approved" },
        })
      )
    ).toBe("approved_unlinked");
    expect(
      getRedirectPathForContext(
        makeContext({
          role: null,
          profile: null,
          facultyProfile: null,
          facultyRequest: { request_status: "approved" },
        })
      )
    ).toBe("/faculty-status");
    expect(
      getFacultyAccessState(
        makeContext({
          role: null,
          profile: null,
          facultyProfile: null,
          facultyRequest: { request_status: "rejected" },
        })
      )
    ).toBe("rejected");
  });

  it("enforces department-based offering authorization without requiring subject assignments", () => {
    const cseFaculty = makeContext({
      role: "faculty",
      facultyProfile: { id: "fac-1", approval_status: "approved", primary_department_id: "dept-cse" },
      facultyAssignments: [],
    });
    expect(() =>
      assertFacultyDepartmentOfferingAccess(cseFaculty, {
        id: "off-cse",
        department_id: "dept-cse",
        is_active: true,
      })
    ).not.toThrow();
    expectCode(
      () =>
        assertFacultyDepartmentOfferingAccess(cseFaculty, {
          id: "off-ece",
          department_id: "dept-ece",
          is_active: true,
        }),
      "FORBIDDEN_DEPARTMENT",
      403
    );
  });

  it("restricts faculty access to active assigned subject offerings", () => {
    const context = makeContext({
      role: "faculty",
      facultyProfile: { id: "fac-1", approval_status: "approved" },
    });
    const assignments = [
      { faculty_profile_id: "fac-1", subject_offering_id: "off-1", is_active: true },
      { faculty_profile_id: "fac-1", subject_offering_id: "off-2", is_active: false },
    ];
    expect(() => assertFacultyOfferingAccess(context, "off-1", assignments)).not.toThrow();
    expect(canAccessOffering(context, "off-1", assignments)).toBe(true);
    expect(canAccessOffering(context, "off-2", assignments)).toBe(false);
    expect(canAccessOffering(context, "off-3", assignments)).toBe(false);
    expectCode(
      () => assertFacultyOfferingAccess(context, "off-2", assignments),
      "FORBIDDEN_SUBJECT",
      403
    );
  });

  it("maps redirect paths for every account state", () => {
    expect(getRedirectPathForContext(null)).toBe("/login");
    expect(getRedirectPathForContext(makeContext({ emailVerified: false }))).toBe("/verify-email");
    expect(getRedirectPathForContext(makeContext({ profile: null }))).toBe("/onboarding");
    expect(
      getRedirectPathForContext(
        makeContext({ profile: null, facultyRequest: { id: "req-1", request_status: "pending" } })
      )
    ).toBe("/faculty-status");
    expect(
      getRedirectPathForContext(
        makeContext({ profile: { ...makeContext().profile, account_status: "suspended" } })
      )
    ).toBe("/account-status");
    expect(getRedirectPathForContext(makeContext({ role: "student" }))).toBe("/student/dashboard");
    expect(getRedirectPathForContext(makeContext({ role: "admin" }))).toBe("/admin/dashboard");
    expect(
      getRedirectPathForContext(
        makeContext({
          role: "faculty",
          facultyProfile: { approval_status: "pending" },
        })
      )
    ).toBe("/faculty-status");
    expect(
      getRedirectPathForContext(
        makeContext({
          role: "faculty",
          facultyProfile: { approval_status: "approved" },
        })
      )
    ).toBe("/faculty/dashboard");
  });

  it("sanitizes context without leaking tokens or secrets", () => {
    const sanitized = sanitizeAuthContext({
      ...makeContext(),
      tokenType: "session_cookie",
      idToken: "secret-token",
      raw: { password: "hidden" },
    });
    expect(sanitized.uid).toBe("uid-1");
    expect(sanitized.role).toBe("student");
    expect(JSON.stringify(sanitized)).not.toContain("secret-token");
    expect(JSON.stringify(sanitized)).not.toContain("password");
    expect(sanitized).not.toHaveProperty("tokenType");
  });
});
