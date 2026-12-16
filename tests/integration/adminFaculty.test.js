import { describe, expect, it } from "vitest";
import {
  handleCreateFacultyAssignment,
  handleFacultyRequest,
  handleGetMe,
  handleListFacultyAssignments,
  handleListFacultyRequests,
  handleReviewFacultyRequest,
} from "@/server/http/authHandlers";
import { createFakeAuthDeps, jsonRequest, readJson } from "./helpers/fakeAuthDeps";

const ACADEMIC_IDS = {
  institutionId: "11111111-1111-4111-8111-111111111111",
  departmentId: "22222222-2222-4222-8222-222222222222",
};
const OFFERING_ONE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OFFERING_TWO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

async function createRequestAsNewUser(deps) {
  const response = await handleFacultyRequest(
    jsonRequest("/api/v1/auth/faculty-request", {
      token: "token-new-user",
      body: {
        fullName: "New Faculty",
        email: "new@example.com",
        ...ACADEMIC_IDS,
        designation: "Lecturer",
      },
    }),
    deps
  );
  expect(response.status).toBe(200);
  return (await readJson(response)).data.request.id;
}

describe("administrator faculty request approval and rejection", () => {
  it("requires an administrator role to list and review requests", async () => {
    const { deps } = createFakeAuthDeps();
    const requestId = await createRequestAsNewUser(deps);

    const unauth = await handleListFacultyRequests(
      jsonRequest("/api/v1/admin/faculty-requests", { method: "GET" }),
      deps
    );
    expect(unauth.status).toBe(401);

    const studentList = await handleListFacultyRequests(
      jsonRequest("/api/v1/admin/faculty-requests", {
        method: "GET",
        cookie: "session::token-student",
      }),
      deps
    );
    expect(studentList.status).toBe(403);
    expect((await readJson(studentList)).error.code).toBe("FORBIDDEN_ROLE");

    const studentReview = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-student",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(studentReview.status).toBe(403);

    const facultyReview = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-faculty",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(facultyReview.status).toBe(403);

    const adminList = await handleListFacultyRequests(
      jsonRequest("/api/v1/admin/faculty-requests?status=pending", {
        method: "GET",
        cookie: "session::token-admin",
      }),
      deps
    );
    expect(adminList.status).toBe(200);
    const listBody = await readJson(adminList);
    expect(listBody.data.requests).toHaveLength(1);
    expect(listBody.data.requests[0].email).toBe("new@example.com");
    expect(listBody.data.requests[0].status).toBe("pending");
  });

  it("approves a request, grants only the faculty role and records audit/notification", async () => {
    const { deps, state } = createFakeAuthDeps();
    const requestId = await createRequestAsNewUser(deps);

    const response = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body.data.request.status).toBe("approved");

    const me = await handleGetMe(
      jsonRequest("/api/v1/auth/me", { method: "GET", token: "token-new-user" }),
      deps
    );
    expect(me.status).toBe(200);
    const meBody = await readJson(me);
    expect(meBody.data.user.role).toBe("faculty");
    expect(meBody.data.user.facultyProfile.approvalStatus).toBe("approved");

    expect(state.auditLogs.some((log) => log.action === "faculty_request_approved")).toBe(true);
    expect(state.notifications.some((note) => note.category === "approval")).toBe(true);

    const repeat = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(repeat.status).toBe(409);
    expect((await readJson(repeat)).error.code).toBe("REQUEST_ALREADY_REVIEWED");
  });

  it("blocks approval when the linked profile is suspended", async () => {
    const { deps } = createFakeAuthDeps();
    const publicRequest = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        body: {
          fullName: "Suspended Applicant",
          email: "suspended@example.com",
          ...ACADEMIC_IDS,
        },
      }),
      deps
    );
    expect(publicRequest.status).toBe(200);
    const requestId = (await readJson(publicRequest)).data.request.id;

    const response = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(response.status).toBe(409);
    expect((await readJson(response)).error.code).toBe("ACCOUNT_INACTIVE");
  });

  it("requires a reason to reject and blocks approval without a linked account", async () => {
    const { deps } = createFakeAuthDeps();
    const publicRequest = await handleFacultyRequest(
      jsonRequest("/api/v1/auth/faculty-request", {
        body: {
          fullName: "Public Applicant",
          email: "public@example.com",
          ...ACADEMIC_IDS,
        },
      }),
      deps
    );
    expect(publicRequest.status).toBe(200);
    const requestId = (await readJson(publicRequest)).data.request.id;

    const approvePublic = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "approve" },
      }),
      requestId,
      deps
    );
    expect(approvePublic.status).toBe(409);
    expect((await readJson(approvePublic)).error.code).toBe("FACULTY_ACCOUNT_REQUIRED");

    const rejectWithoutReason = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "reject" },
      }),
      requestId,
      deps
    );
    expect(rejectWithoutReason.status).toBe(400);
    expect((await readJson(rejectWithoutReason)).error.code).toBe("VALIDATION_ERROR");

    const reject = await handleReviewFacultyRequest(
      jsonRequest(`/api/v1/admin/faculty-requests/${requestId}`, {
        method: "PATCH",
        cookie: "session::token-admin",
        body: { decision: "reject", rejectionReason: "Not a current faculty member." },
      }),
      requestId,
      deps
    );
    expect(reject.status).toBe(200);
    expect((await readJson(reject)).data.request.status).toBe("rejected");
  });
});

