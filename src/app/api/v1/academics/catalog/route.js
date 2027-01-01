import { handleGetAcademicCatalog } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleGetAcademicCatalog(request);
}
