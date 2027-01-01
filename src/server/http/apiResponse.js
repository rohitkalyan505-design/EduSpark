import { AppError } from "@/server/errors";

/**
 * Builds the standard EduSpark success envelope.
 * @param {unknown} data
 * @param {Record<string, unknown>} [meta]
 * @returns {Response}
 */
export function jsonSuccess(data, meta, headers, status = 200) {
  const body = { success: true, data };
  if (meta !== undefined) body.meta = meta;
  const response = Response.json(body, { status });
  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

/**
 * Builds the standard EduSpark error envelope without internal details.
 * @param {AppError} error
 * @returns {Response}
 */
export function jsonError(error) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  const code = error.code || "INTERNAL_ERROR";
  const message =
    status >= 500 && !(error instanceof AppError)
      ? "An unexpected error occurred."
      : error.message || "Request failed.";
  return Response.json(
    {
      success: false,
      error: {
        code,
        message,
        details: Array.isArray(error.details) ? error.details : [],
      },
    },
    { status }
  );
}

/**
 * Converts any thrown error into a safe JSON API response. Unknown errors are
 * logged server-side and reported as a generic 500 without stack traces.
 * @param {unknown} error
 * @returns {Response}
 */
export function handleApiError(error) {
  // Next.js uses these digests to bail out of prerendering when a handler reads
  // request data. They are framework control flow, not API errors.
  if (
    error?.digest === "NEXT_PRERENDER_INTERRUPTED" ||
    error?.digest === "DYNAMIC_SERVER_USAGE"
  ) {
    throw error;
  }

  if (error instanceof AppError) {
    return jsonError(error);
  }

  const repositoryCategory = error?.category;
  if (repositoryCategory === "conflict" || repositoryCategory === "foreign_key") {
    return jsonError(
      new AppError(
        repositoryCategory === "conflict" ? "CONFLICT" : "INVALID_REFERENCE",
        repositoryCategory === "conflict"
          ? "The requested record already exists."
          : "A referenced record does not exist.",
        { status: 409 }
      )
    );
  }

  if (repositoryCategory === "not_found") {
    return jsonError(
      new AppError("NOT_FOUND", "The requested record was not found.", {
        status: 404,
      })
    );
  }

  console.error("EduSpark API error", {
    name: error?.name || "Error",
    code: error?.code || null,
  });
  return jsonError(
    new AppError("INTERNAL_ERROR", "An unexpected error occurred.", {
      status: 500,
    })
  );
}

/**
 * Parses a JSON request body and validates it with a Zod schema.
 * @param {Request} request
 * @param {import("zod").ZodTypeAny} schema
 * @param {(error: import("zod").ZodError) => Array<{field: string, message: string}>} formatIssues
 * @returns {Promise<any>}
 */
export async function parseJsonWithSchema(request, schema, formatIssues) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw new AppError("INVALID_JSON", "Request body must be valid JSON.", {
      status: 400,
    });
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError("VALIDATION_ERROR", "Request validation failed.", {
      status: 400,
      details: formatIssues(result.error),
    });
  }
  return result.data;
}

/**
 * Creates a client-safe error for unauthenticated requests.
 * @param {string} [message]
 * @returns {AppError}
 */
export function unauthenticatedError(message = "Authentication is required.") {
  return new AppError("UNAUTHENTICATED", message, { status: 401 });
}

