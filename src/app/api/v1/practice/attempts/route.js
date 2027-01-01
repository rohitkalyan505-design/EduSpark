import { handleStartPracticeAttempt } from "@/server/http/contentHandlers";
export async function POST(request) { return handleStartPracticeAttempt(request); }

