import WorkspaceShell from "@/components/layout/WorkspaceShell";
import ServiceUnavailable from "@/components/layout/ServiceUnavailable";
import { requirePageUser } from "@/server/auth/pageAuth";
import { getAcademicCatalogService } from "@/server/services/academicService";
import { listResourcesService } from "@/server/services/contentService";
import { listBookmarksByProfile } from "@/server/repositories/userRepository";
import StudentLibraryBrowser from "@/components/student/StudentLibraryBrowser";

export const instant = false;
export const metadata = { title: "Examination Preparation Library | EduSpark" };

export default async function StudentLibraryPage() {
  const state = await requirePageUser({ allowedRoles: ["student"] });
  if (state.status === "config_missing") return <ServiceUnavailable />;
  const { context } = state;

  let catalog = null;
  let resources = [];
  let bookmarkedIds = [];
  let error = false;
  try {
    const [catalogData, resourcesResult, bookmarks] = await Promise.all([
      getAcademicCatalogService(),
      listResourcesService({ context, filters: {}, deps: undefined }),
      listBookmarksByProfile(context.profile.id).catch(() => []),
    ]);
    catalog = catalogData;
    resources = resourcesResult.items || [];
    bookmarkedIds = (bookmarks || []).map((b) => b.resource_id).filter(Boolean);
  } catch {
    error = true;
  }

  return (
    <WorkspaceShell
      title="Examination Preparation Library"
      roleLabel="Student Workspace"
      role="student"
      activePath="/student/library"
      userEmail={context.profile.email}
      userName={context.profile.full_name}
      wide
    >
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Library catalog could not be loaded right now.
        </p>
      ) : (
        <StudentLibraryBrowser
          offerings={catalog?.offerings || []}
          unitsByOffering={catalog?.unitsByOffering || {}}
          topicsByUnit={catalog?.topicsByUnit || {}}
          resources={resources}
          initialBookmarkedIds={bookmarkedIds}
          studentPlacement={
            context.studentProfile
              ? {
                  departmentId: context.studentProfile.department_id,
                  regulationId: context.studentProfile.regulation_id,
                  academicYearId: context.studentProfile.academic_year_id,
                  semesterId: context.studentProfile.semester_id,
                }
              : null
          }
        />
      )}
    </WorkspaceShell>
  );
}
