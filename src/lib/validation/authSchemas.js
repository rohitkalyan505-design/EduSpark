import { z } from "zod";

const uuidSchema = (label) =>
  z.preprocess(
    (value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    },
    z
      .string({ error: `${label} is required.` })
      .uuid(`${label} must be a valid UUID.`)
  );

const optionalUuidSchema = (label) =>
  z.preprocess(
    (value) => {
      if (value === null || value === undefined) return null;
      if (typeof value === "string" && value.trim() === "") return null;
      return typeof value === "string" ? value.trim() : value;
    },
    z.string().uuid(`${label} must be a valid UUID.`).nullable().optional()
  );

const optionalTrimmedString = (max, label) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string({ error: `${label} must be a string.` })
      .trim()
      .max(max, `${label} must be at most ${max} characters.`)
      .optional()
  );

const emailSchema = z
  .string({ error: "Email address is required." })
  .trim()
  .toLowerCase()
  .max(254, "Email address is too long.")
  .email("Please enter a valid email address.");

const passwordSchema = z
  .string({ error: "Password is required." })
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be at most 128 characters.")
  .regex(/[A-Za-z]/, "Password must contain at least one letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

const fullNameSchema = z
  .string({ error: "Full name is required." })
  .trim()
  .min(2, "Full name must be at least 2 characters.")
  .max(100, "Full name must be at most 100 characters.");

/**
 * Public student sign-up form fields validated in the browser before
 * creating the Firebase account. Unknown fields are rejected.
 */
export const studentSignupSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,
    consentAccepted: z.literal(true, {
      error: "You must accept the privacy and terms notice to register.",
    }),
  })
  .strict();

/**
 * Login form fields. Role and account status are never accepted from clients.
 */
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({ error: "Password is required." })
      .min(1, "Password is required.")
      .max(128, "Password is too long."),
  })
  .strict();

/**
 * Password recovery email payload.
 */
export const passwordResetSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

/**
 * Server-side session creation payload. The Firebase ID token comes from the
 * browser Firebase SDK; the server verifies it before issuing a session cookie.
 */
export const createSessionSchema = z
  .object({
    idToken: z
      .string({ error: "Firebase ID token is required." })
      .min(10, "Firebase ID token is invalid.")
      .max(8192, "Firebase ID token is too long."),
  })
  .strict();

/**
 * Student registration payload. The Firebase UID, email and role are derived
 * from the verified token and trusted database lookups, never from this body.
 */
export const studentRegistrationSchema = z
  .object({
    fullName: fullNameSchema,
    institutionId: uuidSchema("Institution"),
    departmentId: uuidSchema("Department"),
    academicProgramId: uuidSchema("Academic programme"),
    regulationId: optionalUuidSchema("Regulation"),
    academicYearId: uuidSchema("Academic year"),
    semesterId: uuidSchema("Semester"),
    rollNumber: optionalTrimmedString(50, "Roll number"),
    consentAccepted: z.literal(true, {
      error: "Consent is required to create a student profile.",
    }),
  })
  .strict();

/**
 * Public or authenticated faculty access request. It only creates a pending
 * request; it never grants a role or faculty access.
 */
export const facultyRequestSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    institutionId: uuidSchema("Institution"),
    departmentId: uuidSchema("Department"),
    designation: optionalTrimmedString(100, "Designation"),
    notes: optionalTrimmedString(1000, "Notes"),
  })
  .strict();

/**
 * Administrator decision for a pending faculty request.
 */
export const facultyRequestDecisionSchema = z
  .object({
    decision: z.enum(["approve", "reject"], {
      error: "Decision must be either approve or reject.",
    }),
    rejectionReason: optionalTrimmedString(500, "Rejection reason"),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.decision === "reject" && !value.rejectionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "A rejection reason is required when rejecting a request.",
      });
    }
  });

/**
 * Administrator faculty assignment payload.
 */
export const facultyAssignmentSchema = z
  .object({
    facultyProfileId: uuidSchema("Faculty profile"),
    subjectOfferingId: uuidSchema("Subject offering"),
    studentGroupScope: optionalTrimmedString(100, "Student group scope"),
    canViewStudentProgress: z.boolean().optional().default(false),
  })
  .strict();

export const facultyAssignmentUpdateSchema = z
  .object({
    isActive: z.boolean().optional(),
    studentGroupScope: optionalTrimmedString(100, "Student group scope").nullable(),
    canViewStudentProgress: z.boolean().optional(),
  })
  .strict();

/**
 * Normalises Zod issues into the API error details array.
 * @param {import("zod").ZodError} error
 * @returns {Array<{ field: string, message: string }>}
 */
export function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message,
  }));
}

