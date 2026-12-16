import { handleCreateFacultyAssignment } from "@/server/http/authHandlers";

export async function POST(request) {
  return handleCreateFacultyAssignment(request);
}
