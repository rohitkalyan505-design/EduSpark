import { handleGetAcademicOverview } from "@/server/http/academicAdminHandlers";

export async function GET(request) {
  return handleGetAcademicOverview(request);
}

