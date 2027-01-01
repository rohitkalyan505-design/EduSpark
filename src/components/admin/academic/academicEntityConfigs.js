const statusColumn = {
  key: "isActive",
  label: "Status",
  format: (row) => (row.isActive ? "Active" : "Inactive"),
};

function codeName(value) {
  if (!value) return "—";
  if (value.code && value.name) return `${value.code} — ${value.name}`;
  return value.name || value.code || "—";
}

function formatYear(value) {
  if (!value) return "—";
  return value.label || (value.yearNumber ? `Year ${value.yearNumber}` : "—");
}

function formatSemester(value) {
  if (!value) return "—";
  return value.label || (value.semesterNumber ? `Semester ${value.semesterNumber}` : "—");
}

function formatUnit(value) {
  if (!value) return "—";
  return value.unitNumber ? `Unit ${value.unitNumber} — ${value.title}` : value.title || "—";
}

export const ACADEMIC_OPTION_LABELS = {
  institutions: (row) =>
    `${row.code} — ${row.name}${row.isActive === false ? " (inactive)" : ""}`,
  departments: (row) =>
    `${row.code} — ${row.name}${row.isActive === false ? " (inactive)" : ""}`,
  academicPrograms: (row) =>
    `${row.code} — ${row.name}${row.isActive === false ? " (inactive)" : ""}`,
  regulations: (row) =>
    `${row.code} — ${row.name}${row.isActive === false ? " (inactive)" : ""}`,
  academicYears: (row) =>
    `Year ${row.yearNumber} — ${row.label}`,
  semesters: (row) =>
    `Semester ${row.semesterNumber} — ${row.label}`,
  subjects: (row) =>
    `${row.subjectCode} — ${row.name}${row.isActive === false ? " (inactive)" : ""}`,
  subjectOfferings: (row) => {
    const subject = row.subjectCode
      ? `${row.subjectCode}${row.subjectName ? ` — ${row.subjectName}` : ""}`
      : `Offering ${String(row.id).slice(0, 8)}`;
    const details = [
      row.semesterNumber ? `Semester ${row.semesterNumber}` : null,
      row.regulationCode || null,
    ].filter(Boolean);
    return `${subject}${details.length ? ` · ${details.join(" · ")}` : ""}${
      row.isActive === false ? " (inactive)" : ""
    }`;
  },
  syllabusUnits: (row) => `Unit ${row.unitNumber} — ${row.title}`,
};

