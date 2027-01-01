import { handleDeleteBookmark } from "@/server/http/contentHandlers";
export async function DELETE(request, { params }) {
  const { id } = await params;
  return handleDeleteBookmark(request, id);
}

