import { describe, expect, it } from "vitest";
import {
  buildFacultyDashboardView,
  buildStudentDashboardView,
} from "@/lib/dashboard/dashboardView";

const STRUCTURE = {
  institutions: [{ id: "inst-1", code: "CMR", name: "Sample Engineering College" }],
  departments: [
    { id: "dept-cse", code: "CSE", name: "Computer Science and Engineering" },
    { id: "dept-ece", code: "ECE", name: "Electronics and Communication Engineering" },
  ],
  academicPrograms: [{ id: "prog-btech", code: "BTECH", name: "B.Tech" }],
  regulations: [{ id: "reg-r22", code: "R22", name: "Regulation 2022" }],
  academicYears: [{ id: "year-2", year_number: 2, label: "Second Year" }],
  semesters: [{ id: "sem-3", semester_number: 3, label: "Semester 3" }],
};

function studentContext(overrides = {}) {
  return {
    uid: "uid-student",
    email: "student@example.com",
    emailVerified: true,
    role: "student",
    profile: {
      id: "profile-student",
      email: "student@example.com",
      full_name: "Asha Kumar",
      account_status: "active",
    },
    studentProfile: {
      id: "student-1",
      institution_id: "inst-1",
      department_id: "dept-cse",
      academic_program_id: "prog-btech",
      regulation_id: "reg-r22",
      academic_year_id: "year-2",
      semester_id: "sem-3",
      roll_number: "22X51A0501",
    },
    facultyProfile: null,
    entitlement: null,
    ...overrides,
  };
}

function facultyContext(overrides = {}) {
  return {
    uid: "uid-faculty",
    email: "faculty@example.com",
    emailVerified: true,
    role: "faculty",
    profile: {
      id: "profile-faculty",
      email: "faculty@example.com",
      full_name: "Dr. Rao",
      account_status: "active",
    },
    studentProfile: null,
    facultyProfile: {
      id: "fac-1",
      institution_id: "inst-1",
      primary_department_id: "dept-cse",
      designation: "Assistant Professor",
      approval_status: "approved",
    },
    entitlement: null,
    ...overrides,
  };
}

