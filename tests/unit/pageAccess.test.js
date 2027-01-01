import { describe, expect, it } from "vitest";
import { evaluatePageUserAccess } from "@/server/auth/pageAccess";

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
    ...overrides,
  };
}

const approvedFaculty = () =>
  makeContext({
    role: "faculty",
    studentProfile: null,
    facultyProfile: { id: "fac-1", approval_status: "approved" },
  });

describe("Phase 6 page access evaluator", () => {
  it("redirects unauthenticated, unverified, missing-profile and inactive accounts", () => {
    expect(evaluatePageUserAccess(null)).toEqual({ status: "redirect", to: "/login" });
    expect(
      evaluatePageUserAccess(makeContext({ emailVerified: false }))
    ).toEqual({ status: "redirect", to: "/verify-email" });
    expect(evaluatePageUserAccess(makeContext({ profile: null }))).toEqual({
      status: "redirect",
      to: "/onboarding",
    });
    expect(
      evaluatePageUserAccess(
        makeContext({ profile: null, facultyRequest: { id: "req-1", request_status: "pending" } })
      )
    ).toEqual({
      status: "redirect",
      to: "/faculty-status",
    });
    expect(
      evaluatePageUserAccess(
        makeContext({ profile: null, facultyRequest: { id: "req-1", request_status: "pending" } }),
        { allowPendingFaculty: true }
      ).status
    ).toBe("ok");
    expect(
      evaluatePageUserAccess(
        makeContext({
          profile: { ...makeContext().profile, account_status: "suspended" },
        })
      )
    ).toEqual({ status: "redirect", to: "/account-status" });
    expect(
      evaluatePageUserAccess(
        makeContext({
          profile: { ...makeContext().profile, account_status: "deleted_requested" },
        })
      )
    ).toEqual({ status: "redirect", to: "/account-status" });
  });

  it("allows active students on student-only pages and blocks other roles", () => {
    expect(
      evaluatePageUserAccess(makeContext(), { allowedRoles: ["student"] }).status
    ).toBe("ok");
    expect(
      evaluatePageUserAccess(approvedFaculty(), { allowedRoles: ["student"] })
    ).toEqual({ status: "redirect", to: "/faculty/dashboard" });
    expect(
      evaluatePageUserAccess(makeContext({ role: "admin" }), {
        allowedRoles: ["student"],
      })
    ).toEqual({ status: "redirect", to: "/admin/dashboard" });
  });

  it("allows approved, active faculty on faculty pages without requiring individual assignments", () => {
    expect(
      evaluatePageUserAccess(approvedFaculty(), { allowedRoles: ["faculty"] }).status
    ).toBe("ok");

    const approvedNoAssignments = makeContext({
      role: "faculty",
      studentProfile: null,
      facultyProfile: { id: "fac-1", approval_status: "approved", primary_department_id: "dept-cse" },
      facultyAssignments: [],
    });
    expect(
      evaluatePageUserAccess(approvedNoAssignments, { allowedRoles: ["faculty"] }).status
    ).toBe("ok");

    const pending = makeContext({
      role: "faculty",
      studentProfile: null,
      facultyProfile: { id: "fac-1", approval_status: "pending" },
    });
    expect(evaluatePageUserAccess(pending, { allowedRoles: ["faculty"] })).toEqual({
      status: "redirect",
      to: "/faculty-status",
    });

    const rejected = makeContext({
      role: "faculty",
      studentProfile: null,
      facultyProfile: { id: "fac-1", approval_status: "rejected" },
    });
    expect(evaluatePageUserAccess(rejected, { allowedRoles: ["faculty"] })).toEqual({
      status: "redirect",
      to: "/faculty-status",
    });

    const student = makeContext();
    expect(
      evaluatePageUserAccess(student, { allowedRoles: ["faculty"] })
    ).toEqual({ status: "redirect", to: "/student/dashboard" });
  });

  it("allows only active administrators on admin pages", () => {
    const admin = makeContext({ role: "admin" });
    expect(
      evaluatePageUserAccess(admin, { allowedRoles: ["admin"] }).status
    ).toBe("ok");
    expect(
      evaluatePageUserAccess(makeContext(), { allowedRoles: ["admin"] })
    ).toEqual({ status: "redirect", to: "/student/dashboard" });
    expect(
      evaluatePageUserAccess(approvedFaculty(), { allowedRoles: ["admin"] })
    ).toEqual({ status: "redirect", to: "/faculty/dashboard" });
    expect(
      evaluatePageUserAccess(approvedFaculty(), { allowedRoles: ["faculty", "admin"] }).status
    ).toBe("ok");
  });

  it("signals unapproved faculty trying to access admin pages with faculty status redirect", () => {
    const pending = makeContext({
      role: "faculty",
      studentProfile: null,
      facultyProfile: { id: "fac-1", approval_status: "pending" },
    });
    expect(evaluatePageUserAccess(pending, { allowedRoles: ["admin"] })).toEqual({
      status: "redirect",
      to: "/faculty-status",
    });
  });

  it("returns configuration-missing-safe empty nav context behavior through ok guard results", () => {
    const student = makeContext();
    const result = evaluatePageUserAccess(student, { allowedRoles: ["student"] });
    expect(result).toMatchObject({
      status: "ok",
      context: student,
      nextPath: "/student/dashboard",
    });
  });
});
