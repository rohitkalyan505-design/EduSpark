import { handleListAssessments, handleSubmitAssessment } from "@/server/http/contentHandlers";

export async function GET(request) {
  return handleListAssessments(request);
}

export async function POST(request) {
  return handleSubmitAssessment(request);
}

