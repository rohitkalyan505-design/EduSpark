import { AppError } from "@/server/errors";
import { assertAdmin } from "@/server/policies/authPolicies";
import * as defaultAcademicAdminRepository from "@/server/repositories/academicAdminRepository";
import { invalidateAcademicStructureCache } from "@/server/services/academicService";

const ENTITY_META = {
  institution: { table: "institutions", singular: "Institution" },
  department: { table: "departments", singular: "Department" },
  academicProgram: { table: "academic_programs", singular: "Academic programme" },
  regulation: { table: "regulations", singular: "Regulation" },
  academicYear: { table: "academic_years", singular: "Academic year" },
  semester: { table: "semesters", singular: "Semester" },
  subject: { table: "subjects", singular: "Subject" },
  subjectOffering: { table: "subject_offerings", singular: "Subject offering" },
  syllabusUnit: { table: "syllabus_units", singular: "Syllabus unit" },
  topic: { table: "topics", singular: "Topic" },
};

const UPDATE_FIELD_MAP = {
  institution: { code: "code", name: "name", isActive: "is_active" },
  department: {
    institutionId: "institution_id",
    code: "code",
    name: "name",
    displayOrder: "display_order",
    isActive: "is_active",
  },
  academicProgram: {
    institutionId: "institution_id",
    code: "code",
    name: "name",
    durationYears: "duration_years",
    isActive: "is_active",
  },
  regulation: {
    institutionId: "institution_id",
    academicProgramId: "academic_program_id",
    code: "code",
    name: "name",
    effectiveFromYear: "effective_from_year",
    isActive: "is_active",
  },
  academicYear: {
    academicProgramId: "academic_program_id",
    yearNumber: "year_number",
    label: "label",
  },
  semester: {
    academicYearId: "academic_year_id",
    semesterNumber: "semester_number",
    label: "label",
  },
  subject: {
    institutionId: "institution_id",
    departmentId: "department_id",
    subjectCode: "subject_code",
    name: "name",
    credits: "credits",
    isActive: "is_active",
  },
  subjectOffering: {
    departmentId: "department_id",
    academicProgramId: "academic_program_id",
    regulationId: "regulation_id",
    academicYearId: "academic_year_id",
    semesterId: "semester_id",
    subjectId: "subject_id",
    isElective: "is_elective",
    isActive: "is_active",
  },
  syllabusUnit: {
    subjectOfferingId: "subject_offering_id",
    unitNumber: "unit_number",
    title: "title",
    description: "description",
  },
  topic: {
    syllabusUnitId: "syllabus_unit_id",
    topicOrder: "topic_order",
    title: "title",
    summary: "summary",
  },
};

function getEntityMeta(entity) {
  const meta = ENTITY_META[entity];
  if (!meta) {
    throw new AppError("NOT_FOUND", "The requested academic resource was not found.", {
      status: 404,
    });
  }
  return meta;
}

function getAcademicRepo(deps) {
  return deps?.academicRepo || defaultAcademicAdminRepository;
}

