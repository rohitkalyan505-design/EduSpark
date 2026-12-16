import { describe, expect, it } from "vitest";
import {
  handleCreateAcademicEntity,
  handleGetAcademicEntity,
  handleGetAcademicOptions,
  handleGetAcademicOverview,
  handleListAcademicEntity,
  handleUpdateAcademicEntity,
} from "@/server/http/academicAdminHandlers";
import { createFakeAuthDeps, jsonRequest, readJson } from "./helpers/fakeAuthDeps";
import { createFakeAcademicRepo } from "./helpers/fakeAcademicRepo";

const ADMIN_COOKIE = "session::token-admin";

function createAcademicDeps(seed) {
  const auth = createFakeAuthDeps(seed);
  const academicRepo = createFakeAcademicRepo(auth.state);
  return {
    ...auth,
    deps: { ...auth.deps, academicRepo },
  };
}

function adminRequest(url, options = {}) {
  return jsonRequest(url, {
    cookie: ADMIN_COOKIE,
    ...options,
  });
}

async function createEntity(deps, entity, path, body) {
  const response = await handleCreateAcademicEntity(
    adminRequest(`/api/v1/admin/academics/${path}`, { body }),
    entity,
    deps
  );
  const payload = await readJson(response);
  return { response, payload };
}

async function updateEntity(deps, entity, path, id, body) {
  const response = await handleUpdateAcademicEntity(
    adminRequest(`/api/v1/admin/academics/${path}/${id}`, {
      method: "PATCH",
      body,
    }),
    entity,
    id,
    deps
  );
  const payload = await readJson(response);
  return { response, payload };
}

async function createFullCatalog(deps) {
  const institution = await createEntity(deps, "institution", "institutions", {
    code: "TEST-INST",
    name: "Test Institute",
  });
  const department = await createEntity(deps, "department", "departments", {
    institutionId: institution.payload.data.item.id,
    code: "CSE",
    name: "Computer Science",
    displayOrder: 1,
  });
  const programme = await createEntity(deps, "academicProgram", "programmes", {
    institutionId: institution.payload.data.item.id,
    code: "BTECH",
    name: "B.Tech",
    durationYears: 4,
  });
  const regulation = await createEntity(deps, "regulation", "regulations", {
    institutionId: institution.payload.data.item.id,
    academicProgramId: programme.payload.data.item.id,
    code: "R24",
    name: "Regulation 2024",
    effectiveFromYear: 2024,
  });
  const year = await createEntity(deps, "academicYear", "academic-years", {
    academicProgramId: programme.payload.data.item.id,
    yearNumber: 1,
    label: "Year 1",
  });
  const semester = await createEntity(deps, "semester", "semesters", {
    academicYearId: year.payload.data.item.id,
    semesterNumber: 1,
    label: "Semester 1",
  });
  const subject = await createEntity(deps, "subject", "subjects", {
    institutionId: institution.payload.data.item.id,
    departmentId: department.payload.data.item.id,
    subjectCode: "CS101",
    name: "Programming",
    credits: 4,
  });
  const offering = await createEntity(deps, "subjectOffering", "subject-offerings", {
    departmentId: department.payload.data.item.id,
    academicProgramId: programme.payload.data.item.id,
    regulationId: regulation.payload.data.item.id,
    academicYearId: year.payload.data.item.id,
    semesterId: semester.payload.data.item.id,
    subjectId: subject.payload.data.item.id,
    isElective: false,
  });
  const unit = await createEntity(deps, "syllabusUnit", "syllabus-units", {
    subjectOfferingId: offering.payload.data.item.id,
    unitNumber: 1,
    title: "Unit One",
    description: "Test fixture description",
  });
  const topic = await createEntity(deps, "topic", "topics", {
    syllabusUnitId: unit.payload.data.item.id,
    topicOrder: 1,
    title: "Topic One",
    summary: "Test fixture summary",
  });

  return {
    institution: institution.payload.data.item,
    department: department.payload.data.item,
    programme: programme.payload.data.item,
    regulation: regulation.payload.data.item,
    year: year.payload.data.item,
    semester: semester.payload.data.item,
    subject: subject.payload.data.item,
    offering: offering.payload.data.item,
    unit: unit.payload.data.item,
    topic: topic.payload.data.item,
  };
}

