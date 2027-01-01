import { handleCreateBookmark } from "@/server/http/contentHandlers";
export async function POST(request) { return handleCreateBookmark(request); }

