import { describe, expect, it, vi } from "vitest";
import { reviewResourceService } from "@/server/services/contentService";

describe("content review publication", () => {
  function makeRepo(overrides = {}) {
    return {
      findResourceById: vi.fn(async () => ({
        id: "11111111-1111-4111-8111-111111111111",
        title: "Test Resource",
        publication_status: "pending_review",
        created_by: "faculty-1",
      })),
      updateResourceStatus: vi.fn(async ({ status, reviewerId }) => ({
        id: "11111111-1111-4111-8111-111111111111",
        publication_status: status,
        approved_by: reviewerId,
      })),
      createContentReview: vi.fn(async (payload) => ({ id: "review-1", ...payload })),
      ...overrides,
    };
  }

  const adminContext = {
    uid: "uid-admin",
    emailVerified: true,
    role: "admin",
    profile: { id: "admin-1", account_status: "active", email_verified: true },
  };
  const studentContext = {
    uid: "uid-student",
    emailVerified: true,
    role: "student",
    profile: { id: "student-1", account_status: "active", email_verified: true },
  };
  const resourceId = "11111111-1111-4111-8111-111111111111";

  it("approves a pending resource and records an approved review", async () => {
    const repo = makeRepo();
    const result = await reviewResourceService({
      context: adminContext,
      resourceId,
      input: { decision: "approve", comments: "Looks good." },
      deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
    });

    expect(result.item.publication_status).toBe("approved");
    expect(repo.updateResourceStatus).toHaveBeenCalledWith({
      resourceId,
      status: "approved",
      reviewerId: "admin-1",
    });
    expect(repo.createContentReview).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: "resource",
        entityId: resourceId,
        submittedBy: "faculty-1",
        reviewerId: "admin-1",
        decision: "approved",
        comments: "Looks good.",
      })
    );
  });

  it("rejects a pending resource and records a rejected review", async () => {
    const repo = makeRepo();
    const result = await reviewResourceService({
      context: adminContext,
      resourceId,
      input: { decision: "reject", comments: "Needs revision." },
      deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
    });

    expect(result.item.publication_status).toBe("rejected");
    expect(repo.createContentReview).toHaveBeenCalledWith(
      expect.objectContaining({ decision: "rejected", comments: "Needs revision." })
    );
  });

  it("rejects an invalid decision before changing state", async () => {
    const repo = makeRepo();
    await expect(
      reviewResourceService({
        context: adminContext,
        resourceId,
        input: { decision: "approved" },
        deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
      })
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    expect(repo.updateResourceStatus).not.toHaveBeenCalled();
    expect(repo.createContentReview).not.toHaveBeenCalled();
  });

  it("rolls back publication state when review persistence fails", async () => {
    const repo = makeRepo({
      createContentReview: vi.fn(async () => {
        throw new Error("review insert failed");
      }),
    });

    await expect(
      reviewResourceService({
        context: adminContext,
        resourceId,
        input: { decision: "approve", comments: "Looks good." },
        deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
      })
    ).rejects.toThrow("review insert failed");

    expect(repo.updateResourceStatus).toHaveBeenCalledTimes(2);
    expect(repo.updateResourceStatus).toHaveBeenLastCalledWith({
      resourceId,
      status: "pending_review",
      reviewerId: null,
    });
  });

  it("rejects non-admin reviewers", async () => {
    const repo = makeRepo();
    await expect(
      reviewResourceService({
        context: studentContext,
        resourceId,
        input: { decision: "approve", comments: "Looks good." },
        deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
      })
    ).rejects.toMatchObject({ status: 403 });
    expect(repo.updateResourceStatus).not.toHaveBeenCalled();
  });

  it("rejects resources that are not pending review", async () => {
    const repo = makeRepo({
      findResourceById: vi.fn(async () => ({
        id: resourceId,
        title: "Test Resource",
        publication_status: "approved",
        created_by: "faculty-1",
      })),
    });

    await expect(
      reviewResourceService({
        context: adminContext,
        resourceId,
        input: { decision: "approve", comments: "Looks good." },
        deps: { contentRepo: repo, userRepo: { createNotification: vi.fn(async () => ({})) } },
      })
    ).rejects.toMatchObject({ status: 409 });
  });
});
