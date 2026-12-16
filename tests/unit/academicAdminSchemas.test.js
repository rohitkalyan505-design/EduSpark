import { describe, expect, it } from "vitest";
import {
  ACADEMIC_ENTITY_BY_SLUG,
  ACADEMIC_ENTITY_SCHEMAS,
  formatAcademicZodIssues,
} from "@/lib/validation/academicAdminSchemas";

const IDS = {
  institutionId: "11111111-1111-4111-8111-111111111111",
  departmentId: "22222222-2222-4222-8222-222222222222",
  academicProgramId: "33333333-3333-4333-8333-333333333333",
  regulationId: "44444444-4444-4444-8444-444444444444",
  academicYearId: "55555555-5555-4555-8555-555555555555",
  semesterId: "66666666-6666-4666-8666-666666666666",
  subjectId: "77777777-7777-4777-8777-777777777777",
  subjectOfferingId: "88888888-8888-4888-8888-888888888888",
  syllabusUnitId: "99999999-9999-4999-8999-999999999999",
};

const VALID_CREATE_PAYLOADS = {
  institution: { code: "TEST-INST", name: "Test Institute" },
  department: {
    institutionId: IDS.institutionId,
    code: "CSE",
    name: "Computer Science",
    displayOrder: 1,
  },
  academicProgram: {
    institutionId: IDS.institutionId,
    code: "BTECH",
    name: "B.Tech",
    durationYears: 4,
  },
  regulation: {
    institutionId: IDS.institutionId,
    academicProgramId: IDS.academicProgramId,
    code: "R24",
    name: "Regulation 2024",
    effectiveFromYear: 2024,
  },
  academicYear: {
    academicProgramId: IDS.academicProgramId,
    yearNumber: 1,
    label: "Year 1",
  },
  semester: {
    academicYearId: IDS.academicYearId,
    semesterNumber: 1,
    label: "Semester 1",
  },
  subject: {
    institutionId: IDS.institutionId,
    departmentId: IDS.departmentId,
    subjectCode: "CS101",
    name: "Programming",
    credits: 4,
  },
  subjectOffering: {
    departmentId: IDS.departmentId,
    academicProgramId: IDS.academicProgramId,
    regulationId: IDS.regulationId,
    academicYearId: IDS.academicYearId,
    semesterId: IDS.semesterId,
    subjectId: IDS.subjectId,
    isElective: false,
  },
  syllabusUnit: {
    subjectOfferingId: IDS.subjectOfferingId,
    unitNumber: 1,
    title: "Unit One",
    description: "Isolated test fixture only.",
  },
  topic: {
    syllabusUnitId: IDS.syllabusUnitId,
    topicOrder: 1,
    title: "Topic One",
    summary: "Isolated test fixture only.",
  },
};

