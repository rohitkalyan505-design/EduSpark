import { handleLibraryReport } from "@/server/http/contentHandlers";
export async function POST(request) { return handleLibraryReport(request); }
