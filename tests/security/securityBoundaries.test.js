import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) files.push(...walk(full));
    else if (/\.(js|mjs|jsx)$/.test(entry)) files.push(full);
  }
  return files;
}

const sourceFiles = walk(SRC).map((file) => ({
  file,
  relative: path.relative(ROOT, file).replaceAll("\\", "/"),
  content: readFileSync(file, "utf8"),
}));

describe("Phase 4 security boundaries", () => {
  it("never stores authentication tokens in localStorage or sessionStorage", () => {
    for (const { relative, content } of sourceFiles) {
      expect(content, relative).not.toMatch(/localStorage/);
      expect(content, relative).not.toMatch(/sessionStorage/);
    }
  });

  it("never exposes server-only Firebase Admin or Supabase service keys to browsers", () => {
    for (const { relative, content } of sourceFiles) {
      expect(content, relative).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(SERVICE_ROLE|PRIVATE_KEY)/);
      expect(content, relative).not.toMatch(/NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
      expect(content, relative).not.toMatch(/NEXT_PUBLIC_FIREBASE_PRIVATE_KEY/);
    }
  });

  it("does not import server modules inside client components", () => {
    for (const { relative, content } of sourceFiles) {
      const isClient = /^\s*["']use client["']/.test(content);
      if (!isClient) continue;
      expect(content, relative).not.toMatch(/from\s+["']@\/server\//);
      expect(content, relative).not.toMatch(/firebase-admin/);
      expect(content, relative).not.toMatch(/@supabase\/supabase-js/);
    }
  });

  it("does not expose Supabase service role configuration to the browser client", () => {
    const clientFiles = sourceFiles.filter(
      ({ relative }) =>
        relative.startsWith("src/components/") || relative.startsWith("src/lib/firebase/")
    );
    for (const { relative, content } of clientFiles) {
      expect(content, relative).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
      expect(content, relative).not.toMatch(/FIREBASE_PRIVATE_KEY/);
      expect(content, relative).not.toMatch(/FIREBASE_CLIENT_EMAIL/);
    }
  });

  it("has no public administrator registration route, page or schema", () => {
    for (const { relative, content } of sourceFiles) {
      expect(relative, relative).not.toMatch(/register-admin/i);
      expect(content, relative).not.toMatch(/adminSignupSchema/);
    }
    const files = walk(SRC).map((file) => file.replaceAll("\\", "/"));
    expect(files.some((file) => /app\/.*admin.*register/.test(file))).toBe(false);
  });

  it("keeps server-only Supabase client out of Next.js public bundle config", () => {
    const config = readFileSync(path.join(ROOT, "next.config.mjs"), "utf8");
    expect(config).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(config).not.toMatch(/FIREBASE_PRIVATE_KEY/);
  });

  it("never enables Supabase Auth usage in application code", () => {
    for (const { relative, content } of sourceFiles) {
      expect(content, relative).not.toMatch(/supabase\.auth\./);
      expect(content, relative).not.toMatch(/signInWithPassword/);
    }
  });

  it("does not store Firebase credentials in committed source files", () => {
    const envExample = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toMatch(/NEXT_PUBLIC_FIREBASE_API_KEY/);
    expect(envExample).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
    for (const { relative, content } of sourceFiles) {
      expect(content, relative).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
      expect(content, relative).not.toMatch(/-----BEGIN PRIVATE KEY-----/);
    }
  });
});
