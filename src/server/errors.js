/**
 * Safe application error type used across server auth and API layers.
 * Messages are intended to be safe to return to clients; internal details are
 * never attached to the HTTP envelope.
 */
export class AppError extends Error {
  /**
   * @param {string} code - Stable machine-readable error code.
   * @param {string} message - Safe human-readable message.
   * @param {{ status?: number, details?: Array<{ field?: string, message: string }> }} [options]
   */
  constructor(code, message, options = {}) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = options.status ?? 400;
    this.details = options.details ?? [];
  }
}

/**
 * Error thrown when required server configuration is missing.
 * Its message never includes credential values.
 */
export class ConfigurationError extends AppError {
  /**
   * @param {string} message - Safe description of the missing configuration.
   */
  constructor(message) {
    super("SERVICE_NOT_CONFIGURED", message, { status: 503 });
    this.name = "ConfigurationError";
  }
}

/**
 * Error thrown by repositories when a database operation fails.
 * Carries a non-sensitive category used by services to map safe responses.
 */
export class RepositoryError extends Error {
  /**
   * @param {string} category - One of: conflict, foreign_key, not_found, unknown.
   * @param {string} [message] - Internal description (not sent to clients).
   */
  constructor(category, message = "Repository operation failed") {
    super(message);
    this.name = "RepositoryError";
    this.category = category;
  }
}

