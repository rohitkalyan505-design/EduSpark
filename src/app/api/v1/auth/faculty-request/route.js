import { handleFacultyRequest } from "@/server/http/authHandlers";

export async function POST(request) {
  return handleFacultyRequest(request);
}