describe("administrator authorization for academic catalog APIs", () => {
  it("rejects unauthenticated, student, faculty and suspended requests", async () => {
    const { deps } = createAcademicDeps();

    const unauthOverview = await handleGetAcademicOverview(
      jsonRequest("/api/v1/admin/academics/overview", { method: "GET" }),
      deps
    );
    expect(unauthOverview.status).toBe(401);

    for (const cookie of ["session::token-student", "session::token-faculty"]) {
      const list = await handleListAcademicEntity(
        jsonRequest("/api/v1/admin/academics/institutions", { method: "GET", cookie }),
        "institution",
        deps
      );
      expect(list.status).toBe(403);
      expect((await readJson(list)).error.code).toBe("FORBIDDEN_ROLE");

      const create = await handleCreateAcademicEntity(
        jsonRequest("/api/v1/admin/academics/institutions", {
          cookie,
          body: { code: "DENIED", name: "Denied" },
        }),
        "institution",
        deps
      );
      expect(create.status).toBe(403);

      const overview = await handleGetAcademicOverview(
        jsonRequest("/api/v1/admin/academics/overview", { method: "GET", cookie }),
        deps
      );
      expect(overview.status).toBe(403);
    }

    const suspended = await handleGetAcademicOverview(
      jsonRequest("/api/v1/admin/academics/overview", {
        method: "GET",
        cookie: "session::token-suspended",
      }),
      deps
    );
    expect(suspended.status).toBe(403);
    expect((await readJson(suspended)).error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("rejects detail and update calls without an administrator session", async () => {
    const { deps } = createAcademicDeps();
    const missingId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

    const detail = await handleGetAcademicEntity(
      jsonRequest(`/api/v1/admin/academics/institutions/${missingId}`, {
        method: "GET",
        cookie: "session::token-student",
      }),
      "institution",
      missingId,
      deps
    );
    expect(detail.status).toBe(403);

    const update = await handleUpdateAcademicEntity(
      jsonRequest(`/api/v1/admin/academics/institutions/${missingId}`, {
        method: "PATCH",
        cookie: "session::token-faculty",
        body: { name: "Denied" },
      }),
      "institution",
      missingId,
      deps
    );
    expect(update.status).toBe(403);
  });

  it("rejects client-supplied role or status fields even from an administrator", async () => {
    const { deps } = createAcademicDeps();
    const response = await handleCreateAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions", {
        body: { code: "FORGED", name: "Forged", role: "admin" },
      }),
      "institution",
      deps
    );
    expect(response.status).toBe(400);
    expect((await readJson(response)).error.code).toBe("VALIDATION_ERROR");
  });
});

