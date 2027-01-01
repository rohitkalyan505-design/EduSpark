import { handleListUsers } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListUsers(request); }

