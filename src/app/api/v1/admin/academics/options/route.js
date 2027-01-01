import { handleGetAcademicOptions } from "@/server/http/academicAdminHandlers";

export async function GET(request) {
  return handleGetAcademicOptions(request);
}

