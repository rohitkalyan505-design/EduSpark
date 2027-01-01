import { handleGetAssessmentAttemptReview } from "@/server/http/contentHandlers";
export async function GET(request, { params }) {
  const { attemptId } = await params;
  return handleGetAssessmentAttemptReview(request, attemptId);
}
