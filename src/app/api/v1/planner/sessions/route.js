import { handlePlannerSessions } from "@/server/http/contentHandlers";
export async function POST(request) { return handlePlannerSessions(request); }
