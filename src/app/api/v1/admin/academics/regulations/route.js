import {
  handleCreateAcademicEntity,
  handleListAcademicEntity,
} from "@/server/http/academicAdminHandlers";

export async function GET(request) {
  return handleListAcademicEntity(request, "regulation");
}

export async function POST(request) {
  return handleCreateAcademicEntity(request, "regulation");
}

