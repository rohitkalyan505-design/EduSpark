import { handleCreatePersonalExam } from "@/server/http/contentHandlers";
export async function POST(request) { return handleCreatePersonalExam(request); }