describe("academic catalog create schemas", () => {
  it("accepts one valid payload for every entity and rejects unknown fields", () => {
    for (const [entity, schemas] of Object.entries(ACADEMIC_ENTITY_SCHEMAS)) {
      const result = schemas.create.safeParse(VALID_CREATE_PAYLOADS[entity]);
      expect(result.success, `${entity} valid payload`).toBe(true);

      const forged = schemas.create.safeParse({
        ...VALID_CREATE_PAYLOADS[entity],
        role: "admin",
        accountStatus: "active",
      });
      expect(forged.success, `${entity} rejects client role/status`).toBe(false);
    }
  });

  it("rejects missing required fields and invalid UUID references", () => {
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.create.safeParse({ code: "X" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.department.create.safeParse({
        ...VALID_CREATE_PAYLOADS.department,
        institutionId: "not-a-uuid",
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.subjectOffering.create.safeParse({
        ...VALID_CREATE_PAYLOADS.subjectOffering,
        subjectId: "",
      }).success
    ).toBe(false);
  });

  it("validates codes, numeric bounds and date fields", () => {
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.create.safeParse({
        code: " bad code! ",
        name: "Test",
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.academicProgram.create.safeParse({
        ...VALID_CREATE_PAYLOADS.academicProgram,
        durationYears: 0,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.regulation.create.safeParse({
        ...VALID_CREATE_PAYLOADS.regulation,
        effectiveFromYear: 0,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.subject.create.safeParse({
        ...VALID_CREATE_PAYLOADS.subject,
        credits: 4.25,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.subject.create.safeParse({
        ...VALID_CREATE_PAYLOADS.subject,
        credits: 4.5,
      }).success
    ).toBe(true);
  });

  it("rejects invalid semester numbering and unit/topic ordering", () => {
    expect(
      ACADEMIC_ENTITY_SCHEMAS.semester.create.safeParse({
        ...VALID_CREATE_PAYLOADS.semester,
        semesterNumber: 9,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.semester.create.safeParse({
        ...VALID_CREATE_PAYLOADS.semester,
        semesterNumber: 0,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.academicYear.create.safeParse({
        ...VALID_CREATE_PAYLOADS.academicYear,
        yearNumber: 5,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.syllabusUnit.create.safeParse({
        ...VALID_CREATE_PAYLOADS.syllabusUnit,
        unitNumber: 0,
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.topic.create.safeParse({
        ...VALID_CREATE_PAYLOADS.topic,
        topicOrder: 0,
      }).success
    ).toBe(false);
  });

  it("does not accept a subject description field that does not exist in the schema", () => {
    const result = ACADEMIC_ENTITY_SCHEMAS.subject.create.safeParse({
      ...VALID_CREATE_PAYLOADS.subject,
      description: "Invented column",
    });
    expect(result.success).toBe(false);
  });
});

describe("academic catalog update schemas", () => {
  it("accepts partial updates and rejects empty or unknown updates", () => {
    for (const [entity, schemas] of Object.entries(ACADEMIC_ENTITY_SCHEMAS)) {
      expect(
        schemas.update.safeParse({ id: IDS.subjectId }).success,
        `${entity} rejects unknown id field`
      ).toBe(false);
      expect(schemas.update.safeParse({}).success, `${entity} rejects empty update`).toBe(
        false
      );
    }

    for (const entity of ["institution", "department", "subjectOffering"]) {
      expect(
        ACADEMIC_ENTITY_SCHEMAS[entity].update.safeParse({ isActive: false }).success
      ).toBe(true);
    }
    expect(
      ACADEMIC_ENTITY_SCHEMAS.syllabusUnit.update.safeParse({ description: "" }).success
    ).toBe(true);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.syllabusUnit.update.safeParse({ description: "" }).data
    ).toEqual({ description: null });
    expect(
      ACADEMIC_ENTITY_SCHEMAS.topic.update.safeParse({ topicOrder: 2 }).success
    ).toBe(true);
  });

  it("rejects invalid values in partial updates", () => {
    expect(
      ACADEMIC_ENTITY_SCHEMAS.semester.update.safeParse({ semesterNumber: 10 }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.subject.update.safeParse({ subjectCode: "" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.topic.update.safeParse({ topicOrder: -1 }).success
    ).toBe(false);
  });
});

describe("academic catalog list query schemas", () => {
  it("applies safe pagination defaults and enforces the page size cap", () => {
    const parsed = ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({});
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual({ page: 1, pageSize: 20 });

    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ page: "0" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ pageSize: "51" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ pageSize: "50" }).success
    ).toBe(true);
  });

  it("validates entity filters, UUIDs, booleans and search text", () => {
    const offering = ACADEMIC_ENTITY_SCHEMAS.subjectOffering.query.safeParse({
      departmentId: IDS.departmentId,
      isActive: "true",
      q: "CS101",
      page: "2",
      pageSize: "10",
    });
    expect(offering.success).toBe(true);
    expect(offering.data.isActive).toBe(true);
    expect(offering.data.page).toBe(2);

    expect(
      ACADEMIC_ENTITY_SCHEMAS.subjectOffering.query.safeParse({
        departmentId: "bad-uuid",
      }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ isActive: "maybe" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ q: "x');drop" }).success
    ).toBe(false);
    expect(
      ACADEMIC_ENTITY_SCHEMAS.institution.query.safeParse({ role: "admin" }).success
    ).toBe(false);
  });

  it("maps every documented API slug to its entity key", () => {
    expect(Object.values(ACADEMIC_ENTITY_BY_SLUG).sort()).toEqual(
      Object.keys(ACADEMIC_ENTITY_SCHEMAS).sort()
    );
  });

  it("formats Zod issues for safe API error details", () => {
    const result = ACADEMIC_ENTITY_SCHEMAS.institution.create.safeParse({ code: "" });
    expect(result.success).toBe(false);
    const details = formatAcademicZodIssues(result.error);
    expect(details.some((detail) => detail.field === "code")).toBe(true);
    expect(details.some((detail) => detail.field === "name")).toBe(true);
  });
});
