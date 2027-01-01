import { handleGetMissingSubjectRequestSignedUrl } from "@/server/http/contentHandlers";

export async function GET(request, context) {
  const { id } = await context.params;
  return handleGetMissingSubjectRequestSignedUrl(request, id);
}
