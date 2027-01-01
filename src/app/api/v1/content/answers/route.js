import { handleSubmitAnswer } from "@/server/http/contentHandlers";

export async function POST(request) {
  return handleSubmitAnswer(request);
}

