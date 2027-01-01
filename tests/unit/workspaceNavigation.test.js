import { describe, expect, it } from "vitest";
import {
  getWorkspaceHomeHref,
  getWorkspaceNavigation,
  resolveActiveNavigationKey,
  WORKSPACE_ROLE_KEYS,
} from "@/lib/navigation/workspaceNavigation";

describe("Phase 6 workspace navigation", () => {
  it("defines navigation for student, faculty and admin roles", () => {
    expect(WORKSPACE_ROLE_KEYS).toEqual(["student", "faculty", "admin"]);
    for (const role of WORKSPACE_ROLE_KEYS) {
      const items = getWorkspaceNavigation(role);
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.key).toBeTruthy();
        expect(item.label).toBeTruthy();
        expect(typeof item.enabled).toBe("boolean");
        if (item.enabled) expect(item.href).toBeTruthy();
        else expect(item.href).toBeNull();
      }
    }
  });

  it("keeps student navigation free of faculty and admin routes", () => {
    const hrefs = getWorkspaceNavigation("student")
      .filter((item) => item.enabled)
      .map((item) => item.href);
    expect(hrefs).toContain("/student/dashboard");
    for (const href of hrefs) {
      expect(href.startsWith("/student/")).toBe(true);
    }
  });

  it("keeps faculty navigation free of admin routes", () => {
    const hrefs = getWorkspaceNavigation("faculty")
      .filter((item) => item.enabled)
      .map((item) => item.href);
    expect(hrefs).toContain("/faculty/dashboard");
    for (const href of hrefs) {
      expect(href.startsWith("/faculty/")).toBe(true);
    }
    expect(hrefs.some((href) => href.startsWith("/admin"))).toBe(false);
  });

  it("exposes implemented admin links for overview, academic management and faculty requests", () => {
    const hrefs = getWorkspaceNavigation("admin")
      .filter((item) => item.enabled)
      .map((item) => item.href);
    expect(hrefs).toEqual([
      "/admin/dashboard",
      "/admin/academics",
      "/admin/faculty-requests",
      "/admin/subject-requests",
      "/admin/resources",
      "/admin/content-approvals",
      "/admin/users",
      "/admin/audit-logs",
      "/admin/settings",
      "/admin/help",
    ]);
    for (const href of hrefs) {
      expect(href.startsWith("/admin/")).toBe(true);
    }
  });

  it("labels future modules as disabled with a description instead of dead hrefs", () => {
    for (const role of WORKSPACE_ROLE_KEYS) {
      const future = getWorkspaceNavigation(role).filter((item) => !item.enabled);
      expect(future.length).toBeGreaterThan(0);
      for (const item of future) {
        expect(item.href).toBeNull();
        expect(item.description).toBeTruthy();
      }
    }
  });

  it("returns an empty list for unknown roles", () => {
    expect(getWorkspaceNavigation("unknown")).toEqual([]);
    expect(getWorkspaceNavigation(null)).toEqual([]);
  });

  it("resolves the active navigation key for exact and nested paths", () => {
    expect(resolveActiveNavigationKey("student", "/student/dashboard")).toBe(
      "student-dashboard"
    );
    expect(resolveActiveNavigationKey("faculty", "/faculty/dashboard")).toBe(
      "faculty-dashboard"
    );
    expect(resolveActiveNavigationKey("admin", "/admin/dashboard")).toBe(
      "admin-dashboard"
    );
    expect(resolveActiveNavigationKey("admin", "/admin/academics")).toBe(
      "admin-academics"
    );
    expect(
      resolveActiveNavigationKey("admin", "/admin/academics/institutions")
    ).toBe("admin-academics");
    expect(resolveActiveNavigationKey("admin", "/unknown")).toBeNull();
  });

  it("resolves role-aware logo destinations", () => {
    expect(getWorkspaceHomeHref("student")).toBe("/student/dashboard");
    expect(getWorkspaceHomeHref("faculty")).toBe("/faculty/dashboard");
    expect(getWorkspaceHomeHref("admin")).toBe("/admin/dashboard");
    expect(getWorkspaceHomeHref(null, "/faculty-status")).toBe("/faculty-status");
    expect(getWorkspaceHomeHref(null)).toBe("/");
  });
});
