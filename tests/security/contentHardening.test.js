import { describe, expect, it, vi } from "vitest";
import {
  handleGetResource,
  handleListResources,
  handleSubmitResource,
} from "@/server/http/contentHandlers";
import {
  getMissingSubjectRequestAttachmentUrlService,
  getSignedResourceUrlService,
  submitMissingSubjectRequestService,
  submitResourceService,
  updateMissingSubjectRequestStatusService,
} from "@/server/services/contentService";

describe("content handler & service security hardening", () => {
  it("returns 404 PROFILE_REQUIRED instead of 500 when ?mine=true is requested without a profile", async () => {
    const deps = {
      auth: {
        verifyIdToken: vi.fn(async () => ({
          uid: "u-no-profile",
          email: "newuser@example.com",
          email_verified: true,
        })),
      },
      repo: {
        findProfileByFirebaseUid: vi.fn(async () => null),
        findLatestFacultyRequest: vi.fn(async () => null),
      },
      contentRepo: {
        listResources: vi.fn(async () => []),
      },
    };

    const req = new Request("http://127.0.0.1:3000/api/v1/content/resources?mine=true", {
      headers: { Authorization: "Bearer valid-token" },
    });
    const resp = await handleListResources(req, deps);
    const body = await resp.json();
    expect(resp.status).toBe(404);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("PROFILE_REQUIRED");
    expect(deps.contentRepo.listResources).not.toHaveBeenCalled();
  });

  it("blocks faculty from fetching signed URLs for another faculty member's unpublished resource", async () => {
    const deps = {
      contentRepo: {
        findResourceById: vi.fn(async () => ({
          id: "res-1",
          publication_status: "draft",
          created_by: "faculty-owner",
          resource_files: [{ bucket_name: "b", storage_path: "p" }],
        })),
        createSignedStorageUrl: vi.fn(),
        logResourceAccess: vi.fn(),
      },
    };

    const otherFacultyContext = {
      uid: "u-fac-2",
      emailVerified: true,
      role: "faculty",
      profile: { id: "faculty-other", account_status: "active", email_verified: true },
    };

    await expect(
      getSignedResourceUrlService({
        context: otherFacultyContext,
        resourceId: "res-1",
        deps,
      })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
    expect(deps.contentRepo.createSignedStorageUrl).not.toHaveBeenCalled();
  });

  it("rejects spoofed PDF uploads whose file bytes do not start with %PDF-", async () => {
    const formData = new FormData();
    formData.set("subjectOfferingId", "11111111-1111-4111-8111-111111111111");
    formData.set("title", "Spoofed Upload");
    formData.set("resourceType", "notes");
    formData.set("sourceOrigin", "faculty_provided");
    formData.set(
      "file",
      new File(["<html><script>alert(1)</script></html>"], "fake.pdf", {
        type: "application/pdf",
      })
    );

    const deps = {
      auth: {
        verifyIdToken: vi.fn(async () => ({
          uid: "u-fac-1",
          email: "faculty@example.com",
          email_verified: true,
        })),
      },
      repo: {
        findProfileByFirebaseUid: vi.fn(async () => ({
          id: "fac-1",
          email: "faculty@example.com",
          account_status: "active",
          email_verified: true,
        })),
        findActiveRolesForProfile: vi.fn(async () => [{ code: "faculty" }]),
        findFacultyProfile: vi.fn(async () => ({
          id: "fp-1",
          approval_status: "approved",
        })),
      },
      contentRepo: {
        uploadStorageFile: vi.fn(),
        createResource: vi.fn(),
      },
    };

    const req = new Request("http://127.0.0.1:3000/api/v1/content/resources", {
      method: "POST",
      headers: { Authorization: "Bearer fac-token" },
      body: formData,
    });
    const resp = await handleSubmitResource(req, deps);
    const body = await resp.json();
    expect(resp.status).toBe(400);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toMatch(/do not match/i);
    expect(deps.contentRepo.uploadStorageFile).not.toHaveBeenCalled();
  });

  it("blocks approved CSE faculty from submitting resources into another department (ECE/CSM/CSD)", async () => {
    const deps = {
      contentRepo: {
        findSubjectOfferingById: vi.fn(async () => ({
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          department_id: "dept-ece",
          is_active: true,
        })),
        createResource: vi.fn(),
        uploadStorageFile: vi.fn(),
      },
    };
    const cseFacultyContext = {
      uid: "u-fac-1",
      emailVerified: true,
      role: "faculty",
      profile: { id: "fac-1", account_status: "active", email_verified: true },
      facultyProfile: {
        id: "fp-1",
        approval_status: "approved",
        primary_department_id: "dept-cse",
      },
      facultyAssignments: [],
    };

    await expect(
      submitResourceService({
        context: cseFacultyContext,
        input: {
          subjectOfferingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          title: "Cross-department Upload",
          resourceType: "notes",
          sourceOrigin: "faculty_provided",
          publicationStatus: "approved",
        },
        file: null,
        deps,
      })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN_DEPARTMENT" });
    expect(deps.contentRepo.createResource).not.toHaveBeenCalled();
  });

  it("allows approved CSE faculty to submit to any active CSE offering without assignments and forces pending_review", async () => {
    const created = { id: "res-new", publication_status: "pending_review" };
    const deps = {
      contentRepo: {
        findSubjectOfferingById: vi.fn(async () => ({
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          department_id: "dept-cse",
          is_active: true,
        })),
        createResource: vi.fn(async (payload) => ({ ...created, ...payload })),
        createContentReview: vi.fn(async () => ({})),
        writeAuditLog: vi.fn(async () => {}),
      },
    };
    const cseFacultyContext = {
      uid: "u-fac-1",
      emailVerified: true,
      role: "faculty",
      profile: { id: "fac-1", account_status: "active", email_verified: true },
      facultyProfile: {
        id: "fp-1",
        approval_status: "approved",
        primary_department_id: "dept-cse",
      },
      facultyAssignments: [],
    };

    await submitResourceService({
      context: cseFacultyContext,
      input: {
        subjectOfferingId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        title: "Unit 1 Syllabus Copy",
        resourceType: "syllabus",
        sourceOrigin: "faculty_provided",
        publicationStatus: "approved",
      },
      file: null,
      deps,
    });
    expect(deps.contentRepo.createResource).toHaveBeenCalledWith(
      expect.objectContaining({
        publicationStatus: "pending_review",
        resourceType: "syllabus",
      })
    );
  });

  it("blocks pending and rejected faculty from submitting resources", async () => {
    const deps = { contentRepo: { createResource: vi.fn() } };
    for (const approval of ["pending", "rejected"]) {
      const ctx = {
        uid: "u-fac-p",
        emailVerified: true,
        role: "faculty",
        profile: { id: "fac-p", account_status: "active", email_verified: true },
        facultyProfile: {
          id: "fp-p",
          approval_status: approval,
          primary_department_id: "dept-cse",
        },
      };
      await expect(
        submitResourceService({
          context: ctx,
          input: {
            subjectOfferingId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            title: "Blocked Notes",
            resourceType: "notes",
            sourceOrigin: "faculty_provided",
          },
          file: null,
          deps,
        })
      ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN_ROLE" });
    }
    expect(deps.contentRepo.createResource).not.toHaveBeenCalled();
  });

  it("creates missing subject requests pinned to the faculty's approved department and rejects duplicates", async () => {
    const store = [];
    const deps = {
      academicRepo: {
        listActiveAcademicStructure: vi.fn(async () => ({
          departments: [{ id: "dept-cse", code: "CSE", name: "Computer Science" }],
          regulations: [],
          academicYears: [{ id: "yr-2", year_number: 2, label: "Year 2" }],
          semesters: [{ id: "sem-3", academic_year_id: "yr-2", semester_number: 3, label: "Semester 3" }],
        })),
      },
      contentRepo: {
        listMissingSubjectRequests: vi.fn(async () => store),
        createMissingSubjectRequest: vi.fn(async (payload) => {
          const row = { id: "sr-1", status: "open", created_at: "2026-12-21T00:00:00Z", ...payload };
          store.push(row);
          return row;
        }),
        writeAuditLog: vi.fn(async () => {}),
      },
    };
    const cseFacultyContext = {
      uid: "u-fac-1",
      email: "kalyan@cmrec.ac.in",
      emailVerified: true,
      role: "faculty",
      profile: { id: "fac-1", email: "kalyan@cmrec.ac.in", account_status: "active", email_verified: true },
      facultyProfile: { id: "fp-1", approval_status: "approved", primary_department_id: "dept-cse" },
    };

    const firstRes = await submitMissingSubjectRequestService({
      context: cseFacultyContext,
      input: {
        academicYearId: "yr-2",
        semesterId: "sem-3",
        proposedSubjectName: "Operating Systems",
        proposedSubjectCode: "CS301",
      },
      deps,
    });
    expect(firstRes.item.departmentId).toBe("dept-cse");
    expect(firstRes.item.status).toBe("open");

    await expect(
      submitMissingSubjectRequestService({
        context: cseFacultyContext,
        input: {
          academicYearId: "yr-2",
          semesterId: "sem-3",
          proposedSubjectName: "operating systems",
        },
        deps,
      })
    ).rejects.toMatchObject({ status: 409, code: "DUPLICATE_REQUEST" });
  });

  it("allows admins to publish academic resources directly and records an approved review", async () => {
    const deps = {
      userRepo: {},
      contentRepo: {
        createResource: vi.fn(async (payload) => ({ id: "res-admin-1", ...payload })),
        createContentReview: vi.fn(async () => ({})),
        writeAuditLog: vi.fn(async () => {}),
      },
    };
    const adminContext = {
      uid: "u-admin-1",
      emailVerified: true,
      role: "admin",
      profile: { id: "admin-1", account_status: "active", email_verified: true },
    };

    await submitResourceService({
      context: adminContext,
      input: {
        subjectOfferingId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        title: "Official Question Paper",
        resourceType: "question_paper",
        sourceOrigin: "official_paper",
        publicationStatus: "approved",
      },
      file: null,
      deps,
    });
    expect(deps.contentRepo.createResource).toHaveBeenCalledWith(
      expect.objectContaining({
        publicationStatus: "approved",
        approvedBy: "admin-1",
      })
    );
    expect(deps.contentRepo.createContentReview).toHaveBeenCalledWith(
      expect.objectContaining({
        decision: "approved",
        reviewerId: "admin-1",
      })
    );
  });

  it("blocks students from fetching unpublished resources directly by UUID", async () => {
    const deps = {
      auth: {
        verifyIdToken: vi.fn(async () => ({
          uid: "u-stu-1",
          email: "student@example.com",
          email_verified: true,
        })),
      },
      repo: {
        findProfileByFirebaseUid: vi.fn(async () => ({
          id: "stu-1",
          email: "student@example.com",
          account_status: "active",
          email_verified: true,
        })),
        findActiveRolesForProfile: vi.fn(async () => [{ code: "student" }]),
        findStudentProfile: vi.fn(async () => ({ id: "sp-1" })),
        findActiveEntitlement: vi.fn(async () => null),
      },
      contentRepo: {
        findResourceById: vi.fn(async () => ({
          id: "11111111-1111-4111-8111-111111111111",
          publication_status: "pending_review",
          created_by: "fac-1",
        })),
        logResourceAccess: vi.fn(),
      },
    };
    const req = new Request(
      "http://127.0.0.1:3000/api/v1/content/resources/11111111-1111-4111-8111-111111111111",
      { headers: { Authorization: "Bearer stu-token" } }
    );
    const resp = await handleGetResource(req, "11111111-1111-4111-8111-111111111111", deps);
    expect(resp.status).toBe(403);
    expect((await resp.json()).error.code).toBe("FORBIDDEN");
  });

  it("rejects spoofed DOCX uploads that lack OOXML ZIP signatures", async () => {
    const formData = new FormData();
    formData.set("subjectOfferingId", "11111111-1111-4111-8111-111111111111");
    formData.set("title", "Fake DOCX");
    formData.set("resourceType", "notes");
    formData.set("sourceOrigin", "faculty_provided");
    formData.set(
      "file",
      new File(["plain text pretending to be docx"], "notes.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      })
    );
    const deps = {
      auth: {
        verifyIdToken: vi.fn(async () => ({
          uid: "u-admin-1",
          email: "admin@example.com",
          email_verified: true,
        })),
      },
      repo: {
        findProfileByFirebaseUid: vi.fn(async () => ({
          id: "admin-1",
          email: "admin@example.com",
          account_status: "active",
          email_verified: true,
        })),
        findActiveRolesForProfile: vi.fn(async () => [{ code: "admin" }]),
      },
      contentRepo: {
        uploadStorageFile: vi.fn(),
        createResource: vi.fn(),
      },
    };
    const req = new Request("http://127.0.0.1:3000/api/v1/content/resources", {
      method: "POST",
      headers: { Authorization: "Bearer admin-token" },
      body: formData,
    });
    const resp = await handleSubmitResource(req, deps);
    expect(resp.status).toBe(400);
    expect((await resp.json()).error.message).toMatch(/Office document/i);
    expect(deps.contentRepo.uploadStorageFile).not.toHaveBeenCalled();
  });

  it("supports proposal attachments, admin feedback, and restricts signed URLs to admin or owner", async () => {
    const record = {
      id: "sr-9",
      profile_id: "fac-owner",
      related_entity_id: "dept-cse",
      subject: "[CSE] Year 2 · Semester 3 — Compiler Design",
      status: "open",
      description: JSON.stringify({
        proposedSubjectName: "Compiler Design",
        attachment: {
          bucketName: "academic-resources",
          storagePath: "subject-proposals/dept-cse/sample.pdf",
          originalFilename: "syllabus.pdf",
        },
      }),
    };
    const deps = {
      contentRepo: {
        findMissingSubjectRequestById: vi.fn(async () => record),
        updateMissingSubjectRequestStatus: vi.fn(async ({ description, status }) => {
          record.description = description;
          record.status = status;
          return record;
        }),
        createSignedStorageUrl: vi.fn(async () => "https://signed.example/syllabus.pdf"),
        writeAuditLog: vi.fn(async () => {}),
      },
      userRepo: {
        createNotification: vi.fn(async () => {}),
      },
    };

    const otherFaculty = {
      uid: "u-other",
      emailVerified: true,
      role: "faculty",
      profile: { id: "fac-other", account_status: "active", email_verified: true },
    };
    await expect(
      getMissingSubjectRequestAttachmentUrlService({
        context: otherFaculty,
        requestId: "sr-9",
        deps,
      })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    const admin = {
      uid: "u-admin",
      emailVerified: true,
      role: "admin",
      profile: { id: "admin-1", account_status: "active", email_verified: true },
    };
    const signed = await getMissingSubjectRequestAttachmentUrlService({
      context: admin,
      requestId: "sr-9",
      deps,
    });
    expect(signed.url).toBe("https://signed.example/syllabus.pdf");

    const updated = await updateMissingSubjectRequestStatusService({
      context: admin,
      requestId: "sr-9",
      input: { status: "resolved", adminFeedback: "Added to CSE Year 2 Sem 3." },
      deps,
    });
    expect(updated.item.status).toBe("resolved");
    expect(updated.item.adminFeedback).toBe("Added to CSE Year 2 Sem 3.");
  });
});
