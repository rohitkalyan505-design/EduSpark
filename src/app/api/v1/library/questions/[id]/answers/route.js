import { handleGetQuestionAnswers } from "@/server/http/contentHandlers";
export async function GET(request, { params }) {
  const { id } = await params;
  return handleGetQuestionAnswers(request, id);
}