describe("Phase 6 dashboard view models", () => {
  it("maps raw snake_case student placement into readable catalog labels", () => {
    const view = buildStudentDashboardView({
      context: studentContext(),
      structure: STRUCTURE,
    });

    expect(view.name).toBe("Asha Kumar");
    expect(view.email).toBe("student@example.com");
    expect(view.academicContext.available).toBe(true);
    expect(view.academicContext.configured).toBe(true);
    expect(view.academicContext.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: "Institution", value: "CMR — Sample Engineering College" }),
        expect.objectContaining({
          label: "Department",
          value: "CSE — Computer Science and Engineering",
        }),
        expect.objectContaining({ label: "Academic Programme", value: "BTECH — B.Tech" }),
        expect.objectContaining({ label: "Regulation", value: "R22 — Regulation 2022" }),
        expect.objectContaining({ label: "Academic Year", value: "Second Year" }),
        expect.objectContaining({ label: "Semester", value: "Semester 3" }),
      ])
    );
    expect(view.academicContext.notice).toBe("");
    expect(view.modules.every((module) => module.status === "Coming soon")).toBe(true);
  });

  it("shows an honest empty-catalog notice instead of inventing academic data", () => {
    const view = buildStudentDashboardView({
      context: studentContext(),
      structure: { ...STRUCTURE, institutions: [], departments: [], regulations: [] },
    });

    expect(view.academicContext.configured).toBe(false);
    expect(view.academicContext.notice).toMatch(/has not been configured yet/i);
    expect(view.access.label).toBe("No active access entitlement");
    expect(view.access.note).toMatch(/payments are not enabled yet/i);
  });

  it("does not expose raw ids or fabricated progress when catalog loading failed", () => {
    const view = buildStudentDashboardView({
      context: studentContext(),
      structure: null,
      structureError: true,
    });

    expect(view.academicContext.items.every((item) => item.value === "Catalog unavailable")).toBe(
      true
    );
    expect(view.academicContext.notice).toMatch(/could not be loaded/i);
    expect(JSON.stringify(view)).not.toContain("student-1");
    expect(view).not.toHaveProperty("cgpa");
    expect(view).not.toHaveProperty("attendance");
  });

  it("maps approved faculty context and only real assigned offerings", () => {
    const assignments = [
      {
        id: "assign-1",
        subject_offering_id: "off-1",
        student_group_scope: "CSE 2022 batch",
        can_view_student_progress: true,
        is_active: true,
      },
      {
        id: "assign-2",
        subject_offering_id: "off-missing",
        student_group_scope: null,
        can_view_student_progress: false,
        is_active: false,
      },
    ];
    const offerings = [
      {
        id: "off-1",
        is_active: true,
        subjects: { subject_code: "CS301", name: "Data Structures" },
        departments: { code: "CSE", name: "Computer Science and Engineering" },
        academic_programs: { code: "BTECH", name: "B.Tech" },
        regulations: { code: "R22", name: "Regulation 2022" },
        academic_years: { year_number: 2, label: "Second Year" },
        semesters: { semester_number: 3, label: "Semester 3" },
      },
    ];

    const view = buildFacultyDashboardView({
      context: facultyContext(),
      structure: STRUCTURE,
      assignments,
      offerings,
    });

    expect(view.name).toBe("Dr. Rao");
    expect(view.context.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: "Institution", value: "CMR — Sample Engineering College" }),
        expect.objectContaining({
          label: "Primary Department",
          value: "CSE — Computer Science and Engineering",
        }),
        expect.objectContaining({ label: "Designation", value: "Assistant Professor" }),
        expect.objectContaining({ label: "Approval Status", value: "Approved" }),
      ])
    );
    expect(view.assignedOfferings).toHaveLength(2);
    expect(view.assignedOfferings[0]).toMatchObject({
      subjectLabel: "CS301 — Data Structures",
      department: "CSE — Computer Science and Engineering",
      academicYear: "Second Year",
      semester: "Semester 3",
      studentGroupScope: "CSE 2022 batch",
      canViewStudentProgress: true,
      assignmentActive: true,
    });
    expect(view.assignedOfferings[1]).toMatchObject({
      subjectLabel: "Offering details unavailable",
      canViewStudentProgress: false,
      assignmentActive: false,
    });
    expect(view.assignmentNotice).toMatch(/not available in the active catalog/i);
    expect(view.modules.every((module) => module.status === "Coming soon")).toBe(true);
  });

  it("shows a helpful empty state when faculty has no assignments", () => {
    const view = buildFacultyDashboardView({
      context: facultyContext(),
      structure: STRUCTURE,
      assignments: [],
      offerings: [],
    });

    expect(view.assignedOfferings).toEqual([]);
    expect(view.assignmentNotice).toMatch(/no subject offerings are assigned/i);
  });

  it("handles faculty assignment load errors without fabricating offerings", () => {
    const view = buildFacultyDashboardView({
      context: facultyContext(),
      structure: null,
      structureError: true,
      assignments: [],
      offerings: [],
      assignmentsError: "load failed",
    });

    expect(view.assignedOfferings).toEqual([]);
    expect(view.assignmentNotice).toMatch(/could not be loaded right now/i);
    expect(view.context.notice).toMatch(/could not be loaded/i);
  });

  it("handles offering summary load errors while keeping stored assignment rows", () => {
    const view = buildFacultyDashboardView({
      context: facultyContext(),
      structure: STRUCTURE,
      assignments: [
        {
          id: "assign-1",
          subject_offering_id: "off-1",
          is_active: true,
        },
      ],
      offerings: [],
      offeringError: true,
    });

    expect(view.assignedOfferings).toHaveLength(1);
    expect(view.assignedOfferings[0].subjectLabel).toBe("Offering details unavailable");
    expect(view.assignmentNotice).toMatch(/could not be loaded from the active catalog/i);
  });
});