function firstRelation(value) {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

function relationSummary(row, key, fields) {
  const relation = firstRelation(row?.[key]);
  if (!relation) return null;
  const result = {};
  for (const [outputKey, sourceKey] of Object.entries(fields)) {
    result[outputKey] = relation[sourceKey] ?? null;
  }
  return result;
}

function serializeEntity(entity, row) {
  if (!row) return null;
  switch (entity) {
    case "institution":
      return {
        id: row.id,
        code: row.code,
        name: row.name,
        isActive: row.is_active === true,
        createdAt: row.created_at || null,
      };
    case "department":
      return {
        id: row.id,
        institutionId: row.institution_id,
        code: row.code,
        name: row.name,
        displayOrder: row.display_order,
        isActive: row.is_active === true,
        institution: relationSummary(row, "institutions", { code: "code", name: "name" }),
      };
    case "academicProgram":
      return {
        id: row.id,
        institutionId: row.institution_id,
        code: row.code,
        name: row.name,
        durationYears: row.duration_years,
        isActive: row.is_active === true,
        institution: relationSummary(row, "institutions", { code: "code", name: "name" }),
      };
    case "regulation":
      return {
        id: row.id,
        institutionId: row.institution_id,
        academicProgramId: row.academic_program_id,
        code: row.code,
        name: row.name,
        effectiveFromYear: row.effective_from_year,
        isActive: row.is_active === true,
        institution: relationSummary(row, "institutions", { code: "code", name: "name" }),
        academicProgram: relationSummary(row, "academic_programs", {
          code: "code",
          name: "name",
        }),
      };
    case "academicYear":
      return {
        id: row.id,
        academicProgramId: row.academic_program_id,
        yearNumber: row.year_number,
        label: row.label,
        academicProgram: relationSummary(row, "academic_programs", {
          code: "code",
          name: "name",
        }),
      };
    case "semester":
      return {
        id: row.id,
        academicYearId: row.academic_year_id,
        semesterNumber: row.semester_number,
        label: row.label,
        academicYear: relationSummary(row, "academic_years", {
          yearNumber: "year_number",
          label: "label",
          academicProgramId: "academic_program_id",
        }),
      };
    case "subject":
      return {
        id: row.id,
        institutionId: row.institution_id,
        departmentId: row.department_id,
        subjectCode: row.subject_code,
        name: row.name,
        credits: row.credits === null || row.credits === undefined ? 0 : Number(row.credits),
        isActive: row.is_active === true,
        institution: relationSummary(row, "institutions", { code: "code", name: "name" }),
        department: relationSummary(row, "departments", { code: "code", name: "name" }),
      };
    case "subjectOffering":
      return {
        id: row.id,
        departmentId: row.department_id,
        academicProgramId: row.academic_program_id,
        regulationId: row.regulation_id,
        academicYearId: row.academic_year_id,
        semesterId: row.semester_id,
        subjectId: row.subject_id,
        isElective: row.is_elective === true,
        isActive: row.is_active === true,
        department: relationSummary(row, "departments", { code: "code", name: "name" }),
        academicProgram: relationSummary(row, "academic_programs", {
          code: "code",
          name: "name",
        }),
        regulation: relationSummary(row, "regulations", { code: "code", name: "name" }),
        academicYear: relationSummary(row, "academic_years", {
          yearNumber: "year_number",
          label: "label",
        }),
        semester: relationSummary(row, "semesters", {
          semesterNumber: "semester_number",
          label: "label",
        }),
        subject: relationSummary(row, "subjects", {
          subjectCode: "subject_code",
          name: "name",
        }),
      };
    case "syllabusUnit":
      return {
        id: row.id,
        subjectOfferingId: row.subject_offering_id,
        unitNumber: row.unit_number,
        title: row.title,
        description: row.description ?? null,
        subjectOffering: relationSummary(row, "subject_offerings", {
          id: "id",
          subjectId: "subject_id",
          subjects: "subjects",
        }),
      };
    case "topic":
      return {
        id: row.id,
        syllabusUnitId: row.syllabus_unit_id,
        topicOrder: row.topic_order,
        title: row.title,
        summary: row.summary ?? null,
        syllabusUnit: relationSummary(row, "syllabus_units", {
          unitNumber: "unit_number",
          title: "title",
          subjectOfferingId: "subject_offering_id",
        }),
      };
    default:
      return null;
  }
}

function rowToInput(entity, row) {
  switch (entity) {
    case "institution":
      return { code: row.code, name: row.name, isActive: row.is_active === true };
    case "department":
      return {
        institutionId: row.institution_id,
        code: row.code,
        name: row.name,
        displayOrder: row.display_order,
        isActive: row.is_active === true,
      };
    case "academicProgram":
      return {
        institutionId: row.institution_id,
        code: row.code,
        name: row.name,
        durationYears: row.duration_years,
        isActive: row.is_active === true,
      };
    case "regulation":
      return {
        institutionId: row.institution_id,
        academicProgramId: row.academic_program_id,
        code: row.code,
        name: row.name,
        effectiveFromYear: row.effective_from_year,
        isActive: row.is_active === true,
      };
    case "academicYear":
      return {
        academicProgramId: row.academic_program_id,
        yearNumber: row.year_number,
        label: row.label,
      };
    case "semester":
      return {
        academicYearId: row.academic_year_id,
        semesterNumber: row.semester_number,
        label: row.label,
      };
    case "subject":
      return {
        institutionId: row.institution_id,
        departmentId: row.department_id,
        subjectCode: row.subject_code,
        name: row.name,
        credits: Number(row.credits),
        isActive: row.is_active === true,
      };
    case "subjectOffering":
      return {
        departmentId: row.department_id,
        academicProgramId: row.academic_program_id,
        regulationId: row.regulation_id,
        academicYearId: row.academic_year_id,
        semesterId: row.semester_id,
        subjectId: row.subject_id,
        isElective: row.is_elective === true,
        isActive: row.is_active === true,
      };
    case "syllabusUnit":
      return {
        subjectOfferingId: row.subject_offering_id,
        unitNumber: row.unit_number,
        title: row.title,
        description: row.description ?? null,
      };
    case "topic":
      return {
        syllabusUnitId: row.syllabus_unit_id,
        topicOrder: row.topic_order,
        title: row.title,
        summary: row.summary ?? null,
      };
    default:
      return {};
  }
}

function toDbCreate(entity, input) {
  switch (entity) {
    case "institution":
      return {
        code: input.code,
        name: input.name,
        is_active: input.isActive ?? true,
      };
    case "department":
      return {
        institution_id: input.institutionId,
        code: input.code,
        name: input.name,
        display_order: input.displayOrder ?? 0,
        is_active: input.isActive ?? true,
      };
    case "academicProgram":
      return {
        institution_id: input.institutionId,
        code: input.code,
        name: input.name,
        duration_years: input.durationYears,
        is_active: input.isActive ?? true,
      };
    case "regulation":
      return {
        institution_id: input.institutionId,
        academic_program_id: input.academicProgramId,
        code: input.code,
        name: input.name,
        effective_from_year: input.effectiveFromYear,
        is_active: input.isActive ?? true,
      };
    case "academicYear":
      return {
        academic_program_id: input.academicProgramId,
        year_number: input.yearNumber,
        label: input.label,
      };
    case "semester":
      return {
        academic_year_id: input.academicYearId,
        semester_number: input.semesterNumber,
        label: input.label,
      };
    case "subject":
      return {
        institution_id: input.institutionId,
        department_id: input.departmentId,
        subject_code: input.subjectCode,
        name: input.name,
        credits: input.credits ?? 0,
        is_active: input.isActive ?? true,
      };
    case "subjectOffering":
      return {
        department_id: input.departmentId,
        academic_program_id: input.academicProgramId,
        regulation_id: input.regulationId,
        academic_year_id: input.academicYearId,
        semester_id: input.semesterId,
        subject_id: input.subjectId,
        is_elective: input.isElective ?? false,
        is_active: input.isActive ?? true,
      };
    case "syllabusUnit":
      return {
        subject_offering_id: input.subjectOfferingId,
        unit_number: input.unitNumber,
        title: input.title,
        description: input.description ?? null,
      };
    case "topic":
      return {
        syllabus_unit_id: input.syllabusUnitId,
        topic_order: input.topicOrder,
        title: input.title,
        summary: input.summary ?? null,
      };
    default:
      return {};
  }
}

function toDbUpdate(entity, input) {
  const fieldMap = UPDATE_FIELD_MAP[entity] || {};
  const changes = {};
  for (const [key, value] of Object.entries(input)) {
    const column = fieldMap[key];
    if (column) changes[column] = value;
  }
  return changes;
}

function auditSummary(entity, row) {
  switch (entity) {
    case "institution":
    case "department":
    case "academicProgram":
    case "regulation":
      return { code: row.code, name: row.name };
    case "academicYear":
    case "semester":
      return { label: row.label };
    case "subject":
      return { subjectCode: row.subject_code, name: row.name };
    case "subjectOffering":
      return {
        departmentId: row.department_id,
        academicProgramId: row.academic_program_id,
        regulationId: row.regulation_id,
        semesterId: row.semester_id,
        subjectId: row.subject_id,
      };
    case "syllabusUnit":
      return { unitNumber: row.unit_number, title: row.title };
    case "topic":
      return { topicOrder: row.topic_order, title: row.title };
    default:
      return {};
  }
}

function invalidReference(field, message) {
  return new AppError("INVALID_REFERENCE", message, {
    status: 400,
    details: [{ field, message }],
  });
}

function invalidRelationship(field, message) {
  return new AppError("INVALID_ACADEMIC_RELATIONSHIP", message, {
    status: 400,
    details: [{ field, message }],
  });
}

async function requireReference(repo, entity, id, field, label) {
  const row = await repo.findAcademicEntity(entity, id);
  if (!row) {
    throw invalidReference(field, `${label} does not exist.`);
  }
  return row;
}

function isSemesterNumberForYear(yearNumber, semesterNumber) {
  const first = (Number(yearNumber) - 1) * 2 + 1;
  return semesterNumber === first || semesterNumber === first + 1;
}

async function validateAcademicYear(repo, value) {
  const programme = await requireReference(
    repo,
    "academicProgram",
    value.academicProgramId,
    "academicProgramId",
    "Academic programme"
  );
  if (value.yearNumber > programme.duration_years) {
    throw invalidRelationship(
      "yearNumber",
      "Year number cannot exceed the selected programme duration."
    );
  }
}

async function validateSemester(repo, value) {
  const academicYear = await requireReference(
    repo,
    "academicYear",
    value.academicYearId,
    "academicYearId",
    "Academic year"
  );
  if (!isSemesterNumberForYear(academicYear.year_number, value.semesterNumber)) {
    throw invalidRelationship(
      "semesterNumber",
      "Semester number does not match the selected academic year."
    );
  }
}

async function validateReferences(entity, repo, value) {
  switch (entity) {
    case "institution":
      return;
    case "department":
      await requireReference(repo, "institution", value.institutionId, "institutionId", "Institution");
      return;
    case "academicProgram":
      await requireReference(repo, "institution", value.institutionId, "institutionId", "Institution");
      return;
    case "regulation": {
      const institution = await requireReference(
        repo,
        "institution",
        value.institutionId,
        "institutionId",
        "Institution"
      );
      const programme = await requireReference(
        repo,
        "academicProgram",
        value.academicProgramId,
        "academicProgramId",
        "Academic programme"
      );
      if (programme.institution_id !== institution.id) {
        throw invalidRelationship(
          "academicProgramId",
          "The academic programme does not belong to the selected institution."
        );
      }
      return;
    }
    case "academicYear":
      await validateAcademicYear(repo, value);
      return;
    case "semester":
      await validateSemester(repo, value);
      return;
    case "subject": {
      const institution = await requireReference(
        repo,
        "institution",
        value.institutionId,
        "institutionId",
        "Institution"
      );
      const department = await requireReference(
        repo,
        "department",
        value.departmentId,
        "departmentId",
        "Department"
      );
      if (department.institution_id !== institution.id) {
        throw invalidRelationship(
          "departmentId",
          "The department does not belong to the selected institution."
        );
      }
      return;
    }
    case "subjectOffering": {
      const department = await requireReference(
        repo,
        "department",
        value.departmentId,
        "departmentId",
        "Department"
      );
      const programme = await requireReference(
        repo,
        "academicProgram",
        value.academicProgramId,
        "academicProgramId",
        "Academic programme"
      );
      const regulation = await requireReference(
        repo,
        "regulation",
        value.regulationId,
        "regulationId",
        "Regulation"
      );
      const academicYear = await requireReference(
        repo,
        "academicYear",
        value.academicYearId,
        "academicYearId",
        "Academic year"
      );
      const semester = await requireReference(
        repo,
        "semester",
        value.semesterId,
        "semesterId",
        "Semester"
      );
      const subject = await requireReference(
        repo,
        "subject",
        value.subjectId,
        "subjectId",
        "Subject"
      );

      if (programme.institution_id !== department.institution_id) {
        throw invalidRelationship(
          "academicProgramId",
          "The academic programme does not belong to the department institution."
        );
      }
      if (regulation.institution_id !== department.institution_id) {
        throw invalidRelationship(
          "regulationId",
          "The regulation does not belong to the department institution."
        );
      }
      if (regulation.academic_program_id !== programme.id) {
        throw invalidRelationship(
          "regulationId",
          "The regulation does not belong to the selected academic programme."
        );
      }
      if (academicYear.academic_program_id !== programme.id) {
        throw invalidRelationship(
          "academicYearId",
          "The academic year does not belong to the selected academic programme."
        );
      }
      if (semester.academic_year_id !== academicYear.id) {
        throw invalidRelationship(
          "semesterId",
          "The semester does not belong to the selected academic year."
        );
      }
      if (!isSemesterNumberForYear(academicYear.year_number, semester.semester_number)) {
        throw invalidRelationship(
          "semesterId",
          "The semester number does not match the selected academic year."
        );
      }
      if (subject.institution_id !== department.institution_id) {
        throw invalidRelationship(
          "subjectId",
          "The subject does not belong to the department institution."
        );
      }
      return;
    }
    case "syllabusUnit":
      await requireReference(
        repo,
        "subjectOffering",
        value.subjectOfferingId,
        "subjectOfferingId",
        "Subject offering"
      );
      return;
    case "topic":
      await requireReference(
        repo,
        "syllabusUnit",
        value.syllabusUnitId,
        "syllabusUnitId",
        "Syllabus unit"
      );
      return;
    default:
      throw new AppError("NOT_FOUND", "The requested academic resource was not found.", {
        status: 404,
      });
  }
}

function mapWriteError(error) {
  if (error instanceof AppError) return error;
  if (error?.category === "conflict") {
    return new AppError(
      "DUPLICATE_RECORD",
      "A record with the same unique identifier already exists.",
      { status: 409 }
    );
  }
  if (error?.category === "foreign_key") {
    return new AppError(
      "INVALID_REFERENCE",
      "A referenced academic record does not exist.",
      { status: 400 }
    );
  }
  if (error?.category === "invalid") {
    return new AppError("VALIDATION_ERROR", "The submitted academic data is invalid.", {
      status: 400,
    });
  }
  if (error?.category === "not_found") {
    return new AppError("NOT_FOUND", "The requested academic record was not found.", {
      status: 404,
    });
  }
  return error;
}

async function writeAudit(repo, context, entity, action, targetId, metadata) {
  const meta = getEntityMeta(entity);
  try {
    await repo.writeAcademicAuditLog({
      actorProfileId: context.profile.id,
      action: `academic.${meta.table}.${action}`,
      targetTable: meta.table,
      targetId,
      metadata,
    });
  } catch {
    throw new AppError(
      "AUDIT_LOG_FAILED",
      "The academic change was saved, but the audit record could not be written.",
      { status: 500 }
    );
  }
}

/**
 * Returns the real catalog counts for the administrator overview.
 * @param {{ context: any, deps?: any }} params
 */
export async function getAcademicOverviewService({ context, deps }) {
  assertAdmin(context);
  const repo = getAcademicRepo(deps);
  const counts = await repo.getAcademicOverviewCounts();
  const totals = Object.values(counts).map((entry) => entry.total);
  return {
    configured: totals.some((value) => value > 0),
    counts,
  };
}

/**
 * Returns lightweight rows for administrator relation selectors.
 * @param {{ context: any, deps?: any }} params
 */
export async function getAcademicOptionsService({ context, deps }) {
  assertAdmin(context);
  const repo = getAcademicRepo(deps);
  const options = await repo.listAcademicOptions();
  return {
    institutions: (options.institutions || []).map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      isActive: row.is_active === true,
    })),
    departments: (options.departments || []).map((row) => ({
      id: row.id,
      institutionId: row.institution_id,
      code: row.code,
      name: row.name,
      isActive: row.is_active === true,
    })),
    academicPrograms: (options.academicPrograms || []).map((row) => ({
      id: row.id,
      institutionId: row.institution_id,
      code: row.code,
      name: row.name,
      isActive: row.is_active === true,
    })),
    regulations: (options.regulations || []).map((row) => ({
      id: row.id,
      institutionId: row.institution_id,
      academicProgramId: row.academic_program_id,
      code: row.code,
      name: row.name,
      isActive: row.is_active === true,
    })),
    academicYears: (options.academicYears || []).map((row) => ({
      id: row.id,
      academicProgramId: row.academic_program_id,
      yearNumber: row.year_number,
      label: row.label,
    })),
    semesters: (options.semesters || []).map((row) => ({
      id: row.id,
      academicYearId: row.academic_year_id,
      semesterNumber: row.semester_number,
      label: row.label,
    })),
    subjects: (options.subjects || []).map((row) => ({
      id: row.id,
      institutionId: row.institution_id,
      departmentId: row.department_id,
      subjectCode: row.subject_code,
      name: row.name,
      isActive: row.is_active === true,
    })),
    subjectOfferings: (options.subjectOfferings || []).map((row) => {
      const subject = firstRelation(row.subjects);
      const semester = firstRelation(row.semesters);
      const regulation = firstRelation(row.regulations);
      return {
        id: row.id,
        departmentId: row.department_id,
        academicProgramId: row.academic_program_id,
        regulationId: row.regulation_id,
        academicYearId: row.academic_year_id,
        semesterId: row.semester_id,
        subjectId: row.subject_id,
        isActive: row.is_active === true,
        subjectCode: subject?.subject_code || null,
        subjectName: subject?.name || null,
        semesterNumber: semester?.semester_number ?? null,
        regulationCode: regulation?.code || null,
      };
    }),
    syllabusUnits: (options.syllabusUnits || []).map((row) => ({
      id: row.id,
      subjectOfferingId: row.subject_offering_id,
      unitNumber: row.unit_number,
      title: row.title,
    })),
  };
}

