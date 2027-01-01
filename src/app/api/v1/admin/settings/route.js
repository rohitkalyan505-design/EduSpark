import { handleListSystemSettings, handleUpdateSystemSetting } from "@/server/http/contentHandlers";
export async function GET(request) { return handleListSystemSettings(request); }
export async function POST(request) { return handleUpdateSystemSetting(request); }

