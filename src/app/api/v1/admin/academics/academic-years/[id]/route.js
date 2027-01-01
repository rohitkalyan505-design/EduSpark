import {
  handleGetAcademicEntity,
  handleUpdateAcademicEntity,
} from "@/server/http/academicAdminHandlers";

export async function GET(request, context) {
  const { id } = await context.params;
  return handleGetAcademicEntity(request, "academicYear", id);
}

export async function PATCH(request, context) {
  const { id } = await context.params;
  return handleUpdateAcademicEntity(request, "academicYear", id);
}

