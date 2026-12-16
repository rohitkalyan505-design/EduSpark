import { handleCreateSession } from "@/server/http/authHandlers";

export async function POST(request) {
  return handleCreateSession(request);
}
