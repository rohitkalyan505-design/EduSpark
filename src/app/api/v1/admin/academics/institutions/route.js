import {
  handleCreateAcademicEntity,
  handleListAcademicEntity,
} from "@/server/http/academicAdminHandlers";

export async function GET(request) {
  return handleListAcademicEntity(request, "institution");
}

export async function POST(request) {
  return handleCreateAcademicEntity(request, "institution");
}

