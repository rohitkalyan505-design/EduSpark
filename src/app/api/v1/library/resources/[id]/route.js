import { handleGetResource } from "@/server/http/contentHandlers";
export async function GET(request, { params }) {
  const { id } = await params;
  return handleGetResource(request, id);
}
