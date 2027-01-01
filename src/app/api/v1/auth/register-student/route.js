import { handleRegisterStudent } from "@/server/http/authHandlers";

export async function POST(request) {
  return handleRegisterStudent(request);
}

