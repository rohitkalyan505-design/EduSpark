import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import * as userRepository from "@/server/repositories/userRepository";
import BookmarkDeleteButton from "@/components/student/BookmarkDeleteButton";

export const instant = false;
export const metadata = { title: "Bookmarks | EduSpark" };

function first(value) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

export default async function StudentBookmarksPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let bookmarks = [];
  let loadError = false;
  try {
    if (context.profile?.id) {
      bookmarks = await userRepository.listBookmarksByProfile(context.profile.id);
    }
  } catch {
    loadError = true;
  }

  return (
    <WorkspaceShell
      title="Bookmarks"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/bookmarks"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
    >
      {loadError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Bookmarks could not be loaded right now.
        </p>
      ) : bookmarks.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">
          No bookmarks yet. Save questions or resources from the Examination Library to
          find them here.
        </p>
      ) : (
        <ul className="space-y-2">
          {bookmarks.map((bookmark) => {
            const resource = first(bookmark.resources);
            const question = first(bookmark.questions);
            return (
              <li key={bookmark.id} className="rounded-lg border border-border-subtle bg-surface p-3 text-sm text-slate-700">
                <div className="flex items-start justify-between gap-2">
                  <span>{resource ? `Resource: ${resource.title}` : question ? `Question: ${String(question.prompt_text).slice(0, 80)}` : "Bookmark"}</span>
                  <BookmarkDeleteButton bookmarkId={bookmark.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WorkspaceShell>
  );
}
