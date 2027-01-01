import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { RepositoryError } from "@/server/errors";

/**
 * Repository metadata for each academic master entity. Database table names
 * and selected columns are fixed here and never supplied by clients.
 */
const ENTITY_CONFIG = {
  institution: {
    table: "institutions",
    select: "*",
    searchColumns: ["code", "name"],
    filters: { isActive: "is_active" },
    order: [["name", true]],
  },
  department: {
    table: "departments",
    select: "*, institutions ( code, name )",
    searchColumns: ["code", "name"],
    filters: { institutionId: "institution_id", isActive: "is_active" },
    order: [
      ["display_order", true],
      ["name", true],
    ],
  },
  academicProgram: {
    table: "academic_programs",
    select: "*, institutions ( code, name )",
    searchColumns: ["code", "name"],
    filters: { institutionId: "institution_id", isActive: "is_active" },
    order: [["name", true]],
  },
  regulation: {
    table: "regulations",
    select: "*, institutions ( code, name ), academic_programs ( code, name )",
    searchColumns: ["code", "name"],
    filters: {
      institutionId: "institution_id",
      academicProgramId: "academic_program_id",
      isActive: "is_active",
    },
    order: [["effective_from_year", false], ["code", true]],
  },
  academicYear: {
    table: "academic_years",
    select: "*, academic_programs ( code, name )",
    searchColumns: ["label"],
    filters: { academicProgramId: "academic_program_id" },
    order: [["year_number", true]],
  },
  semester: {
    table: "semesters",
    select: "*, academic_years ( year_number, label, academic_program_id )",
    searchColumns: ["label"],
    filters: { academicYearId: "academic_year_id" },
    order: [["semester_number", true]],
  },
  subject: {
    table: "subjects",
    select: "*, institutions ( code, name ), departments ( code, name )",
    searchColumns: ["subject_code", "name"],
    filters: {
      institutionId: "institution_id",
      departmentId: "department_id",
      isActive: "is_active",
    },
    order: [["subject_code", true]],
  },
  subjectOffering: {
    table: "subject_offerings",
    select:
      "*, departments ( code, name ), academic_programs ( code, name ), regulations ( code, name ), academic_years ( year_number, label ), semesters ( semester_number, label ), subjects ( subject_code, name )",
    searchColumns: [],
    filters: {
      departmentId: "department_id",
      academicProgramId: "academic_program_id",
      regulationId: "regulation_id",
      academicYearId: "academic_year_id",
      semesterId: "semester_id",
      subjectId: "subject_id",
      isActive: "is_active",
    },
    order: [["id", true]],
  },
  syllabusUnit: {
    table: "syllabus_units",
    select: "*, subject_offerings ( id, subject_id, subjects ( subject_code, name ) )",
    searchColumns: ["title", "description"],
    filters: { subjectOfferingId: "subject_offering_id" },
    order: [["unit_number", true]],
  },
  topic: {
    table: "topics",
    select: "*, syllabus_units ( unit_number, title, subject_offering_id )",
    searchColumns: ["title", "summary"],
    filters: { syllabusUnitId: "syllabus_unit_id" },
    order: [["topic_order", true]],
  },
};

const OVERVIEW_TABLES = [
  { key: "institutions", table: "institutions", activeColumn: "is_active" },
  { key: "departments", table: "departments", activeColumn: "is_active" },
  { key: "academicPrograms", table: "academic_programs", activeColumn: "is_active" },
  { key: "regulations", table: "regulations", activeColumn: "is_active" },
  { key: "academicYears", table: "academic_years", activeColumn: null },
  { key: "semesters", table: "semesters", activeColumn: null },
  { key: "subjects", table: "subjects", activeColumn: "is_active" },
  { key: "subjectOfferings", table: "subject_offerings", activeColumn: "is_active" },
  { key: "syllabusUnits", table: "syllabus_units", activeColumn: null },
  { key: "topics", table: "topics", activeColumn: null },
];

function mapRepositoryError(error) {
  const code = error?.code;
  if (code === "23505") return new RepositoryError("conflict", "Unique constraint failed");
  if (code === "23503") return new RepositoryError("foreign_key", "Referenced row is missing");
  if (code === "23514" || code === "23502") {
    return new RepositoryError("invalid", "Database validation failed");
  }
  if (code === "22P02") return new RepositoryError("invalid", "Invalid input syntax");
  return new RepositoryError("unknown", "Database operation failed");
}

function unwrap(result) {
  if (result.error) throw mapRepositoryError(result.error);
  return result.data;
}

function getClient(client) {
  return client || getSupabaseAdminClient();
}

function getEntityConfig(entity) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new RepositoryError("invalid", "Unknown academic entity");
  return config;
}

function applyFilters(query, config, filters = {}) {
  let next = query;
  for (const [key, column] of Object.entries(config.filters)) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== "") {
      next = next.eq(column, value);
    }
  }
  return next;
}

async function findSubjectIdsForSearch(db, q) {
  const { data, error } = await db
    .from("subjects")
    .select("id")
    .or(`subject_code.ilike.%${q}%,name.ilike.%${q}%`)
    .limit(100);
  return (unwrap({ data, error }) || []).map((row) => row.id);
}

/**
 * Lists one academic entity with bounded pagination, search and filters.
 * @param {string} entity
 * @param {{ page: number, pageSize: number, q?: string, filters?: Record<string, any> }} params
 * @param {any} [client]
 * @returns {Promise<{ rows: any[], total: number }>}
 */
