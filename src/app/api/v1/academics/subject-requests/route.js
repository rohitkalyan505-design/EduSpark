import {
  handleListMissingSubjectRequests,
  handleSubmitMissingSubjectRequest,
} from "@/server/http/contentHandlers";

export async function GET(request) {
  return handleListMissingSubjectRequests(request);
}

export async function POST(request) {
  return handleSubmitMissingSubjectRequest(request);
}
