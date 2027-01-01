import { handleListQuestions } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListQuestions(request); }
