import { handleGetAcademicStructure } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleGetAcademicStructure(request);
}

