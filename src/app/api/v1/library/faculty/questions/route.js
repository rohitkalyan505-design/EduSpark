import { handleSubmitQuestion } from "@/server/http/contentHandlers";
export async function POST(request) { return handleSubmitQuestion(request); }
