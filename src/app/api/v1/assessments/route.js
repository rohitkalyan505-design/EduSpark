import { handleListAssessments } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListAssessments(request); }
