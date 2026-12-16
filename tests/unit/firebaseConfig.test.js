import { describe, expect, it } from "vitest";
import {
  assertFirebasePublicConfig,
  getFirebasePublicConfig,
  isFirebasePublicConfigComplete,
} from "@/lib/firebase/config";
import {
  isFirebaseAdminConfigured,
  normalizePrivateKey,
} from "@/server/firebase/admin";
import { isSupabaseAdminConfigured } from "@/server/supabase/adminClient";

describe("Firebase and Supabase configuration guards", () => {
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

  it("normalises escaped private key newlines and rejects placeholders", () => {
    expect(normalizePrivateKey("-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----")).toBe(
      "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----"
    );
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