describe("empty catalog and real overview counts", () => {
  it("reports an empty catalog without fabricated data", async () => {
    const { deps, state } = createAcademicDeps();

    const overview = await handleGetAcademicOverview(
      adminRequest("/api/v1/admin/academics/overview", { method: "GET" }),
      deps
    );
    expect(overview.status).toBe(200);
    const overviewBody = await readJson(overview);
    expect(overviewBody.data.configured).toBe(false);
    expect(overviewBody.data.counts.institutions).toEqual({ total: 0, active: 0 });

    const list = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions", { method: "GET" }),
      "institution",
      deps
    );
    expect(list.status).toBe(200);
    const listBody = await readJson(list);
    expect(listBody.data.items).toEqual([]);
    expect(listBody.meta).toEqual({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
    expect(state.auditLogs).toHaveLength(0);
  });

  it("updates overview counts from the repository after catalog writes", async () => {
    const { deps } = createAcademicDeps();
    await createFullCatalog(deps);

    const overview = await handleGetAcademicOverview(
      adminRequest("/api/v1/admin/academics/overview", { method: "GET" }),
      deps
    );
    const body = await readJson(overview);
    expect(body.data.configured).toBe(true);
    for (const key of [
      "institutions",
      "departments",
      "academicPrograms",
      "regulations",
      "academicYears",
      "semesters",
      "subjects",
      "subjectOfferings",
      "syllabusUnits",
      "topics",
    ]) {
      expect(body.data.counts[key].total, key).toBe(1);
    }
    expect(body.data.counts.institutions.active).toBe(1);
    expect(body.data.counts.academicYears.active).toBeNull();
  });
});

describe("academic catalog CRUD flow", () => {
  it("creates all ten entities in hierarchy order and returns joined details", async () => {
    const { deps, state } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    expect(catalog.department.institution).toEqual({
      code: "TEST-INST",
      name: "Test Institute",
    });
    expect(catalog.regulation.academicProgram).toEqual({
      code: "BTECH",
      name: "B.Tech",
    });
    expect(catalog.offering.subject).toEqual({ subjectCode: "CS101", name: "Programming" });
    expect(catalog.offering.semester).toEqual({ semesterNumber: 1, label: "Semester 1" });
    expect(catalog.topic.syllabusUnit.unitNumber).toBe(1);

    const detail = await handleGetAcademicEntity(
      adminRequest(`/api/v1/admin/academics/subject-offerings/${catalog.offering.id}`, {
        method: "GET",
      }),
      "subjectOffering",
      catalog.offering.id,
      deps
    );
    expect(detail.status).toBe(200);
    expect((await readJson(detail)).data.item.id).toBe(catalog.offering.id);

    const actions = state.auditLogs.map((entry) => entry.action);
    expect(actions).toContain("academic.institutions.created");
    expect(actions).toContain("academic.topics.created");
    expect(actions).toHaveLength(10);
  });

  it("updates each entity, validates merged relationships and records audit actions", async () => {
    const { deps, state } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    const updates = [
      ["institution", "institutions", catalog.institution.id, { name: "Test Institute Updated" }],
      ["department", "departments", catalog.department.id, { displayOrder: 2 }],
      ["academicProgram", "programmes", catalog.programme.id, { durationYears: 5 }],
      ["regulation", "regulations", catalog.regulation.id, { effectiveFromYear: 2025 }],
      ["academicYear", "academic-years", catalog.year.id, { label: "Year 1 Updated" }],
      ["semester", "semesters", catalog.semester.id, { label: "Semester 1 Updated" }],
      ["subject", "subjects", catalog.subject.id, { credits: 4.5 }],
      ["subjectOffering", "subject-offerings", catalog.offering.id, { isElective: true }],
      ["syllabusUnit", "syllabus-units", catalog.unit.id, { description: "Updated description" }],
      ["topic", "topics", catalog.topic.id, { summary: "Updated summary" }],
    ];

    for (const [entity, path, id, body] of updates) {
      const { response, payload } = await updateEntity(deps, entity, path, id, body);
      expect(response.status, `${entity} update`).toBe(200);
      expect(payload.success).toBe(true);
    }

    expect(state.auditLogs.filter((entry) => entry.action.endsWith(".updated"))).toHaveLength(10);
    expect(state.auditLogs.some((entry) => entry.action === "academic.subjects.updated")).toBe(
      true
    );
  });

  it("supports activation status changes, duplicates, missing records and invalid ids", async () => {
    const { deps, state } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    const deactivate = await updateEntity(
      deps,
      "department",
      "departments",
      catalog.department.id,
      { isActive: false }
    );
    expect(deactivate.response.status).toBe(200);
    expect(deactivate.payload.data.item.isActive).toBe(false);
    const statusLog = state.auditLogs.find(
      (entry) => entry.action === "academic.departments.status_changed"
    );
    expect(statusLog).toBeTruthy();
    expect(statusLog.metadata.isActive).toBe(false);

    const duplicate = await createEntity(deps, "institution", "institutions", {
      code: "TEST-INST",
      name: "Duplicate Code",
    });
    expect(duplicate.response.status).toBe(409);
    expect(duplicate.payload.error.code).toBe("DUPLICATE_RECORD");

    const missing = await handleGetAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", {
        method: "GET",
      }),
      "institution",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      deps
    );
    expect(missing.status).toBe(404);

    const invalidId = await handleGetAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions/not-a-uuid", {
        method: "GET",
      }),
      "institution",
      "not-a-uuid",
      deps
    );
    expect(invalidId.status).toBe(400);
  });

  it("supports pagination, search and filters without dumping all rows", async () => {
    const { deps } = createAcademicDeps();
    await createFullCatalog(deps);
    await createEntity(deps, "institution", "institutions", {
      code: "A-INST",
      name: "Alpha Institute",
      isActive: false,
    });

    const pageOne = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions?page=1&pageSize=1", {
        method: "GET",
      }),
      "institution",
      deps
    );
    const pageOneBody = await readJson(pageOne);
    expect(pageOneBody.meta).toEqual({ page: 1, pageSize: 1, total: 2, totalPages: 2 });
    expect(pageOneBody.data.items).toHaveLength(1);

    const pageTwo = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions?page=2&pageSize=1", {
        method: "GET",
      }),
      "institution",
      deps
    );
    expect((await readJson(pageTwo)).data.items).toHaveLength(1);

    const search = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions?q=Alpha", { method: "GET" }),
      "institution",
      deps
    );
    const searchBody = await readJson(search);
    expect(searchBody.data.items).toHaveLength(1);
    expect(searchBody.data.items[0].code).toBe("A-INST");

    const inactive = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/institutions?isActive=false", {
        method: "GET",
      }),
      "institution",
      deps
    );
    const inactiveBody = await readJson(inactive);
    expect(inactiveBody.data.items).toHaveLength(1);
    expect(inactiveBody.data.items[0].isActive).toBe(false);

    const offeringSearch = await handleListAcademicEntity(
      adminRequest("/api/v1/admin/academics/subject-offerings?q=CS101", {
        method: "GET",
      }),
      "subjectOffering",
      deps
    );
    expect((await readJson(offeringSearch)).data.items).toHaveLength(1);
  });

  it("returns relation options for administrator forms", async () => {
    const { deps } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    const response = await handleGetAcademicOptions(
      adminRequest("/api/v1/admin/academics/options", { method: "GET" }),
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.institutions[0].id).toBe(catalog.institution.id);
    expect(body.data.subjectOfferings[0].subjectCode).toBe("CS101");
    expect(body.data.syllabusUnits[0].title).toBe("Unit One");
  });
});