describe("faculty assignment authorization", () => {
  it("allows admin assignment creation and restricts listing to approved faculty", async () => {
    const { deps, state } = createFakeAuthDeps();
    const facultyProfile = [...state.facultyProfiles.values()].find(
      (row) => row.profile_id === "profile-faculty"
    );

    const unauth = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        body: {
          facultyProfileId: facultyProfile.id,
          subjectOfferingId: OFFERING_ONE,
        },
      }),
      deps
    );
    expect(unauth.status).toBe(401);

    const studentAttempt = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-student",
        body: {
          facultyProfileId: facultyProfile.id,
          subjectOfferingId: OFFERING_ONE,
          canViewStudentProgress: true,
        },
      }),
      deps
    );
    expect(studentAttempt.status).toBe(403);

    const created = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-admin",
        body: {
          facultyProfileId: facultyProfile.id,
          subjectOfferingId: OFFERING_ONE,
          studentGroupScope: "CSE-A",
          canViewStudentProgress: true,
        },
      }),
      deps
    );
    expect(created.status).toBe(200);
    const createdBody = await readJson(created);
    expect(createdBody.data.assignment.subjectOfferingId).toBe(OFFERING_ONE);
    expect(createdBody.data.assignment.canViewStudentProgress).toBe(true);

    const duplicate = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-admin",
        body: {
          facultyProfileId: facultyProfile.id,
          subjectOfferingId: OFFERING_ONE,
        },
      }),
      deps
    );
    expect(duplicate.status).toBe(409);
    expect((await readJson(duplicate)).error.code).toBe("ASSIGNMENT_EXISTS");

    const assignedOnly = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-admin",
        body: {
          facultyProfileId: facultyProfile.id,
          subjectOfferingId: OFFERING_TWO,
        },
      }),
      deps
    );
    expect(assignedOnly.status).toBe(200);

    const facultyList = await handleListFacultyAssignments(
      jsonRequest("/api/v1/faculty/assignments", {
        method: "GET",
        cookie: "session::token-faculty",
      }),
      deps
    );
    expect(facultyList.status).toBe(200);
    const facultyBody = await readJson(facultyList);
    expect(facultyBody.data.assignments).toHaveLength(2);
    expect(
      facultyBody.data.assignments.every(
        (row) => row.subjectOfferingId === OFFERING_ONE || row.subjectOfferingId === OFFERING_TWO
      )
    ).toBe(true);

    const pendingFaculty = await handleListFacultyAssignments(
      jsonRequest("/api/v1/faculty/assignments", {
        method: "GET",
        cookie: "session::token-pending-faculty",
      }),
      deps
    );
    expect(pendingFaculty.status).toBe(403);
    expect((await readJson(pendingFaculty)).error.code).toBe("FACULTY_NOT_APPROVED");

    const rejectedFaculty = await handleListFacultyAssignments(
      jsonRequest("/api/v1/faculty/assignments", {
        method: "GET",
        cookie: "session::token-rejected-faculty",
      }),
      deps
    );
    expect(rejectedFaculty.status).toBe(403);

    const studentList = await handleListFacultyAssignments(
      jsonRequest("/api/v1/faculty/assignments", {
        method: "GET",
        cookie: "session::token-student",
      }),
      deps
    );
    expect(studentList.status).toBe(403);
  });

  it("rejects assignments for unapproved or missing faculty profiles", async () => {
    const { deps, state } = createFakeAuthDeps();
    const pendingProfile = [...state.facultyProfiles.values()].find(
      (row) => row.profile_id === "profile-pending-faculty"
    );

    const pending = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-admin",
        body: {
          facultyProfileId: pendingProfile.id,
          subjectOfferingId: OFFERING_ONE,
        },
      }),
      deps
    );
    expect(pending.status).toBe(403);
    expect((await readJson(pending)).error.code).toBe("FACULTY_NOT_APPROVED");

    const missing = await handleCreateFacultyAssignment(
      jsonRequest("/api/v1/admin/faculty-assignments", {
        cookie: "session::token-admin",
        body: {
          facultyProfileId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          subjectOfferingId: OFFERING_ONE,
        },
      }),
      deps
    );
    expect(missing.status).toBe(404);
  });
});
