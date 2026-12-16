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

describe("Phase 5 academic administrator security boundary", () => {
  it("keeps every academic admin route as a thin wrapper around guarded handlers", () => {
    const routeRoot = path.join(ROOT, "src", "app", "api", "v1", "admin", "academics");
    const files = walk(routeRoot);
    expect(files.length).toBeGreaterThanOrEqual(22);

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, file).toContain("@/server/http/academicAdminHandlers");
      expect(content, file).not.toMatch(/@supabase\/supabase-js/);
      expect(content, file).not.toMatch(/getSupabaseAdminClient/);
      expect(content, file).not.toMatch(/service_role|SERVICE_ROLE_KEY/);
    }
  });

  it("enforces assertAdmin in every academic catalog service export", () => {
    const service = readFileSync(
      path.join(ROOT, "src", "server", "services", "academicAdminService.js"),
      "utf8"
    );
    const exported = service.match(/export async function \w+Service/g) || [];
    expect(exported.length).toBeGreaterThanOrEqual(6);
    const assertAdminCalls = service.match(/assertAdmin\(context\)/g) || [];
    expect(assertAdminCalls.length).toBe(exported.length);
  });

  it("never lets client academic components import server or service-role modules", () => {
    const clientRoot = path.join(ROOT, "src", "components", "admin", "academic");
    for (const file of walk(clientRoot)) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toMatch(/from\s+["']@\/server\//);
      expect(content, file).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
      expect(content, file).not.toMatch(/FIREBASE_PRIVATE_KEY/);
      expect(content, file).not.toMatch(/firebase-admin/);
    }
  });
});
