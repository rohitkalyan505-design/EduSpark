import * as academicRepository from "@/server/repositories/academicRepository";

/**
 * Returns the active academic structure from the server-only Supabase client.
 * @param {any} [repo]
 */
export async function getAcademicStructureService(repo) {
  const resolvedRepo = repo || academicRepository;
  return resolvedRepo.listActiveAcademicStructure();
}
