import {
  handleCreateAcademicEntity,
  handleListAcademicEntity,
} from "@/server/http/academicAdminHandlers";

export async function GET(request) {
  return handleListAcademicEntity(request, "subjectOffering");
}

export async function POST(request) {
  return handleCreateAcademicEntity(request, "subjectOffering");
}

