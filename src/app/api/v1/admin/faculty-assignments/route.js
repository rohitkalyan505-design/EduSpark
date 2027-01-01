import {
  handleCreateFacultyAssignment,
  handleListAdminFacultyAssignments,
} from "@/server/http/authHandlers";

export async function GET(request) {
  return handleListAdminFacultyAssignments(request);
}

export async function POST(request) {
  return handleCreateFacultyAssignment(request);
}
