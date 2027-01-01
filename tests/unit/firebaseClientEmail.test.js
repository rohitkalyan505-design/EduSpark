import { describe, expect, it } from "vitest";
import {
  buildActionCodeSettings,
  getEduSparkAppOrigin,
  sendFirebaseEmailWithFallback,
} from "@/lib/firebase/client";

describe("EduSpark email action link helpers", () => {
  it("returns an empty origin when NEXT_PUBLIC_APP_URL is missing", () => {
    const previous = process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getEduSparkAppOrigin()).toBe("");
    expect(buildActionCodeSettings("/verify-email")).toBeNull();
    if (previous !== undefined) process.env.NEXT_PUBLIC_APP_URL = previous;
  });

  it("builds a continue URL from NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000/";
    expect(getEduSparkAppOrigin()).toBe("http://localhost:3000");
    expect(buildActionCodeSettings("/verify-email")).toEqual({
      url: "http://localhost:3000/verify-email",
    });
    expect(buildActionCodeSettings("/login")).toEqual({
      url: "http://localhost:3000/login",
    });
  });

  it("rejects an invalid app URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "not-a-url";
    expect(getEduSparkAppOrigin()).toBe("");
    expect(buildActionCodeSettings("/verify-email")).toBeNull();
  });
});

describe("Firebase email fallback delivery", () => {
  it("sends without settings when none are provided", async () => {
    const calls = [];
    await sendFirebaseEmailWithFallback(async (settings) => {
      calls.push(settings);
    }, null);
    expect(calls).toEqual([undefined]);
  });

  it("sends with settings when Firebase accepts the continue URL", async () => {
    const calls = [];
    const settings = { url: "http://localhost:3000/verify-email" };
    await sendFirebaseEmailWithFallback(async (value) => {
      calls.push(value);
    }, settings);
    expect(calls).toEqual([settings]);
  });

  it("falls back to Firebase default action URL when the continue URL is not allowlisted", async () => {
    const calls = [];
    const settings = { url: "http://127.0.0.1:3000/verify-email" };
    await sendFirebaseEmailWithFallback(async (value) => {
      calls.push(value);
      if (value === settings) {
        throw Object.assign(new Error("not allowlisted"), {
          code: "auth/unauthorized-continue-uri",
        });
      }
    }, settings);
    expect(calls).toEqual([settings, undefined]);
  });

  it("rethrows unrelated delivery errors", async () => {
    const error = Object.assign(new Error("quota"), { code: "auth/quota-exceeded" });
    await expect(
      sendFirebaseEmailWithFallback(async () => {
        throw error;
      }, { url: "http://localhost:3000/verify-email" })
    ).rejects.toBe(error);
  });
});
