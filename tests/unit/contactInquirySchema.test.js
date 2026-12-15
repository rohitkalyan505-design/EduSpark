import { describe, expect, it } from "vitest";
import {
  contactInquirySchema,
  validateContactInquiry,
} from "@/lib/validation/contactInquirySchema";

describe("contactInquirySchema", () => {
  it("accepts and normalizes a valid contact inquiry", () => {
    const result = validateContactInquiry({
      name: "  Aarav Sharma  ",
      email: "  Aarav.Sharma@Example.com ",
      category: "support",
      message: "  I need help checking how to navigate study resources.  ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: "Aarav Sharma",
        email: "aarav.sharma@example.com",
        category: "support",
        message: "I need help checking how to navigate study resources.",
      });
    }
  });

  it("rejects missing required fields with clear per-field errors", () => {
    const result = validateContactInquiry({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.name?.length).toBeGreaterThan(0);
      expect(result.fieldErrors.email?.length).toBeGreaterThan(0);
      expect(result.fieldErrors.category?.length).toBeGreaterThan(0);
      expect(result.fieldErrors.message?.length).toBeGreaterThan(0);
    }
  });

  it("rejects invalid email addresses and unsupported categories", () => {
    const result = validateContactInquiry({
      name: "Priya",
      email: "not-an-email",
      category: "billing_override",
      message: "Valid length message for inquiry validation.",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.email).toContain(
        "Please enter a valid email address."
      );
      expect(result.fieldErrors.category?.length).toBeGreaterThan(0);
    }
  });

  it("rejects messages shorter than 10 characters and names shorter than 2 characters", () => {
    const parsed = contactInquirySchema.safeParse({
      name: "A",
      email: "student@example.com",
      category: "feedback",
      message: "Too short",
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      expect(fields.name).toContain("Name must be at least 2 characters.");
      expect(fields.message).toContain(
        "Message must be at least 10 characters."
      );
    }
  });
});
