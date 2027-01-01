import { handleCreateSession, handleGetSessionStatus } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleGetSessionStatus(request);
}

export async function POST(request) {
  return handleCreateSession(request);
}
