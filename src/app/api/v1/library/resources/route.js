import { handleListResources } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListResources(request); }
