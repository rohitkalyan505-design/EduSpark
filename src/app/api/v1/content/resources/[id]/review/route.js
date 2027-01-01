import { handleReviewResource } from "@/server/http/contentHandlers";

export async function PATCH(request, { params }) {
  const { id } = await params;
  return handleReviewResource(request, id);
}

