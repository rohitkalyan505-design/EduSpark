import { handleGetMe } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleGetMe(request);
}

