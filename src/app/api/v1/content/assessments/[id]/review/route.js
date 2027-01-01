import { handleReviewAssessment } from "@/server/http/contentHandlers";

export async function PATCH(request, { params }) {
  const { id } = await params;
  return handleReviewAssessment(request, id);
}

