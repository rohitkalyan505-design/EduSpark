import { handleListFacultyRequests } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleListFacultyRequests(request);
}

