import * as academicRepository from "@/server/repositories/academicRepository";

/**
 * Returns the active academic structure from the server-only Supabase client.
 * @param {any} [repo]
 */
export async function getAcademicStructureService(repo) {
  const resolvedRepo = repo || academicRepository;
  return resolvedRepo.listActiveAcademicStructure();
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
