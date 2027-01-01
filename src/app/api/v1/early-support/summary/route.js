import { handleEarlySupportSummary } from "@/server/http/contentHandlers";
export async function GET(request) { return handleEarlySupportSummary(request); }
