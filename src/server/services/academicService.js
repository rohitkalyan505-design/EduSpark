import * as academicRepository from "@/server/repositories/academicRepository";

const STRUCTURE_CACHE_TTL_MS = 60_000;
let cachedStructure = null;
let cachedStructureAt = 0;
let inflightStructure = null;

/**
 * Invalidates the shared non-PII academic master structure cache.
 * Called automatically after administrator academic catalog mutations.
 */
export function invalidateAcademicStructureCache() {
  cachedStructure = null;
  cachedStructureAt = 0;
}

/**
 * Returns the active academic structure from the server-only Supabase client.
 * Caches only the shared, non-user-specific master structure for 60 seconds
 * when called with the default repository (tests injecting mocks bypass cache).
 * @param {any} [repo]
 */
export async function getAcademicStructureService(repo) {
  if (repo) {
    return repo.listActiveAcademicStructure();
  }

  const now = Date.now();
  if (cachedStructure && now - cachedStructureAt < STRUCTURE_CACHE_TTL_MS) {
    return cachedStructure;
  }

  if (inflightStructure) {
    return inflightStructure;
  }

  inflightStructure = academicRepository
    .listActiveAcademicStructure()
    .then((data) => {
      cachedStructure = data;
      cachedStructureAt = Date.now();
      return data;
    })
    .finally(() => {
      inflightStructure = null;
    });

  return inflightStructure;
}

/**
 * Returns offering summaries for the supplied subject offering ids.
 * @param {string[]} offeringIds
 * @param {any} [repo]
 */
export async function getSubjectOfferingSummariesByIdsService(offeringIds, repo) {
  const resolvedRepo = repo || academicRepository;
  return resolvedRepo.listSubjectOfferingSummariesByIds(offeringIds);
}

export async function getAcademicCatalogService(repo) {
  const resolvedRepo = repo || academicRepository;
  return resolvedRepo.listAcademicCatalog();
}
