import { handleListQuestions, handleSubmitQuestion } from "@/server/http/contentHandlers";

export async function GET(request) {
  return handleListQuestions(request);
}

export async function POST(request) {
  return handleSubmitQuestion(request);
}

