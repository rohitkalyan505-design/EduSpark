import { handleListResources, handleSubmitResource } from "@/server/http/contentHandlers";

export async function GET(request) {
  return handleListResources(request);
}

export async function POST(request) {
  return handleSubmitResource(request);
}

