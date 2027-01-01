import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertFirebasePublicConfig,
  getFirebasePublicConfig,
  isFirebasePublicConfigComplete,
} from "@/lib/firebase/config";
import {
  getFirebaseAdminDiagnostics,
  isFirebaseAdminConfigured,
  isValidPemPrivateKey,
  logFirebaseAuthFailure,
  normalizePrivateKey,
  verifyFirebaseIdToken,
  verifyFirebaseSessionCookie,
} from "@/server/firebase/admin";
import { createSessionService } from "@/server/services/authService";
import { isSupabaseAdminConfigured } from "@/server/supabase/adminClient";

const ORIGINAL_ENV = { ...process.env };

function createEphemeralTestPem() {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  return privateKey;
}

describe("Firebase and Supabase configuration guards", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.restoreAllMocks();
  });

  it("rejects placeholder or missing public Firebase configuration", () => {
    const config = getFirebasePublicConfig();
    expect(isFirebasePublicConfigComplete(config)).toBe(false);
    expect(() => assertFirebasePublicConfig(config)).toThrowError(/Firebase client configuration/);

    expect(
      isFirebasePublicConfigComplete({
        apiKey: "real-key",
        authDomain: "demo.firebaseapp.com",
        projectId: "demo-project",
        appId: "1:123:web:abc",
      })
    ).toBe(true);

    expect(
      isFirebasePublicConfigComplete({
        apiKey: "your_firebase_web_api_key",
        authDomain: "your_project_id.firebaseapp.com",
        projectId: "your_firebase_project_id",
        appId: "your_firebase_web_app_id",
      })
    ).toBe(false);
  });

  it("normalises single-escaped, double-escaped, quoted, and CRLF private key newlines", () => {
    const expected = "-----BEGIN PRIVATE KEY-----\nABC\nDEF\n-----END PRIVATE KEY-----";
    expect(normalizePrivateKey("-----BEGIN PRIVATE KEY-----\\nABC\\nDEF\\n-----END PRIVATE KEY-----")).toBe(expected);
    expect(normalizePrivateKey('"-----BEGIN PRIVATE KEY-----\\\\nABC\\\\nDEF\\\\n-----END PRIVATE KEY-----"')).toBe(expected);
    expect(normalizePrivateKey("'-----BEGIN PRIVATE KEY-----\\r\\nABC\\r\\nDEF\\r\\n-----END PRIVATE KEY-----'")).toBe(expected);
    expect(normalizePrivateKey("-----BEGIN PRIVATE KEY-----\r\nABC\r\nDEF\r\n-----END PRIVATE KEY-----\r\n")).toBe(expected);

    expect(
      isFirebaseAdminConfigured({
        projectId: "your_firebase_project_id",
        clientEmail: "firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com",
        privateKey: '"-----BEGIN PRIVATE KEY-----\\nREPLACE_WITH_PRIVATE_KEY\\n-----END PRIVATE KEY-----\\n"',
      })
    ).toBe(false);

    expect(
      isFirebaseAdminConfigured({
        projectId: "demo-project",
        clientEmail: "firebase-adminsdk-abc@demo-project.iam.gserviceaccount.com",
        privateKey: '"-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBgkqhkiG9w0\\n-----END PRIVATE KEY-----\\n"',
      })
    ).toBe(true);
  });

  it("validates real PEM structure via crypto without leaking secret contents", () => {
    const validPem = createEphemeralTestPem();
    const singleEscaped = JSON.stringify(validPem);
    const doubleEscaped = singleEscaped.replace(/\\n/g, "\\\\n");

    expect(isValidPemPrivateKey(normalizePrivateKey(validPem))).toBe(true);
    expect(isValidPemPrivateKey(normalizePrivateKey(singleEscaped))).toBe(true);
    expect(isValidPemPrivateKey(normalizePrivateKey(doubleEscaped))).toBe(true);
    expect(isValidPemPrivateKey("-----BEGIN PRIVATE KEY-----\nNOT_VALID\n-----END PRIVATE KEY-----")).toBe(false);

    const diagnostics = getFirebaseAdminDiagnostics({
      projectId: "demo-project",
      clientEmail: "firebase-adminsdk-abc@demo-project.iam.gserviceaccount.com",
      privateKey: doubleEscaped,
    });
    expect(diagnostics).toMatchObject({
      projectId: "demo-project",
      hasProjectId: true,
      hasClientEmail: true,
      hasPrivateKey: true,
      clientEmailFormatValid: true,
      pemStructureValid: true,
    });
    const serialized = JSON.stringify(diagnostics);
    expect(serialized).not.toContain("BEGIN PRIVATE KEY");
    expect(serialized).not.toContain("firebase-adminsdk-abc@");
  });

  it("logs only sanitized non-secret diagnostic fields on Firebase auth failure", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    process.env.FIREBASE_CLIENT_EMAIL = "firebase-adminsdk-xyz@demo-project.iam.gserviceaccount.com";
    process.env.FIREBASE_PRIVATE_KEY = "malformed";

    logFirebaseAuthFailure("verifyIdToken", {
      name: "FirebaseAuthError",
      code: "auth/invalid-credential",
    });
    expect(spy).toHaveBeenCalledTimes(1);
    const [msg, payload] = spy.mock.calls[0];
    expect(msg).toBe("EduSpark Firebase auth failure");
    expect(payload).toMatchObject({
      operation: "verifyIdToken",
      errorCode: "auth/invalid-credential",
      errorName: "FirebaseAuthError",
      projectId: "demo-project",
      hasProjectId: true,
      hasClientEmail: true,
      hasPrivateKey: true,
      clientEmailFormatValid: true,
      pemStructureValid: false,
    });
    expect(JSON.stringify(payload)).not.toContain("malformed");
    expect(JSON.stringify(payload)).not.toContain("firebase-adminsdk-xyz@");

    // Suspiciously long / unsafe error.code values are stripped to null
    logFirebaseAuthFailure("verifyIdToken", {
      name: "Error",
      code: "SECRET KEY LEAK -----BEGIN PRIVATE KEY-----",
    });
    expect(spy.mock.calls[1][1].errorCode).toBeNull();
  });

  it("maps credential errors to SERVICE_NOT_CONFIGURED (503) and token errors to 401", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fakeRepo = {
      findProfileByFirebaseUid: async () => null,
      findLatestFacultyRequest: async () => null,
    };

    await expect(
      createSessionService({
        idToken: "fake-id-token-value",
        deps: {
          auth: {
            verifyIdToken: async () => {
              throw Object.assign(new Error("cred err"), { code: "app/invalid-credential" });
            },
            createSessionCookie: async () => "cookie",
          },
          repo: fakeRepo,
        },
      })
    ).rejects.toMatchObject({ code: "SERVICE_NOT_CONFIGURED", status: 503 });

    await expect(
      createSessionService({
        idToken: "bad-id-token-value",
        deps: {
          auth: {
            verifyIdToken: async () => {
              throw Object.assign(new Error("bad tok"), { code: "auth/argument-error" });
            },
            createSessionCookie: async () => "cookie",
          },
          repo: fakeRepo,
        },
      })
    ).rejects.toMatchObject({ code: "INVALID_TOKEN", status: 401 });
  });

  it("passes checkRevoked=true when verifying ID tokens and session cookies", async () => {
    const verifyIdToken = vi.fn().mockResolvedValue({ uid: "u1" });
    const verifySessionCookie = vi.fn().mockResolvedValue({ uid: "u1" });

    await verifyFirebaseIdToken("id-tok", { verifyIdToken });
    await verifyFirebaseSessionCookie("sess-ck", { verifySessionCookie });

    expect(verifyIdToken).toHaveBeenCalledWith("id-tok", true);
    expect(verifySessionCookie).toHaveBeenCalledWith("sess-ck", true);
  });

  it("rejects placeholder Supabase server configuration", () => {
    expect(
      isSupabaseAdminConfigured({
        url: "https://your-project-ref.supabase.co",
        serviceRoleKey: "your_supabase_service_role_key",
      })
    ).toBe(false);
    expect(
      isSupabaseAdminConfigured({
        url: "https://realproject.supabase.co",
        serviceRoleKey: "sb_secret_1234567890abcdefghijklmnop",
      })
    ).toBe(true);
  });
});
