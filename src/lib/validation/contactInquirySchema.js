import { z } from "zod";

/**
 * Allowed inquiry categories for general platform contact submissions.
 */
export const INQUIRY_CATEGORIES = /** @type {const} */ ([
  "general",
  "support",
  "feedback",
]);

/**
 * @typedef {Object} ContactInquiryInput
 * @property {string} name - Sender's full name (2 to 100 characters).
 * @property {string} email - Sender's valid email address.
 * @property {"general" | "support" | "feedback"} category - Inquiry category.
 * @property {string} message - Inquiry message body (10 to 1000 characters).
 */

/**
 * Zod schema validating a general EduSpark contact inquiry payload.
 * Establishes the JSDoc + Zod validation pattern used across future forms and API routes.
 */
export const contactInquirySchema = z.object({
  name: z
    .string({
      required_error: "Name is required.",
      invalid_type_error: "Name must be a string.",
    })
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: z
    .string({
      required_error: "Email address is required.",
      invalid_type_error: "Email address must be a string.",
    })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  category: z.enum(INQUIRY_CATEGORIES, {
    error: "Category must be one of: general, support, feedback.",
  }),
  message: z
    .string({
      required_error: "Message is required.",
      invalid_type_error: "Message must be a string.",
    })
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(1000, "Message must be at most 1000 characters."),
});

/**
 * Validates unknown input against `contactInquirySchema` and returns
 * either parsed data or structured per-field error messages.
 * @param {unknown} input
 * @returns {{ success: true, data: ContactInquiryInput } | { success: false, fieldErrors: Record<string, string[]> }}
 */
export function validateContactInquiry(input) {
  const result = contactInquirySchema.safeParse(input);
  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }

  return {
    success: false,
    fieldErrors: result.error.flatten().fieldErrors,
  };
}

