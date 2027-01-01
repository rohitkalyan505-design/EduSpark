import { handleListAuditLogs } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListAuditLogs(request); }

