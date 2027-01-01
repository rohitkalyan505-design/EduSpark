import { handleSubmitAssessmentAttempt } from "@/server/http/contentHandlers";
export async function POST(request, { params }) {
  const { attemptId } = await params;
  return handleSubmitAssessmentAttempt(request, attemptId);
}
