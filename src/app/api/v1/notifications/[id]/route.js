import { handleMarkNotificationRead } from "@/server/http/authHandlers";

export async function PATCH(request, { params }) {
  const { id } = await params;
  return handleMarkNotificationRead(request, id);
}

