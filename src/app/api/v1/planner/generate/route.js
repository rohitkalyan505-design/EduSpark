import { handleGenerateStudyPlan } from "@/server/http/contentHandlers";
export async function POST(request) { return handleGenerateStudyPlan(request); }

