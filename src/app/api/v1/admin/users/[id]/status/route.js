import { handleUpdateUserStatus } from "@/server/http/contentHandlers";
export async function PATCH(request, { params }) {
  const { id } = await params;
  return handleUpdateUserStatus(request, id);
}