export const ACADEMIC_ENTITY_CONFIGS = {
  institution: {
    key: "institution",
    endpoint: "/api/v1/admin/academics/institutions",
    entityLabel: "institution",
    pluralLabel: "institutions",
    canToggleStatus: true,
    searchPlaceholder: "Search by institution code or name",
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      statusColumn,
    ],
    fields: [
      { name: "code", label: "Institution code", type: "text", required: true },
      { name: "name", label: "Institution name", type: "text", required: true },
    ],
    filters: [{ name: "isActive", label: "Status", type: "status" }],
  },
  department: {
    key: "department",
    endpoint: "/api/v1/admin/academics/departments",
    entityLabel: "department",
    pluralLabel: "departments",
    canToggleStatus: true,
    searchPlaceholder: "Search by department code or name",
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      {
        key: "institution",
        label: "Institution",
        format: (row) => codeName(row.institution),
      },
      { key: "displayOrder", label: "Order" },
      statusColumn,
    ],
    fields: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
        required: true,
      },
      { name: "code", label: "Department code", type: "text", required: true },
      { name: "name", label: "Department name", type: "text", required: true },
      { name: "displayOrder", label: "Display order", type: "number", min: 0 },
    ],
    filters: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
      },
      { name: "isActive", label: "Status", type: "status" },
    ],
  },
  academicProgram: {
    key: "academicProgram",
    endpoint: "/api/v1/admin/academics/programmes",
    entityLabel: "academic programme",
    pluralLabel: "academic programmes",
    canToggleStatus: true,
    searchPlaceholder: "Search by programme code or name",
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "durationYears", label: "Duration (years)" },
      {
        key: "institution",
        label: "Institution",
        format: (row) => codeName(row.institution),
      },
      statusColumn,
    ],
    fields: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
        required: true,
      },
      { name: "code", label: "Programme code", type: "text", required: true },
      { name: "name", label: "Programme name", type: "text", required: true },
      {
        name: "durationYears",
        label: "Duration (years)",
        type: "number",
        required: true,
        min: 1,
        max: 20,
      },
    ],
    filters: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
      },
      { name: "isActive", label: "Status", type: "status" },
    ],
  },
  regulation: {
    key: "regulation",
    endpoint: "/api/v1/admin/academics/regulations",
    entityLabel: "regulation",
    pluralLabel: "regulations",
    canToggleStatus: true,
    searchPlaceholder: "Search by regulation code or name",
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      {
        key: "academicProgram",
        label: "Programme",
        format: (row) => codeName(row.academicProgram),
      },
      {
        key: "institution",
        label: "Institution",
        format: (row) => codeName(row.institution),
      },
      { key: "effectiveFromYear", label: "Effective from" },
      statusColumn,
    ],
    fields: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
        required: true,
      },
      {
        name: "academicProgramId",
        label: "Academic programme",
        type: "select",
        optionsSource: "academicPrograms",
        filterBy: [{ field: "institutionId", optionField: "institutionId" }],
        required: true,
      },
      { name: "code", label: "Regulation code", type: "text", required: true },
      { name: "name", label: "Regulation name", type: "text", required: true },
      {
        name: "effectiveFromYear",
        label: "Effective from year",
        type: "number",
        required: true,
        min: 1900,
        max: 2200,
      },
    ],
    filters: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
      },
      {
        name: "academicProgramId",
        label: "Academic programme",
        type: "select",
        optionsSource: "academicPrograms",
      },
      { name: "isActive", label: "Status", type: "status" },
    ],
  },
  academicYear: {
    key: "academicYear",
    endpoint: "/api/v1/admin/academics/academic-years",
    entityLabel: "academic year",
    pluralLabel: "academic years",
    canToggleStatus: false,
    searchPlaceholder: "Search academic year label",
    columns: [
      { key: "yearNumber", label: "Year number" },
      { key: "label", label: "Label" },
      {
        key: "academicProgram",
        label: "Programme",
        format: (row) => codeName(row.academicProgram),
      },
    ],
    fields: [
      {
        name: "academicProgramId",
        label: "Academic programme",
        type: "select",
        optionsSource: "academicPrograms",
        required: true,
      },
      {
        name: "yearNumber",
        label: "Year number (1–4)",
        type: "number",
        required: true,
        min: 1,
        max: 4,
      },
      { name: "label", label: "Label", type: "text", required: true },
    ],
    filters: [
      {
        name: "academicProgramId",
        label: "Academic programme",
        type: "select",
        optionsSource: "academicPrograms",
      },
    ],
  },
  semester: {
    key: "semester",
    endpoint: "/api/v1/admin/academics/semesters",
    entityLabel: "semester",
    pluralLabel: "semesters",
    canToggleStatus: false,
    searchPlaceholder: "Search semester label",
    columns: [
      { key: "semesterNumber", label: "Semester number" },
      { key: "label", label: "Label" },
      {
        key: "academicYear",
        label: "Academic year",
        format: (row) => formatYear(row.academicYear),
      },
    ],
    fields: [
      {
        name: "academicYearId",
        label: "Academic year",
        type: "select",
        optionsSource: "academicYears",
        required: true,
      },
      {
        name: "semesterNumber",
        label: "Semester number (1–8)",
        type: "number",
        required: true,
        min: 1,
        max: 8,
      },
      { name: "label", label: "Label", type: "text", required: true },
    ],
    filters: [
      {
        name: "academicYearId",
        label: "Academic year",
        type: "select",
        optionsSource: "academicYears",
      },
    ],
  },
  subject: {
    key: "subject",
    endpoint: "/api/v1/admin/academics/subjects",
    entityLabel: "subject",
    pluralLabel: "subjects",
    canToggleStatus: true,
    searchPlaceholder: "Search by subject code or name",
    columns: [
      { key: "subjectCode", label: "Subject code" },
      { key: "name", label: "Name" },
      { key: "credits", label: "Credits" },
      {
        key: "department",
        label: "Owning department",
        format: (row) => codeName(row.department),
      },
      {
        key: "institution",
        label: "Institution",
        format: (row) => codeName(row.institution),
      },
      statusColumn,
    ],
    fields: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
        required: true,
      },
      {
        name: "departmentId",
        label: "Owning department",
        type: "select",
        optionsSource: "departments",
        filterBy: [{ field: "institutionId", optionField: "institutionId" }],
        required: true,
      },
      { name: "subjectCode", label: "Subject code", type: "text", required: true },
      { name: "name", label: "Subject name", type: "text", required: true },
      { name: "credits", label: "Credits", type: "number", min: 0, step: "0.1" },
    ],
    filters: [
      {
        name: "institutionId",
        label: "Institution",
        type: "select",
        optionsSource: "institutions",
      },
      {
        name: "departmentId",
        label: "Department",
        type: "select",
        optionsSource: "departments",
      },
      { name: "isActive", label: "Status", type: "status" },
    ],
  },
  subjectOffering: {
    key: "subjectOffering",
    endpoint: "/api/v1/admin/academics/subject-offerings",
    entityLabel: "subject offering",
    pluralLabel: "subject offerings",
    canToggleStatus: true,
    searchPlaceholder: "Search by subject code or name",
    columns: [
      { key: "subject", label: "Subject", format: (row) => codeName(row.subject) },
      { key: "department", label: "Department", format: (row) => codeName(row.department) },
      {
        key: "academicProgram",
        label: "Programme",
        format: (row) => codeName(row.academicProgram),
      },
      {
        key: "regulation",
        label: "Regulation",
        format: (row) => codeName(row.regulation),
      },
      {
        key: "academicYear",
        label: "Year",
        format: (row) => formatYear(row.academicYear),
      },
      {
        key: "semester",
        label: "Semester",
        format: (row) => formatSemester(row.semester),
      },
      { key: "isElective", label: "Elective", format: (row) => (row.isElective ? "Yes" : "No") },
      statusColumn,
    ],
    fields: [
      {
        name: "departmentId",
        label: "Department",
        type: "select",
        optionsSource: "departments",
        required: true,
      },
      {
        name: "academicProgramId",
        label: "Academic programme",
        type: "select",
        optionsSource: "academicPrograms",
        required: true,
      },
      {
        name: "regulationId",
        label: "Regulation",
        type: "select",
        optionsSource: "regulations",
        filterBy: [{ field: "academicProgramId", optionField: "academicProgramId" }],
        required: true,
      },
      {
        name: "academicYearId",
        label: "Academic year",
        type: "select",
        optionsSource: "academicYears",
        filterBy: [{ field: "academicProgramId", optionField: "academicProgramId" }],
        required: true,
      },
      {
        name: "semesterId",
        label: "Semester",
        type: "select",
        optionsSource: "semesters",
        filterBy: [{ field: "academicYearId", optionField: "academicYearId" }],
        required: true,
      },
      {
        name: "subjectId",
        label: "Subject",
        type: "select",
        optionsSource: "subjects",
        required: true,
      },
      { name: "isElective", label: "Elective offering", type: "checkbox" },
    ],
    filters: [
      {
        name: "departmentId",
        label: "Department",
        type: "select",
        optionsSource: "departments",
      },
      {
        name: "academicProgramId",
        label: "Programme",
        type: "select",
        optionsSource: "academicPrograms",
      },
      {
        name: "regulationId",
        label: "Regulation",
        type: "select",
        optionsSource: "regulations",
      },
      {
        name: "semesterId",
        label: "Semester",
        type: "select",
        optionsSource: "semesters",
      },
      { name: "isActive", label: "Status", type: "status" },
    ],
  },
  syllabusUnit: {
    key: "syllabusUnit",
    endpoint: "/api/v1/admin/academics/syllabus-units",
    entityLabel: "syllabus unit",
    pluralLabel: "syllabus units",
    canToggleStatus: false,
    searchPlaceholder: "Search unit title or description",
    columns: [
      { key: "unitNumber", label: "Unit number" },
      { key: "title", label: "Title" },
      {
        key: "subjectOfferingId",
        label: "Subject offering",
        format: (row) => {
          const subject = Array.isArray(row.subjectOffering?.subjects)
            ? row.subjectOffering.subjects[0]
            : row.subjectOffering?.subjects || row.subject_offerings?.subjects;
          if (subject?.subject_code) {
            return `${subject.subject_code} — ${subject.name}`;
          }
          return String(row.subjectOfferingId).slice(0, 8);
        },
      },
      { key: "description", label: "Description", format: (row) => row.description || "—" },
    ],
    fields: [
      {
        name: "subjectOfferingId",
        label: "Subject offering",
        type: "select",
        optionsSource: "subjectOfferings",
        required: true,
      },
      {
        name: "unitNumber",
        label: "Unit number",
        type: "number",
        required: true,
        min: 1,
      },
      { name: "title", label: "Unit title", type: "text", required: true },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        nullable: true,
      },
    ],
    filters: [
      {
        name: "subjectOfferingId",
        label: "Subject offering",
        type: "select",
        optionsSource: "subjectOfferings",
      },
    ],
  },
  topic: {
    key: "topic",
    endpoint: "/api/v1/admin/academics/topics",
    entityLabel: "topic",
    pluralLabel: "topics",
    canToggleStatus: false,
    searchPlaceholder: "Search topic title or summary",
    columns: [
      { key: "topicOrder", label: "Topic order" },
      { key: "title", label: "Title" },
      {
        key: "syllabusUnit",
        label: "Syllabus unit",
        format: (row) => formatUnit(row.syllabusUnit),
      },
      { key: "summary", label: "Summary", format: (row) => row.summary || "—" },
    ],
    fields: [
      {
        name: "syllabusUnitId",
        label: "Syllabus unit",
        type: "select",
        optionsSource: "syllabusUnits",
        required: true,
      },
      {
        name: "topicOrder",
        label: "Topic order",
        type: "number",
        required: true,
        min: 1,
      },
      { name: "title", label: "Topic title", type: "text", required: true },
      { name: "summary", label: "Summary", type: "textarea", nullable: true },
    ],
    filters: [
      {
        name: "syllabusUnitId",
        label: "Syllabus unit",
        type: "select",
        optionsSource: "syllabusUnits",
      },
    ],
  },
};

