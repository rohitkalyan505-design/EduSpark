import { handleUpdateMissingSubjectRequestStatus } from "@/server/http/contentHandlers";

export async function PATCH(request, context) {
  const { id } = await context.params;
  return handleUpdateMissingSubjectRequestStatus(request, id);
}
