import { handleSubmitResource } from "@/server/http/contentHandlers";
export async function POST(request) { return handleSubmitResource(request); }
