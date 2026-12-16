let counter = 0;

function nextAcademicId() {
  counter += 1;
  return `20000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
}

const TABLES = {
  institution: "institutions",
  department: "departments",
  academicProgram: "academic_programs",
  regulation: "regulations",
  academicYear: "academic_years",
  semester: "semesters",
  subject: "subjects",
  subjectOffering: "subject_offerings",
  syllabusUnit: "syllabus_units",
  topic: "topics",
};

const OVERVIEW_KEYS = {
  institution: "institutions",
  department: "departments",
  academicProgram: "academicPrograms",
  regulation: "regulations",
  academicYear: "academicYears",
  semester: "semesters",
  subject: "subjects",
  subjectOffering: "subjectOfferings",
  syllabusUnit: "syllabusUnits",
  topic: "topics",
};

const ACTIVE_ENTITIES = new Set([
  "institution",
  "department",
  "academicProgram",
  "regulation",
  "subject",
  "subjectOffering",
]);

const FILTER_COLUMNS = {
  institutionId: "institution_id",
  departmentId: "department_id",
  academicProgramId: "academic_program_id",
  regulationId: "regulation_id",
  academicYearId: "academic_year_id",
  semesterId: "semester_id",
  subjectId: "subject_id",
  subjectOfferingId: "subject_offering_id",
  syllabusUnitId: "syllabus_unit_id",
  isActive: "is_active",
};

const SEARCH_FIELDS = {
  institution: ["code", "name"],
  department: ["code", "name"],
  academicProgram: ["code", "name"],
  regulation: ["code", "name"],
  academicYear: ["label"],
  semester: ["label"],
  subject: ["subject_code", "name"],
  syllabusUnit: ["title", "description"],
  topic: ["title", "summary"],
};

const UNIQUE_KEYS = {
  institution: [["code"]],
  department: [["institution_id", "code"]],
  academicProgram: [["institution_id", "code"]],
  regulation: [["institution_id", "academic_program_id", "code"]],
  academicYear: [["academic_program_id", "year_number"]],
  semester: [["academic_year_id", "semester_number"]],
  subject: [["institution_id", "subject_code"]],
  subjectOffering: [["department_id", "regulation_id", "semester_id", "subject_id"]],
  syllabusUnit: [["subject_offering_id", "unit_number"]],
  topic: [["syllabus_unit_id", "topic_order"]],
};

function conflict() {
  return Object.assign(new Error("duplicate academic record"), { category: "conflict" });
}

function notFound() {
  return Object.assign(new Error("academic record not found"), { category: "not_found" });
}

function matchesUnique(entity, candidate, rows, ignoreId) {
  const keys = UNIQUE_KEYS[entity] || [];
  for (const columns of keys) {
    const duplicate = rows.some(
      (row) =>
        row.id !== ignoreId && columns.every((column) => row[column] === candidate[column])
    );
    if (duplicate) return true;
  }
  return false;
}

export function createFakeAcademicRepo(authState) {
  const tables = {
    institutions: [],
    departments: [],
    academic_programs: [],
    regulations: [],
    academic_years: [],
    semesters: [],
    subjects: [],
    subject_offerings: [],
    syllabus_units: [],
    topics: [],
  };

  authState.academic = tables;

  function findRawByTable(table, id) {
    return tables[table].find((row) => row.id === id) || null;
  }

  function withRelations(entity, row) {
    if (!row) return null;
    const copy = { ...row };
    if (entity === "department" || entity === "academicProgram") {
      copy.institutions = findRawByTable("institutions", row.institution_id);
    } else if (entity === "regulation") {
      copy.institutions = findRawByTable("institutions", row.institution_id);
      copy.academic_programs = findRawByTable(
        "academic_programs",
        row.academic_program_id
      );
    } else if (entity === "academicYear") {
      copy.academic_programs = findRawByTable(
        "academic_programs",
        row.academic_program_id
      );
    } else if (entity === "semester") {
      copy.academic_years = findRawByTable("academic_years", row.academic_year_id);
    } else if (entity === "subject") {
      copy.institutions = findRawByTable("institutions", row.institution_id);
      copy.departments = findRawByTable("departments", row.department_id);
    } else if (entity === "subjectOffering") {
      copy.departments = findRawByTable("departments", row.department_id);
      copy.academic_programs = findRawByTable(
        "academic_programs",
        row.academic_program_id
      );
      copy.regulations = findRawByTable("regulations", row.regulation_id);
      copy.academic_years = findRawByTable("academic_years", row.academic_year_id);
      copy.semesters = findRawByTable("semesters", row.semester_id);
      copy.subjects = findRawByTable("subjects", row.subject_id);
    } else if (entity === "syllabusUnit") {
      const offering = findRawByTable("subject_offerings", row.subject_offering_id);
      copy.subject_offerings = offering
        ? { id: offering.id, subject_id: offering.subject_id }
        : null;
    } else if (entity === "topic") {
      const unit = findRawByTable("syllabus_units", row.syllabus_unit_id);
      copy.syllabus_units = unit
        ? {
            unit_number: unit.unit_number,
            title: unit.title,
            subject_offering_id: unit.subject_offering_id,
          }
        : null;
    }
    return copy;
  }

  function searchMatch(entity, row, term) {
    const query = term.toLowerCase();
    if (entity === "subjectOffering") {
      const subject = findRawByTable("subjects", row.subject_id);
      if (!subject) return false;
      return (
        String(subject.subject_code || "").toLowerCase().includes(query) ||
        String(subject.name || "").toLowerCase().includes(query)
      );
    }
    return (SEARCH_FIELDS[entity] || []).some((field) =>
      String(row[field] || "").toLowerCase().includes(query)
    );
  }

  function sortRows(entity, rows) {
    const sorted = [...rows];
    if (entity === "institution") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (entity === "department") {
      sorted.sort(
        (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name)
      );
    } else if (entity === "academicProgram") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (entity === "regulation") {
      sorted.sort(
        (a, b) => b.effective_from_year - a.effective_from_year || a.code.localeCompare(b.code)
      );
    } else if (entity === "academicYear") {
      sorted.sort((a, b) => a.year_number - b.year_number);
    } else if (entity === "semester") {
      sorted.sort((a, b) => a.semester_number - b.semester_number);
    } else if (entity === "subject") {
      sorted.sort((a, b) => a.subject_code.localeCompare(b.subject_code));
    } else if (entity === "syllabusUnit") {
      sorted.sort((a, b) => a.unit_number - b.unit_number);
    } else if (entity === "topic") {
      sorted.sort((a, b) => a.topic_order - b.topic_order);
    }
    return sorted;
  }

  return {
    async listAcademicEntities(entity, params) {
      const table = TABLES[entity];
      const filters = params.filters || {};
      let rows = [...tables[table]];
      for (const [key, value] of Object.entries(filters)) {
        if (value === undefined || value === null || value === "") continue;
        const column = FILTER_COLUMNS[key];
        if (!column) continue;
        rows = rows.filter((row) => row[column] === value);
      }
      if (params.q) {
        rows = rows.filter((row) => searchMatch(entity, row, params.q));
      }
      rows = sortRows(entity, rows);
      const total = rows.length;
      const start = (params.page - 1) * params.pageSize;
      const pageRows = rows
        .slice(start, start + params.pageSize)
        .map((row) => withRelations(entity, row));
      return { rows: pageRows, total };
    },

    async findAcademicEntity(entity, id) {
      const row = findRawByTable(TABLES[entity], id);
      return row ? withRelations(entity, row) : null;
    },

    async insertAcademicEntity(entity, row) {
      const table = TABLES[entity];
      const created = {
        id: nextAcademicId(),
        ...row,
      };
      if (entity === "institution") {
        created.created_at = new Date().toISOString();
      }
      if (matchesUnique(entity, created, tables[table], null)) {
        throw conflict();
      }
      tables[table].push(created);
      return withRelations(entity, created);
    },

    async updateAcademicEntity(entity, id, changes) {
      const table = TABLES[entity];
      const index = tables[table].findIndex((row) => row.id === id);
      if (index === -1) throw notFound();
      const updated = { ...tables[table][index], ...changes };
      if (matchesUnique(entity, updated, tables[table], id)) {
        throw conflict();
      }
      tables[table][index] = updated;
      return withRelations(entity, updated);
    },

    async writeAcademicAuditLog(entry) {
      authState.auditLogs.push({
        ...entry,
        actor_role: "admin",
        created_at: new Date().toISOString(),
      });
    },

    async getAcademicOverviewCounts() {
      const counts = {};
      for (const [entity, key] of Object.entries(OVERVIEW_KEYS)) {
        const rows = tables[TABLES[entity]];
        counts[key] = {
          total: rows.length,
          active: ACTIVE_ENTITIES.has(entity)
            ? rows.filter((row) => row.is_active === true).length
            : null,
        };
      }
      return counts;
    },

    async listAcademicOptions() {
      return {
        institutions: tables.institutions.map((row) => ({ ...row })),
        departments: tables.departments.map((row) => ({ ...row })),
        academicPrograms: tables.academic_programs.map((row) => ({ ...row })),
        regulations: tables.regulations.map((row) => ({ ...row })),
        academicYears: tables.academic_years.map((row) => ({ ...row })),
        semesters: tables.semesters.map((row) => ({ ...row })),
        subjects: tables.subjects.map((row) => ({ ...row })),
        subjectOfferings: tables.subject_offerings.map((row) => withRelations("subjectOffering", row)),
        syllabusUnits: tables.syllabus_units.map((row) => ({ ...row })),
      };
    },
  };
}
