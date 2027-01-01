import { describe, expect, it } from "vitest";
import { provisionAdminAccountService } from "@/server/services/adminProvisioningService";
import { createFakeAuthDeps, jsonRequest, readJson } from "./helpers/fakeAuthDeps";

describe("initial administrator provisioning", () => {
  it("creates an active admin profile linked to the Firebase UID and assigns admin role", async () => {
    const { deps, state } = createFakeAuthDeps();
    const result = await provisionAdminAccountService({
      firebaseUid: "uid-new-admin",
      email: "newadmin@example.com",
      fullName: "New Admin",
      deps,
    });
    expect(result.created).toBe(true);
    expect(result.accountStatus).toBe("active");

    const profile = [...state.profiles.values()].find(
      (p) => p.firebase_uid === "uid-new-admin"
    );
    expect(profile).toBeTruthy();
    expect(profile.email).toBe("newadmin@example.com");
    expect(profile.email_verified).toBe(true);

    const roles = state.userRoles
      .filter((r) => r.profile_id === profile.id && r.is_active)
      .map((r) => state.roles.find((role) => role.id === r.role_id)?.code);
    expect(roles).toContain("admin");
    expect(state.auditLogs.some((l) => l.action === "admin_account_provisioned")).toBe(true);
  });

  it("is idempotent and does not create duplicate profiles or roles", async () => {
    const { deps, state } = createFakeAuthDeps();
    const first = await provisionAdminAccountService({
      firebaseUid: "uid-idempotent-admin",
      email: "idempotent@example.com",
      fullName: "Idempotent Admin",
      deps,
    });
    const profilesBefore = state.profiles.size;
    const rolesBefore = state.userRoles.length;

    const second = await provisionAdminAccountService({
      firebaseUid: "uid-idempotent-admin",
      email: "idempotent@example.com",
      fullName: "Idempotent Admin",
      deps,
    });
    expect(second.created).toBe(false);
    expect(second.profileId).toBe(first.profileId);
    expect(state.profiles.size).toBe(profilesBefore);
    expect(state.userRoles.length).toBe(rolesBefore);
  });

  it("rejects linking an email already tied to a different Firebase identity", async () => {
    const { deps } = createFakeAuthDeps();
    await provisionAdminAccountService({
      firebaseUid: "uid-admin-a",
      email: "shared@example.com",
      fullName: "Admin A",
      deps,
    });
    await expect(
      provisionAdminAccountService({
        firebaseUid: "uid-admin-b",
        email: "shared@example.com",
        fullName: "Admin B",
        deps,
      })
    ).rejects.toThrow();
  });

  it("resolves the admin role from the trusted profile after provisioning", async () => {
    const { deps } = createFakeAuthDeps();
    await provisionAdminAccountService({
      firebaseUid: "uid-resolve-admin",
      email: "resolve@example.com",
      fullName: "Resolve Admin",
      deps,
    });
    // Use findProfileByFirebaseUid via repo to verify role resolution.
    const profile = await deps.repo.findProfileByFirebaseUid("uid-resolve-admin");
    const roles = await deps.repo.findActiveRolesForProfile(profile.id);
    expect(roles.map((r) => r.code)).toContain("admin");
  });
});