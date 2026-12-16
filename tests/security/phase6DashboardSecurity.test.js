import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) files.push(...walk(full));
    else if (entry.endsWith(".js")) files.push(full);
  }
  return files;
}

function readPage(relativePath) {
  return readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("Phase 6 dashboard and shell security boundaries", () => {
  it("enforces server-side role guards on every role dashboard", () => {
    const expectations = [
      ["src/app/student/dashboard/page.js", 'allowedRoles: ["student"]'],
      ["src/app/faculty/dashboard/page.js", 'allowedRoles: ["faculty"]'],
      ["src/app/admin/dashboard/page.js", 'allowedRoles: ["admin"]'],
      ["src/app/admin/faculty-requests/page.js", 'allowedRoles: ["admin"]'],
    ];
    for (const [relativePath, roleOption] of expectations) {
      const content = readPage(relativePath);
      expect(content, relativePath).toContain("requirePageUser(");
      expect(content, relativePath).toContain(roleOption);
      expect(content, relativePath).toContain("state.status === \"config_missing\"");
    }
  });

  it("enforces administrator guards on all academic management pages", () => {
    const academicPages = walk(path.join(ROOT, "src", "app", "admin", "academics")).filter(
      (file) => file.endsWith("page.js")
    );
    expect(academicPages.length).toBeGreaterThanOrEqual(11);
    for (const file of academicPages) {
      const content = readFileSync(file, "utf8");
      expect(content, file).toContain('requirePageUser({ allowedRoles: ["admin"] })');
      expect(content, file).toContain("AdminAcademicShell");
    }
  });

  it("uses the secure logout implementation in the shared workspace shell and mobile drawer", () => {
    const shell = readPage("src/components/layout/WorkspaceShell.js");
    const mobile = readPage("src/components/layout/WorkspaceMobileMenu.js");
    expect(shell).toContain('from "@/components/auth/LogoutButton"');
    expect(shell).toContain("<LogoutButton");
    expect(mobile).toContain('from "@/components/auth/LogoutButton"');
    expect(mobile).toContain("<LogoutButton");
    expect(shell).not.toMatch(/localStorage|sessionStorage/);
    expect(mobile).not.toMatch(/localStorage|sessionStorage/);
  });

  it("never imports server-only modules in the new client navigation components", () => {
    const clientFiles = [
      "src/components/layout/WorkspaceNavList.js",
      "src/components/layout/WorkspaceMobileMenu.js",
      "src/components/layout/SiteHeader.js",
    ];
    for (const relativePath of clientFiles) {
      const content = readPage(relativePath);
      expect(content.trimStart().startsWith('"use client"'), relativePath).toBe(true);
      expect(content, relativePath).not.toMatch(/from\s+["']@\/server\//);
      expect(content, relativePath).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
      expect(content, relativePath).not.toMatch(/FIREBASE_PRIVATE_KEY/);
    }
  });

  it("does not expose role switching or role query parameters in the workspace shell", () => {
    const shell = readPage("src/components/layout/WorkspaceShell.js");
    expect(shell).not.toMatch(/searchParams|role=.*req|useSearchParams/);
    expect(shell).toContain("getWorkspaceNavigation(role)");
  });
});
