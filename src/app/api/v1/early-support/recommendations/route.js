import { handleEarlySupportRecommendations } from "@/server/http/contentHandlers";
export async function GET(request) { return handleEarlySupportRecommendations(request); }
