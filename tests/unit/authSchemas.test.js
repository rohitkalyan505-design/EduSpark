import { describe, expect, it } from "vitest";
import {
  createSessionSchema,
  facultyAssignmentSchema,
  facultyRequestDecisionSchema,
  facultyRequestSchema,
  formatZodIssues,
  loginSchema,
  passwordResetSchema,
  studentRegistrationSchema,
  studentSignupSchema,
} from "@/lib/validation/authSchemas";

describe("auth validation schemas", () => {
  it("normalises email and validates a student signup payload", () => {
    const result = studentSignupSchema.safeParse({
      fullName: "  Asha Kumar  ",
      email: "ASHA@Example.com",
      password: "Passw0rd!",
      consentAccepted: true,
    });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("asha@example.com");
    expect(result.data.fullName).toBe("Asha Kumar");
  });

  it("rejects weak passwords and missing consent", () => {
    const result = studentSignupSchema.safeParse({
      fullName: "Asha Kumar",
      email: "asha@example.com",
      password: "password",
      consentAccepted: false,
    });
    expect(result.success).toBe(false);
    const fields = result.error.issues.map((issue) => issue.path[0]);
    expect(fields).toContain("password");
    expect(fields).toContain("consentAccepted");
  });

  it("rejects client-supplied role or account status on signup", () => {
    const result = studentSignupSchema.safeParse({
      fullName: "Asha Kumar",
      email: "asha@example.com",
      password: "Passw0rd!",
      consentAccepted: true,
      role: "admin",
    });
    expect(result.success).toBe(false);
  });

  it("rejects role, userId and accountStatus on student registration", () => {
    const base = {
      fullName: "Asha Kumar",
      institutionId: "11111111-1111-4111-8111-111111111111",
      departmentId: "22222222-2222-4222-8222-222222222222",
      academicProgramId: "33333333-3333-4333-8333-333333333333",
      regulationId: "44444444-4444-4444-8444-444444444444",
      academicYearId: "55555555-5555-4555-8555-555555555555",
      semesterId: "66666666-6666-4666-8666-666666666666",
      consentAccepted: true,
    };
    expect(studentRegistrationSchema.safeParse(base).success).toBe(true);
    expect(
      studentRegistrationSchema.safeParse({ ...base, role: "admin" }).success
    ).toBe(false);
    expect(
      studentRegistrationSchema.safeParse({ ...base, accountStatus: "active" }).success
    ).toBe(false);
    expect(
      studentRegistrationSchema.safeParse({ ...base, firebaseUid: "forged-uid" }).success
    ).toBe(false);
  });

  it("validates login, password reset and session payloads", () => {
    expect(loginSchema.safeParse({ email: "U@Example.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "U@Example.com", password: "x", role: "admin" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ email: "bad" }).success).toBe(false);
    expect(createSessionSchema.safeParse({ idToken: "short" }).success).toBe(false);
    expect(createSessionSchema.safeParse({ idToken: "a".repeat(40) }).success).toBe(true);
  });

  it("validates faculty request and decision payloads", () => {
    expect(
      facultyRequestSchema.safeParse({
        fullName: "Dr Rao",
        email: "rao@example.com",
        institutionId: "11111111-1111-4111-8111-111111111111",
        departmentId: "22222222-2222-4222-8222-222222222222",
        designation: "",
      }).success
    ).toBe(true);

    expect(
      facultyRequestDecisionSchema.safeParse({ decision: "reject" }).success
    ).toBe(false);
    expect(
      facultyRequestDecisionSchema.safeParse({
        decision: "reject",
        rejectionReason: "Not a current faculty member.",
      }).success
    ).toBe(true);
    expect(
      facultyRequestDecisionSchema.safeParse({ decision: "approve", role: "admin" }).success
    ).toBe(false);
  });

  it("defaults canViewStudentProgress and formats issues", () => {
    const parsed = facultyAssignmentSchema.safeParse({
      facultyProfileId: "11111111-1111-4111-8111-111111111111",
      subjectOfferingId: "22222222-2222-4222-8222-222222222222",
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data.canViewStudentProgress).toBe(false);

    const invalid = loginSchema.safeParse({ email: "bad", password: "" });
    expect(invalid.success).toBe(false);
    const details = formatZodIssues(invalid.error);
    expect(details.length).toBeGreaterThan(0);
    expect(details[0]).toHaveProperty("field");
    expect(details[0]).toHaveProperty("message");
  });

  it("reports clear required messages for empty academic selections and allows optional regulationId", () => {
    const emptySelections = studentRegistrationSchema.safeParse({
      fullName: "Asha Kumar",
      institutionId: "",
      departmentId: "",
      academicProgramId: "",
      regulationId: null,
      academicYearId: "",
      semesterId: "",
      consentAccepted: true,
    });
    expect(emptySelections.success).toBe(false);
    const messages = emptySelections.error.issues.map((issue) => issue.message);
    expect(messages).toContain("Institution is required.");
    expect(messages).toContain("Department is required.");
    expect(messages).not.toContain("Institution must be a valid UUID.");

    const withoutRegulation = studentRegistrationSchema.safeParse({
      fullName: "Asha Kumar",
      institutionId: "11111111-1111-4111-8111-111111111111",
      departmentId: "22222222-2222-4222-8222-222222222222",
      academicProgramId: "33333333-3333-4333-8333-333333333333",
      regulationId: null,
      academicYearId: "55555555-5555-4555-8555-555555555555",
      semesterId: "66666666-6666-4666-8666-666666666666",
      consentAccepted: true,
    });
    expect(withoutRegulation.success).toBe(true);
  });
});