/**
 * Lists one academic entity for an administrator.
 * @param {{ context: any, entity: string, query: any, deps?: any }} params
 */
export async function listAcademicEntitiesService({ context, entity, query, deps }) {
  assertAdmin(context);
  getEntityMeta(entity);
  const repo = getAcademicRepo(deps);
  const { page, pageSize, q, ...filters } = query;
  const result = await repo.listAcademicEntities(entity, {
    page,
    pageSize,
    q,
    filters,
  });
  return {
    items: (result.rows || []).map((row) => serializeEntity(entity, row)),
    total: result.total,
    page,
    pageSize,
  };
}

/**
 * Returns one academic entity detail for an administrator.
 * @param {{ context: any, entity: string, id: string, deps?: any }} params
 */
export async function getAcademicEntityService({ context, entity, id, deps }) {
  assertAdmin(context);
  getEntityMeta(entity);
  const repo = getAcademicRepo(deps);
  const row = await repo.findAcademicEntity(entity, id);
  if (!row) {
    throw new AppError("NOT_FOUND", "The requested academic record was not found.", {
      status: 404,
    });
  }
  return { item: serializeEntity(entity, row) };
}

/**
 * Creates one academic entity after reference and cross-table validation.
 * @param {{ context: any, entity: string, input: any, deps?: any }} params
 */
