import { handleLogout } from "@/server/http/authHandlers";

export async function POST(request) {
  return handleLogout(request);
}

