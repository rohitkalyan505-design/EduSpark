import { handleListFacultyAssignments } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleListFacultyAssignments(request);
}

