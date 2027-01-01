import { handleGetResource, handleUpdateResource } from "@/server/http/contentHandlers";

export async function GET(request, context) {
  const { id } = await context.params;
  return handleGetResource(request, id);
}

export async function PATCH(request, context) {
  const { id } = await context.params;
  return handleUpdateResource(request, id);
}
