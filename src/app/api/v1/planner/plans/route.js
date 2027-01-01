import { handlePlannerPlans } from "@/server/http/contentHandlers";
export async function GET(request) { return handlePlannerPlans(request); }
export async function PATCH(request) { return handlePlannerPlans(request); }