describe("academic relationship integrity", () => {
  it("rejects missing referenced records", async () => {
    const { deps } = createAcademicDeps();
    const missingId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

    const department = await createEntity(deps, "department", "departments", {
      institutionId: missingId,
      code: "CSE",
      name: "Computer Science",
    });
    expect(department.response.status).toBe(400);
    expect(department.payload.error.code).toBe("INVALID_REFERENCE");

    const unit = await createEntity(deps, "syllabusUnit", "syllabus-units", {
      subjectOfferingId: missingId,
      unitNumber: 1,
      title: "Unit One",
    });
    expect(unit.response.status).toBe(400);
  });

  it("rejects mismatched year, semester and programme relations", async () => {
    const { deps } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    const shortProgramme = await createEntity(deps, "academicProgram", "programmes", {
      institutionId: catalog.institution.id,
      code: "DIP",
      name: "Diploma",
      durationYears: 2,
    });
    expect(shortProgramme.response.status).toBe(201);

    const yearTooHigh = await createEntity(deps, "academicYear", "academic-years", {
      academicProgramId: shortProgramme.payload.data.item.id,
      yearNumber: 3,
      label: "Year 3",
    });
    expect(yearTooHigh.response.status).toBe(400);
    expect(yearTooHigh.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const badSemester = await createEntity(deps, "semester", "semesters", {
      academicYearId: catalog.year.id,
      semesterNumber: 3,
      label: "Semester 3",
    });
    expect(badSemester.response.status).toBe(400);
    expect(badSemester.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const goodSecondSemester = await createEntity(deps, "semester", "semesters", {
      academicYearId: catalog.year.id,
      semesterNumber: 2,
      label: "Semester 2",
    });
    expect(goodSecondSemester.response.status).toBe(201);

    const duplicateSemester = await createEntity(deps, "semester", "semesters", {
      academicYearId: catalog.year.id,
      semesterNumber: 2,
      label: "Duplicate Semester 2",
    });
    expect(duplicateSemester.response.status).toBe(409);
  });

  it("rejects cross-institution and incompatible subject offering relationships", async () => {
    const { deps } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);

    const otherInstitution = await createEntity(deps, "institution", "institutions", {
      code: "OTHER-INST",
      name: "Other Institute",
    });
    const otherId = otherInstitution.payload.data.item.id;

    const otherDepartment = await createEntity(deps, "department", "departments", {
      institutionId: otherId,
      code: "ECE",
      name: "Electronics",
    });
    const otherProgramme = await createEntity(deps, "academicProgram", "programmes", {
      institutionId: otherId,
      code: "BTECH",
      name: "B.Tech",
      durationYears: 4,
    });
    const otherRegulation = await createEntity(deps, "regulation", "regulations", {
      institutionId: otherId,
      academicProgramId: otherProgramme.payload.data.item.id,
      code: "R24",
      name: "Regulation 2024",
      effectiveFromYear: 2024,
    });
    const otherSubject = await createEntity(deps, "subject", "subjects", {
      institutionId: otherId,
      departmentId: otherDepartment.payload.data.item.id,
      subjectCode: "EC101",
      name: "Circuits",
    });

    const crossRegulation = await createEntity(deps, "regulation", "regulations", {
      institutionId: otherId,
      academicProgramId: catalog.programme.id,
      code: "R25",
      name: "Cross Institution Regulation",
      effectiveFromYear: 2025,
    });
    expect(crossRegulation.response.status).toBe(400);
    expect(crossRegulation.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const crossSubject = await createEntity(deps, "subject", "subjects", {
      institutionId: otherId,
      departmentId: catalog.department.id,
      subjectCode: "EC102",
      name: "Cross Department",
    });
    expect(crossSubject.response.status).toBe(400);

    const crossOfferingProgramme = await createEntity(
      deps,
      "subjectOffering",
      "subject-offerings",
      {
        departmentId: catalog.department.id,
        academicProgramId: otherProgramme.payload.data.item.id,
        regulationId: catalog.regulation.id,
        academicYearId: catalog.year.id,
        semesterId: catalog.semester.id,
        subjectId: catalog.subject.id,
      }
    );
    expect(crossOfferingProgramme.response.status).toBe(400);
    expect(crossOfferingProgramme.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const crossOfferingSubject = await createEntity(
      deps,
      "subjectOffering",
      "subject-offerings",
      {
        departmentId: catalog.department.id,
        academicProgramId: catalog.programme.id,
        regulationId: catalog.regulation.id,
        academicYearId: catalog.year.id,
        semesterId: catalog.semester.id,
        subjectId: otherSubject.payload.data.item.id,
      }
    );
    expect(crossOfferingSubject.response.status).toBe(400);
    expect(crossOfferingSubject.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const crossRegulationId = await createEntity(
      deps,
      "subjectOffering",
      "subject-offerings",
      {
        departmentId: otherDepartment.payload.data.item.id,
        academicProgramId: otherProgramme.payload.data.item.id,
        regulationId: catalog.regulation.id,
        academicYearId: catalog.year.id,
        semesterId: catalog.semester.id,
        subjectId: catalog.subject.id,
      }
    );
    expect(crossRegulationId.response.status).toBe(400);
    expect(crossRegulationId.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");

    const duplicateOffering = await createEntity(
      deps,
      "subjectOffering",
      "subject-offerings",
      {
        departmentId: catalog.department.id,
        academicProgramId: catalog.programme.id,
        regulationId: catalog.regulation.id,
        academicYearId: catalog.year.id,
        semesterId: catalog.semester.id,
        subjectId: catalog.subject.id,
      }
    );
    expect(duplicateOffering.response.status).toBe(409);
    expect(duplicateOffering.payload.error.code).toBe("DUPLICATE_RECORD");

    const recheck = await updateEntity(
      deps,
      "regulation",
      "regulations",
      catalog.regulation.id,
      { institutionId: otherId }
    );
    expect(recheck.response.status).toBe(400);
    expect(recheck.payload.error.code).toBe("INVALID_ACADEMIC_RELATIONSHIP");
  });

  it("writes audit records with actor, action, target and safe metadata only", async () => {
    const { deps, state } = createAcademicDeps();
    const catalog = await createFullCatalog(deps);
    await updateEntity(deps, "institution", "institutions", catalog.institution.id, {
      name: "Audited Institute",
    });

    expect(state.auditLogs.length).toBeGreaterThanOrEqual(11);
    for (const log of state.auditLogs) {
      expect(log.actorProfileId).toBe("profile-admin");
      expect(log.actor_role).toBe("admin");
      expect(log.action).toMatch(/^academic\./);
      expect(log.targetTable).toBeTruthy();
      expect(log.targetId).toBeTruthy();
      expect(log.metadata).toBeTypeOf("object");
      const serialized = JSON.stringify(log);
      expect(serialized).not.toMatch(/token|secret|private key|password/i);
    }
  });
});
