import { z } from "zod";

const uuidSchema = (label) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .uuid(`${label} must be a valid UUID.`);

const textSchema = (max, label) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

const codeSchema = (label) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(50, `${label} must be at most 50 characters.`)
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9._/-]*$/,
      `${label} may contain letters, numbers, dots, hyphens, underscores and slashes only.`
    );

const nullableTextSchema = (max, label) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z
      .string({ error: `${label} must be a string.` })
      .trim()
      .max(max, `${label} must be at most ${max} characters.`)
      .nullable()
      .optional()
  );

const integerSchema = (label, min, max) =>
  z
    .number({ error: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`);

const institutionId = uuidSchema("Institution");
const departmentId = uuidSchema("Department");
const academicProgramId = uuidSchema("Academic programme");
const regulationId = uuidSchema("Regulation");
const academicYearId = uuidSchema("Academic year");
const semesterId = uuidSchema("Semester");
const subjectId = uuidSchema("Subject");
const subjectOfferingId = uuidSchema("Subject offering");
const syllabusUnitId = uuidSchema("Syllabus unit");

const institutionShape = {
  code: codeSchema("Institution code"),
  name: textSchema(200, "Institution name"),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const departmentShape = {
  institutionId,
  code: codeSchema("Department code"),
  name: textSchema(200, "Department name"),
  displayOrder: integerSchema("Display order", 0, 100000).optional(),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const academicProgramShape = {
  institutionId,
  code: codeSchema("Programme code"),
  name: textSchema(200, "Programme name"),
  durationYears: integerSchema("Programme duration", 1, 20),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const regulationShape = {
  institutionId,
  academicProgramId,
  code: codeSchema("Regulation code"),
  name: textSchema(200, "Regulation name"),
  effectiveFromYear: integerSchema("Effective from year", 1900, 2200),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const academicYearShape = {
  academicProgramId,
  yearNumber: integerSchema("Year number", 1, 4),
  label: textSchema(100, "Academic year label"),
};

const semesterShape = {
  academicYearId,
  semesterNumber: integerSchema("Semester number", 1, 8),
  label: textSchema(100, "Semester label"),
};

const subjectShape = {
  institutionId,
  departmentId,
  subjectCode: codeSchema("Subject code"),
  name: textSchema(200, "Subject name"),
  credits: z
    .number({ error: "Credits must be a number." })
    .min(0, "Credits must be at least 0.")
    .max(999.9, "Credits must be at most 999.9.")
    .refine(
      (value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9,
      "Credits must use at most one decimal place."
    )
    .optional(),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const subjectOfferingShape = {
  departmentId,
  academicProgramId,
  regulationId,
  academicYearId,
  semesterId,
  subjectId,
  isElective: z.boolean({ error: "Elective status must be true or false." }).optional(),
  isActive: z.boolean({ error: "Active status must be true or false." }).optional(),
};

const syllabusUnitShape = {
  subjectOfferingId,
  unitNumber: integerSchema("Unit number", 1, 1000),
  title: textSchema(200, "Unit title"),
  description: nullableTextSchema(4000, "Unit description"),
};

const topicShape = {
  syllabusUnitId,
  topicOrder: integerSchema("Topic order", 1, 10000),
  title: textSchema(200, "Topic title"),
  summary: nullableTextSchema(4000, "Topic summary"),
};

function strictCreateSchema(shape) {
  return z.object(shape).strict();
}

function strictUpdateSchema(shape) {
  const optionalShape = {};
  for (const [key, schema] of Object.entries(shape)) {
    optionalShape[key] = schema.optional();
  }
  return z
    .object(optionalShape)
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
      message: "Provide at least one field to update.",
    });
}

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const listQueryText = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(100, "Search text must be at most 100 characters.")
    .regex(
      /^[\p{L}\p{N}\s._\-/&]+$/u,
      "Search text contains unsupported characters."
    )
    .optional()
);

const listQueryUuid = (label) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().uuid(`${label} must be a valid UUID.`).optional()
  );

const listQueryBoolean = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === true || value === "true") return "true";
    if (value === false || value === "false") return "false";
    return value;
  },
  z
    .enum(["true", "false"], { error: "Active status must be true or false." })
    .transform((value) => value === "true")
    .optional()
);

const paginationShape = {
  page: z.coerce
    .number({ error: "Page must be a number." })
    .int("Page must be a whole number.")
    .min(1, "Page must be at least 1.")
    .default(1),
  pageSize: z.coerce
    .number({ error: "Page size must be a number." })
    .int("Page size must be a whole number.")
    .min(1, "Page size must be at least 1.")
    .max(50, "Page size must be at most 50.")
    .default(20),
  q: listQueryText,
};

const institutionQuerySchema = z
  .object({
    ...paginationShape,
    isActive: listQueryBoolean,
  })
  .strict();

const departmentQuerySchema = z
  .object({
    ...paginationShape,
    institutionId: listQueryUuid("Institution"),
    isActive: listQueryBoolean,
  })
  .strict();

const academicProgramQuerySchema = z
  .object({
    ...paginationShape,
    institutionId: listQueryUuid("Institution"),
    isActive: listQueryBoolean,
  })
  .strict();

const regulationQuerySchema = z
  .object({
    ...paginationShape,
    institutionId: listQueryUuid("Institution"),
    academicProgramId: listQueryUuid("Academic programme"),
    isActive: listQueryBoolean,
  })
  .strict();

const academicYearQuerySchema = z
  .object({
    ...paginationShape,
    academicProgramId: listQueryUuid("Academic programme"),
  })
  .strict();

const semesterQuerySchema = z
  .object({
    ...paginationShape,
    academicYearId: listQueryUuid("Academic year"),
  })
  .strict();

const subjectQuerySchema = z
  .object({
    ...paginationShape,
    institutionId: listQueryUuid("Institution"),
    departmentId: listQueryUuid("Department"),
    isActive: listQueryBoolean,
  })
  .strict();

const subjectOfferingQuerySchema = z
  .object({
    ...paginationShape,
    departmentId: listQueryUuid("Department"),
    academicProgramId: listQueryUuid("Academic programme"),
    regulationId: listQueryUuid("Regulation"),
    academicYearId: listQueryUuid("Academic year"),
    semesterId: listQueryUuid("Semester"),
    subjectId: listQueryUuid("Subject"),
    isActive: listQueryBoolean,
  })
  .strict();

const syllabusUnitQuerySchema = z
  .object({
    ...paginationShape,
    subjectOfferingId: listQueryUuid("Subject offering"),
  })
  .strict();

const topicQuerySchema = z
  .object({
    ...paginationShape,
    syllabusUnitId: listQueryUuid("Syllabus unit"),
  })
  .strict();

/**
 * All administrator academic catalog schemas keyed by API entity name.
 * Bodies are strict so role, status or unknown database fields are rejected.
 */
export const ACADEMIC_ENTITY_SCHEMAS = {
  institution: {
    create: strictCreateSchema(institutionShape),
    update: strictUpdateSchema(institutionShape),
    query: institutionQuerySchema,
  },
  department: {
    create: strictCreateSchema(departmentShape),
    update: strictUpdateSchema(departmentShape),
    query: departmentQuerySchema,
  },
  academicProgram: {
    create: strictCreateSchema(academicProgramShape),
    update: strictUpdateSchema(academicProgramShape),
    query: academicProgramQuerySchema,
  },
  regulation: {
    create: strictCreateSchema(regulationShape),
    update: strictUpdateSchema(regulationShape),
    query: regulationQuerySchema,
  },
  academicYear: {
    create: strictCreateSchema(academicYearShape),
    update: strictUpdateSchema(academicYearShape),
    query: academicYearQuerySchema,
  },
  semester: {
    create: strictCreateSchema(semesterShape),
    update: strictUpdateSchema(semesterShape),
    query: semesterQuerySchema,
  },
  subject: {
    create: strictCreateSchema(subjectShape),
    update: strictUpdateSchema(subjectShape),
    query: subjectQuerySchema,
  },
  subjectOffering: {
    create: strictCreateSchema(subjectOfferingShape),
    update: strictUpdateSchema(subjectOfferingShape),
    query: subjectOfferingQuerySchema,
  },
  syllabusUnit: {
    create: strictCreateSchema(syllabusUnitShape),
    update: strictUpdateSchema(syllabusUnitShape),
    query: syllabusUnitQuerySchema,
  },
  topic: {
    create: strictCreateSchema(topicShape),
    update: strictUpdateSchema(topicShape),
    query: topicQuerySchema,
  },
};

/**
 * Maps public API URL slugs to internal entity keys.
 */
export const ACADEMIC_ENTITY_BY_SLUG = {
  institutions: "institution",
  departments: "department",
  programmes: "academicProgram",
  regulations: "regulation",
  "academic-years": "academicYear",
  semesters: "semester",
  subjects: "subject",
  "subject-offerings": "subjectOffering",
  "syllabus-units": "syllabusUnit",
  topics: "topic",
};

/**
 * Normalises Zod issues into the API error details array.
 * @param {import("zod").ZodError} error
 * @returns {Array<{ field: string, message: string }>}
 */
export function formatAcademicZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message,
  }));
}

