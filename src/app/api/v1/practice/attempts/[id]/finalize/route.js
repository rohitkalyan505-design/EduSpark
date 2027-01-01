import { handleFinalizePracticeAttempt } from "@/server/http/contentHandlers";
export async function POST(request, { params }) {
  const { id } = await params;
  return handleFinalizePracticeAttempt(request, id);
}

