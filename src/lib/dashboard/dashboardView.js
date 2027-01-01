const STUDENT_MODULES = [
  {
    key: "library",
    title: "Examination Preparation Library",
    status: "Coming soon",
    description:
      "Find authorized question papers, important questions, explanations and topic practice by subject and unit.",
  },
  {
    key: "early-support",
    title: "Academic Early-Support",
    status: "Coming soon",
    description:
      "See topic-level signals for repeated mistakes, revision needs and progress trends.",
  },
  {
    key: "planner",
    title: "Study Planner",
    status: "Coming soon",
    description:
      "Build an editable study timetable around exam dates, available hours and weak topics.",
  },
  {
    key: "progress",
    title: "Learning Progress",
    status: "Coming soon",
    description:
      "Track improvement across practice attempts and reassessments over time.",
  },
];

const FACULTY_MODULES = [
  {
    key: "resources",
    title: "Academic Resource Management",
    status: "Coming soon",
    description:
      "Upload and manage authorized study resources for assigned subject offerings.",
  },
  {
    key: "questions",
    title: "Question Paper & Important Questions",
    status: "Coming soon",
    description:
      "Curate question papers and important-question collections for assigned subjects.",
  },
  {
    key: "assessments",
    title: "Practice Assessments",
    status: "Coming soon",
    description:
      "Create practice questions and assessments for administrator review.",
  },
  {
    key: "progress",
    title: "Authorized Student Progress",
    status: "Coming soon",
    description:
      "View progress only for assigned subjects where student-progress access is enabled.",
  },
];

