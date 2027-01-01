import { z } from "zod";
import {
  ACADEMIC_ENTITY_SCHEMAS,
  formatAcademicZodIssues,
} from "@/lib/validation/academicAdminSchemas";
import { getDefaultAuthDeps, authenticateRequest } from "@/server/auth/context";
import { handleApiError, jsonSuccess, parseJsonWithSchema } from "@/server/http/apiResponse";
import { AppError } from "@/server/errors";
import { assertAdmin } from "@/server/policies/authPolicies";
import * as defaultAcademicAdminRepository from "@/server/repositories/academicAdminRepository";
import {
  createAcademicEntityService,
  getAcademicEntityService,
  getAcademicOptionsService,
  getAcademicOverviewService,
  listAcademicEntitiesService,
  updateAcademicEntityService,
} from "@/server/services/academicAdminService";

const uuidSchema = z.string().uuid("Identifier must be a valid UUID.");
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * Builds default server dependencies for administrator academic catalog routes.
 * @returns {{ auth: any, repo: any, academicRepo: any }}
 */
export function getDefaultAcademicAdminDeps() {
  return {
    ...getDefaultAuthDeps(),
    academicRepo: defaultAcademicAdminRepository,
  };
}

function getEntitySchemas(entity) {
  const schemas = ACADEMIC_ENTITY_SCHEMAS[entity];
  if (!schemas) {
    throw new AppError("NOT_FOUND", "The requested academic resource was not found.", {
      status: 404,
    });
  }
  return schemas;
}

function parseListQuery(request, schema) {
  const url = new URL(request.url);
  const queryInput = Object.fromEntries(url.searchParams.entries());
  const result = schema.safeParse(queryInput);
  if (!result.success) {
    throw new AppError("VALIDATION_ERROR", "Query validation failed.", {
      status: 400,
      details: formatAcademicZodIssues(result.error),
    });
  }
  return result.data;
}

function paginationMeta({ page, pageSize, total }) {
  return {
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

/**
 * GET /api/v1/admin/academics/overview
 * Returns real database counts for the academic catalog overview.
 */
export async function handleGetAcademicOverview(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    const result = await getAcademicOverviewService({ context, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/admin/academics/options
 * Returns relation choices for administrator academic forms.
 */
export async function handleGetAcademicOptions(request, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    const result = await getAcademicOptionsService({ context, deps: resolvedDeps });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/admin/academics/:entity
 * Lists an academic entity with pagination, search and filters.
 */
export async function handleListAcademicEntity(request, entity, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    const schemas = getEntitySchemas(entity);
    const query = parseListQuery(request, schemas.query);
    const result = await listAcademicEntitiesService({
      context,
      entity,
      query,
      deps: resolvedDeps,
    });
    return jsonSuccess(
      { items: result.items },
      paginationMeta(result),
      NO_STORE_HEADERS
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/admin/academics/:entity/:id
 * Returns one academic entity detail.
 */
export async function handleGetAcademicEntity(request, entity, requestId, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    getEntitySchemas(entity);
    const idResult = uuidSchema.safeParse(requestId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid academic record id.", {
        status: 400,
      });
    }
    const result = await getAcademicEntityService({
      context,
      entity,
      id: idResult.data,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/admin/academics/:entity
 * Creates one academic entity. Administrator role is enforced server-side.
 */
export async function handleCreateAcademicEntity(request, entity, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    const schemas = getEntitySchemas(entity);
    const body = await parseJsonWithSchema(
      request,
      schemas.create,
      formatAcademicZodIssues
    );
    const result = await createAcademicEntityService({
      context,
      entity,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/v1/admin/academics/:entity/:id
 * Updates one academic entity, including isActive where the table supports it.
 */
export async function handleUpdateAcademicEntity(request, entity, requestId, deps) {
  try {
    const resolvedDeps = deps || getDefaultAcademicAdminDeps();
    const context = await authenticateRequest(request, resolvedDeps);
    assertAdmin(context);
    const schemas = getEntitySchemas(entity);
    const idResult = uuidSchema.safeParse(requestId);
    if (!idResult.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid academic record id.", {
        status: 400,
      });
    }
    const body = await parseJsonWithSchema(
      request,
      schemas.update,
      formatAcademicZodIssues
    );
    const result = await updateAcademicEntityService({
      context,
      entity,
      id: idResult.data,
      input: body,
      deps: resolvedDeps,
    });
    return jsonSuccess(result, undefined, NO_STORE_HEADERS);
  } catch (error) {
    return handleApiError(error);
  }
}

