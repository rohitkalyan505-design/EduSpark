import { handleAdminApprovals } from "@/server/http/contentHandlers";
export async function GET(request) { return handleAdminApprovals(request); }
export async function POST(request) { return handleAdminApprovals(request); }
export async function PATCH(request) { return handleAdminApprovals(request); }