export async function createAcademicEntityService({ context, entity, input, deps }) {
  assertAdmin(context);
  getEntityMeta(entity);
  const repo = getAcademicRepo(deps);
  await validateReferences(entity, repo, input);

  let created;
  try {
    created = await repo.insertAcademicEntity(entity, toDbCreate(entity, input));
  } catch (error) {
    throw mapWriteError(error);
  }

  await writeAudit(repo, context, entity, "created", created.id, {
    ...auditSummary(entity, created),
    changedFields: Object.keys(input),
  });
  invalidateAcademicStructureCache();

  return { item: serializeEntity(entity, created) };
}

/**
 * Updates one academic entity and re-validates merged relationships.
 * @param {{ context: any, entity: string, id: string, input: any, deps?: any }} params
 */
export async function updateAcademicEntityService({ context, entity, id, input, deps }) {
  assertAdmin(context);
  getEntityMeta(entity);
  const repo = getAcademicRepo(deps);

  const existing = await repo.findAcademicEntity(entity, id);
  if (!existing) {
    throw new AppError("NOT_FOUND", "The requested academic record was not found.", {
      status: 404,
    });
  }

  const merged = { ...rowToInput(entity, existing), ...input };
  await validateReferences(entity, repo, merged);

  const changes = toDbUpdate(entity, input);
  let updated;
  try {
    updated = await repo.updateAcademicEntity(entity, id, changes);
  } catch (error) {
    throw mapWriteError(error);
  }

  const changedKeys = Object.keys(input);
  const statusOnly = changedKeys.length === 1 && changedKeys[0] === "isActive";
  const action = statusOnly ? "status_changed" : "updated";
  const metadata = {
    ...auditSummary(entity, updated),
    changedFields: changedKeys,
  };
  if (typeof input.isActive === "boolean") {
    metadata.isActive = input.isActive;
  }

  await writeAudit(repo, context, entity, action, updated.id, metadata);
  invalidateAcademicStructureCache();

  return { item: serializeEntity(entity, updated) };
}

export { ENTITY_META as ACADEMIC_ENTITY_META };

