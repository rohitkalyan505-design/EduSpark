import { handleListNotifications, handleMarkAllNotificationsRead } from "@/server/http/authHandlers";

export async function GET(request) {
  return handleListNotifications(request);
}

export async function POST(request) {
  return handleMarkAllNotificationsRead(request);
}

