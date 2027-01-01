import { handleFacultyStudentProgress } from "@/server/http/contentHandlers";
export async function GET(request) { return handleFacultyStudentProgress(request); }
