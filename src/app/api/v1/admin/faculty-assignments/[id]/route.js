import { handleUpdateFacultyAssignment } from "@/server/http/authHandlers";

export async function PATCH(request, context) {
  const { id } = await context.params;
  return handleUpdateFacultyAssignment(request, id);
}