function first(value) {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

function findById(rows, id) {
  if (!id || !Array.isArray(rows)) return null;
  return rows.find((row) => row && row.id === id) || null;
}

function formatCodeName(row) {
  if (!row) return null;
  if (row.code && row.name) return `${row.code} — ${row.name}`;
  return row.name || row.code || null;
}

function formatAcademicYear(row) {
  if (!row) return null;
  return row.label || (row.year_number ? `Year ${row.year_number}` : null);
}

function formatSemester(row) {
  if (!row) return null;
  return row.label || (row.semester_number ? `Semester ${row.semester_number}` : null);
}

function studentProfileValue(student, snakeKey, camelKey) {
  return student?.[snakeKey] ?? student?.[camelKey] ?? null;
}

function facultyProfileValue(faculty, snakeKey, camelKey) {
  return faculty?.[snakeKey] ?? faculty?.[camelKey] ?? null;
}

function isStructureUsable(structure) {
  return Boolean(
    structure &&
      Array.isArray(structure.institutions) &&
      Array.isArray(structure.departments) &&
      Array.isArray(structure.academicPrograms) &&
      Array.isArray(structure.regulations) &&
      Array.isArray(structure.academicYears) &&
      Array.isArray(structure.semesters)
  );
}

function hasCatalogRows(structure) {
  return Boolean(
    structure &&
      [
        structure.institutions,
        structure.departments,
        structure.academicPrograms,
        structure.regulations,
        structure.academicYears,
        structure.semesters,
      ].some((rows) => Array.isArray(rows) && rows.length > 0)
  );
}

/**
 * Builds the trusted student academic context display from profile ids and
 * the active academic structure. Missing values are never invented.
 * @param {any} context
 * @param {any} structure
 * @param {boolean} structureError
 */
export function buildStudentAcademicContext(context, structure, structureError = false) {
  const student = context?.studentProfile;
  if (!student) {
    return {
      available: false,
      configured: false,
      items: [],
      notice: "No student academic profile is available yet.",
    };
  }

  const usable = !structureError && isStructureUsable(structure);
  const institutionId = studentProfileValue(student, "institution_id", "institutionId");
  const departmentId = studentProfileValue(student, "department_id", "departmentId");
  const programId = studentProfileValue(
    student,
    "academic_program_id",
    "academicProgramId"
  );
  const regulationId = studentProfileValue(student, "regulation_id", "regulationId");
  const yearId = studentProfileValue(student, "academic_year_id", "academicYearId");
  const semesterId = studentProfileValue(student, "semester_id", "semesterId");

  const institution = usable ? findById(structure.institutions, institutionId) : null;
  const department = usable ? findById(structure.departments, departmentId) : null;
  const programme = usable ? findById(structure.academicPrograms, programId) : null;
  const regulation = usable ? findById(structure.regulations, regulationId) : null;
  const year = usable ? findById(structure.academicYears, yearId) : null;
  const semester = usable ? findById(structure.semesters, semesterId) : null;

  const unavailableLabel = "Not found in active catalog";
  const items = [
    {
      key: "institution",
      label: "Institution",
      value: usable ? formatCodeName(institution) || unavailableLabel : "Catalog unavailable",
    },
    {
      key: "department",
      label: "Department",
      value: usable ? formatCodeName(department) || unavailableLabel : "Catalog unavailable",
    },
    {
      key: "programme",
      label: "Academic Programme",
      value: usable ? formatCodeName(programme) || unavailableLabel : "Catalog unavailable",
    },
    {
      key: "regulation",
      label: "Regulation",
      value: usable
        ? regulationId
          ? formatCodeName(regulation) || unavailableLabel
          : "Not configured yet"
        : "Catalog unavailable",
    },
    {
      key: "year",
      label: "Academic Year",
      value: usable ? formatAcademicYear(year) || unavailableLabel : "Catalog unavailable",
    },
    {
      key: "semester",
      label: "Semester",
      value: usable ? formatSemester(semester) || unavailableLabel : "Catalog unavailable",
    },
  ];

  let notice = "";
  if (structureError) {
    notice = "Academic catalog details could not be loaded right now. Your saved placement is still active.";
  } else if (!usable || !hasCatalogRows(structure) || structure.institutions.length === 0) {
    notice =
      "The academic catalog has not been configured yet. Ask an administrator to add the institution, departments, programmes, regulations, years and semesters.";
  } else if (!institution) {
    notice =
      "Your saved institution is not in the active catalog. Ask an administrator to review the academic structure.";
  }

  return {
    available: true,
    configured: Boolean(institution),
    items,
    notice,
  };
}

/**
 * Builds the trusted faculty profile context display from the faculty profile
 * and active academic structure.
 * @param {any} context
 * @param {any} structure
 * @param {boolean} structureError
 */
export function buildFacultyContext(context, structure, structureError = false) {
  const faculty = context?.facultyProfile;
  if (!faculty) {
    return {
      available: false,
      configured: false,
      items: [],
      notice: "No approved faculty profile is available.",
    };
  }

  const usable = !structureError && isStructureUsable(structure);
  const institutionId = facultyProfileValue(faculty, "institution_id", "institutionId");
  const departmentId = facultyProfileValue(
    faculty,
    "primary_department_id",
    "primaryDepartmentId"
  );
  const institution = usable ? findById(structure.institutions, institutionId) : null;
  const department = usable ? findById(structure.departments, departmentId) : null;
  const approvalStatus =
    facultyProfileValue(faculty, "approval_status", "approvalStatus") || null;

  const items = [
    {
      key: "institution",
      label: "Institution",
      value: usable
        ? formatCodeName(institution) || "Not found in active catalog"
        : "Catalog unavailable",
    },
    {
      key: "department",
      label: "Primary Department",
      value: usable
        ? formatCodeName(department) || "Not found in active catalog"
        : "Catalog unavailable",
    },
    {
      key: "designation",
      label: "Designation",
      value: facultyProfileValue(faculty, "designation", "designation") || "Not set",
    },
    {
      key: "approval",
      label: "Approval Status",
      value: approvalStatus === "approved" ? "Approved" : "Not approved",
    },
  ];

  const notice =
    structureError || !usable
      ? "Academic catalog labels could not be loaded right now. Your faculty assignment data is still available separately."
      : "";

  return {
    available: true,
    configured: Boolean(institution || department),
    items,
    notice,
  };
}

/**
 * Builds the student dashboard view model using only trusted context data.
 * @param {{ context: any, structure?: any, structureError?: boolean }} params
 */
export function buildStudentDashboardView({ context, structure, structureError = false }) {
  const academicContext = buildStudentAcademicContext(
    context,
    structure,
    structureError
  );
  const entitlement = context?.entitlement || null;
  const status = entitlement?.entitlement_status || entitlement?.status || null;
  const fullName = context?.profile?.full_name || context?.profile?.fullName || "Student";

  return {
    name: fullName,
    email: context?.profile?.email || context?.email || "",
    academicContext,
    access: {
      active: Boolean(entitlement),
      status,
      label: entitlement
        ? status === "active"
          ? "Active access entitlement"
          : `Entitlement status: ${status || "unknown"}`
        : "No active access entitlement",
      note: "Online payments are not enabled yet. The proposed one-time plan is not collected in this build.",
    },
    modules: STUDENT_MODULES.map((item) => ({ ...item })),
  };
}

function normalizeOfferingSummary(raw) {
  if (!raw) return null;
  const subject = first(raw.subjects);
  const department = first(raw.departments);
  const programme = first(raw.academic_programs);
  const regulation = first(raw.regulations);
  const year = first(raw.academic_years);
  const semester = first(raw.semesters);

  return {
    id: raw.id,
    subjectCode: subject?.subject_code || raw.subjectCode || null,
    subjectName: subject?.name || raw.subjectName || null,
    department: department ? formatCodeName(department) : raw.department || null,
    programme: programme ? formatCodeName(programme) : raw.programme || null,
    regulation: regulation ? formatCodeName(regulation) : raw.regulation || null,
    academicYear: year ? formatAcademicYear(year) : raw.academicYear || null,
    semester: semester ? formatSemester(semester) : raw.semester || null,
    isActive: raw.is_active === true || raw.isActive === true,
  };
}

/**
 * Builds the faculty dashboard view model. Assigned offerings are shown only
 * from real assignment rows and matching offering summaries.
 * @param {{ context: any, structure?: any, structureError?: boolean, assignments?: any[], offerings?: any[], assignmentsError?: string, offeringError?: boolean }} params
 */
export function buildFacultyDashboardView({
  context,
  structure,
  structureError = false,
  assignments = [],
  offerings = [],
  assignmentsError = "",
  offeringError = false,
}) {
  const contextView = buildFacultyContext(context, structure, structureError);
  const offeringMap = new Map();
  for (const raw of offerings || []) {
    const offering = normalizeOfferingSummary(raw);
    if (offering?.id) offeringMap.set(offering.id, offering);
  }

  const assignedOfferings = (assignments || []).map((assignment) => {
    const offeringId = assignment.subject_offering_id || assignment.subjectOfferingId || null;
    const offering = offeringId ? offeringMap.get(offeringId) : null;
    let subjectLabel = "Offering details unavailable";
    if (offering?.subjectCode && offering?.subjectName) {
      subjectLabel = `${offering.subjectCode} — ${offering.subjectName}`;
    } else if (offering?.subjectName) {
      subjectLabel = offering.subjectName;
    } else if (offering?.subjectCode) {
      subjectLabel = offering.subjectCode;
    }

    return {
      assignmentId: assignment.id || null,
      offeringId,
      subjectLabel,
      subjectCode: offering?.subjectCode || null,
      subjectName: offering?.subjectName || null,
      department: offering?.department || null,
      programme: offering?.programme || null,
      regulation: offering?.regulation || null,
      academicYear: offering?.academicYear || null,
      semester: offering?.semester || null,
      offeringActive: offering?.isActive === true,
      studentGroupScope: assignment.student_group_scope || assignment.studentGroupScope || null,
      canViewStudentProgress:
        assignment.can_view_student_progress === true ||
        assignment.canViewStudentProgress === true,
      assignmentActive: assignment.is_active === true || assignment.isActive === true,
    };
  });

  let assignmentNotice = "";
  if (assignmentsError) {
    assignmentNotice =
      "Assigned subjects could not be loaded right now. Please try again later.";
  } else if (assignedOfferings.length === 0) {
    assignmentNotice =
      "No individual subject assignments are set yet. This is optional — as an approved faculty member, you can upload resources for any active subject offering in your approved department across all B.Tech years and semesters.";
  } else if (offeringError) {
    assignmentNotice =
      "Assigned subject details could not be loaded from the active catalog. Only stored assignment records are shown.";
  } else if (assignedOfferings.some((item) => !item.subjectCode && !item.subjectName)) {
    assignmentNotice =
      "Some assigned offering details are not available in the active catalog. Only stored assignment records are shown.";
  }

  const fullName = context?.profile?.full_name || context?.profile?.fullName || "Faculty member";

  return {
    name: fullName,
    email: context?.profile?.email || context?.email || "",
    context: contextView,
    assignedOfferings,
    assignmentNotice,
    modules: FACULTY_MODULES.map((item) => ({ ...item })),
  };
}