export async function listAcademicEntities(entity, params, client) {
  const config = getEntityConfig(entity);
  const db = getClient(client);
  const filters = params.filters || {};

  let subjectIds = null;
  if (entity === "subjectOffering" && params.q) {
    subjectIds = await findSubjectIdsForSearch(db, params.q);
    if (subjectIds.length === 0) {
      return { rows: [], total: 0 };
    }
  }

  let query = db.from(config.table).select(config.select, { count: "exact" });
  query = applyFilters(query, config, filters);

  if (subjectIds) {
    query = query.in("subject_id", subjectIds);
  } else if (params.q && config.searchColumns.length > 0) {
    const search = config.searchColumns
      .map((column) => `${column}.ilike.%${params.q}%`)
      .join(",");
    query = query.or(search);
  }

  for (const [column, ascending] of config.order) {
    query = query.order(column, { ascending });
  }

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  const { data, error, count } = await query.range(from, to);
  if (error) throw mapRepositoryError(error);
  const rows = data || [];
  return { rows, total: typeof count === "number" ? count : rows.length };
}

/**
 * Finds one academic entity row by UUID.
 * @param {string} entity
 * @param {string} id
 * @param {any} [client]
 */
export async function findAcademicEntity(entity, id, client) {
  const config = getEntityConfig(entity);
  const { data, error } = await getClient(client)
    .from(config.table)
    .select(config.select)
    .eq("id", id)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Inserts one academic entity row from a server-mapped snake_case payload.
 * @param {string} entity
 * @param {Record<string, any>} row
 * @param {any} [client]
 */
export async function insertAcademicEntity(entity, row, client) {
  const config = getEntityConfig(entity);
  const { data, error } = await getClient(client)
    .from(config.table)
    .insert(row)
    .select("*")
    .single();
  return unwrap({ data, error });
}

/**
 * Updates one academic entity row and returns the updated row.
 * @param {string} entity
 * @param {string} id
 * @param {Record<string, any>} changes
 * @param {any} [client]
 */
export async function updateAcademicEntity(entity, id, changes, client) {
  const config = getEntityConfig(entity);
  const { data, error } = await getClient(client)
    .from(config.table)
    .update(changes)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw mapRepositoryError(error);
  if (!data) throw new RepositoryError("not_found", "Academic record was not found");
  return data;
}

/**
 * Appends an administrator action to the append-only audit log.
 * @param {{ actorProfileId: string, action: string, targetTable: string, targetId: string, metadata?: Record<string, any> }} entry
 * @param {any} [client]
 */
export async function writeAcademicAuditLog(entry, client) {
  const { error } = await getClient(client).from("audit_logs").insert({
    actor_profile_id: entry.actorProfileId,
    actor_role: "admin",
    action: entry.action,
    target_table: entry.targetTable,
    target_id: entry.targetId,
    metadata: entry.metadata || {},
  });
  if (error) throw mapRepositoryError(error);
}

/**
 * Returns real database counts for the administrator catalog overview.
 * Active counts are returned only for tables that have an is_active column.
 * @param {any} [client]
 */
export async function getAcademicOverviewCounts(client) {
  const db = getClient(client);
  const entries = await Promise.all(
    OVERVIEW_TABLES.map(async (item) => {
      const { count, error } = await db
        .from(item.table)
        .select("id", { count: "exact", head: true });
      if (error) throw mapRepositoryError(error);

      let active = null;
      if (item.activeColumn) {
        const activeResult = await db
          .from(item.table)
          .select("id", { count: "exact", head: true })
          .eq(item.activeColumn, true);
        if (activeResult.error) throw mapRepositoryError(activeResult.error);
        active = typeof activeResult.count === "number" ? activeResult.count : 0;
      }

      return [item.key, { total: typeof count === "number" ? count : 0, active }];
    })
  );
  return Object.fromEntries(entries);
}

/**
 * Loads lightweight academic rows for administrator relation selectors.
 * @param {any} [client]
 */
export async function listAcademicOptions(client) {
  const db = getClient(client);
  const [
    institutions,
    departments,
    academicPrograms,
    regulations,
    academicYears,
    semesters,
    subjects,
    subjectOfferings,
    syllabusUnits,
  ] = await Promise.all([
    db.from("institutions").select("id, code, name, is_active").order("name"),
    db
      .from("departments")
      .select("id, institution_id, code, name, is_active")
      .order("display_order", { ascending: true }),
    db
      .from("academic_programs")
      .select("id, institution_id, code, name, is_active")
      .order("name"),
    db
      .from("regulations")
      .select("id, institution_id, academic_program_id, code, name, is_active")
      .order("code"),
    db
      .from("academic_years")
      .select("id, academic_program_id, year_number, label")
      .order("year_number", { ascending: true }),
    db
      .from("semesters")
      .select("id, academic_year_id, semester_number, label")
      .order("semester_number", { ascending: true }),
    db
      .from("subjects")
      .select("id, institution_id, department_id, subject_code, name, is_active")
      .order("subject_code"),
    db
      .from("subject_offerings")
      .select(
        "id, department_id, academic_program_id, regulation_id, academic_year_id, semester_id, subject_id, is_active, subjects ( subject_code, name ), semesters ( semester_number ), regulations ( code )"
      )
      .order("id"),
    db
      .from("syllabus_units")
      .select("id, subject_offering_id, unit_number, title")
      .order("unit_number", { ascending: true }),
  ]);

  return {
    institutions: unwrap(institutions) || [],
    departments: unwrap(departments) || [],
    academicPrograms: unwrap(academicPrograms) || [],
    regulations: unwrap(regulations) || [],
    academicYears: unwrap(academicYears) || [],
    semesters: unwrap(semesters) || [],
    subjects: unwrap(subjects) || [],
    subjectOfferings: unwrap(subjectOfferings) || [],
    syllabusUnits: unwrap(syllabusUnits) || [],
  };
}

