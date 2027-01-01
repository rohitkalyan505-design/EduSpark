import { handleSubmitPracticeAnswer } from "@/server/http/contentHandlers";
export async function POST(request) { return handleSubmitPracticeAnswer(request); }

