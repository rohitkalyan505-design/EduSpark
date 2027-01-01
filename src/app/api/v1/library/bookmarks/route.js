import { handleListBookmarks, handleCreateBookmark } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListBookmarks(request); }
export async function POST(request) { return handleCreateBookmark(request); }
