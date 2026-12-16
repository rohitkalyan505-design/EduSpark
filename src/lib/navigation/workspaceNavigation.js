const STUDENT_NAVIGATION = [
  {
    key: "student-dashboard",
    label: "Dashboard",
    href: "/student/dashboard",
    enabled: true,
  },
  {
    key: "student-subjects",
    label: "My Subjects",
    href: null,
    enabled: false,
    description: "Subject workspaces arrive in a later phase.",
  },
  {
    key: "student-library",
    label: "Examination Library",
    href: null,
    enabled: false,
    description: "The Examination Preparation Library is planned for a later phase.",
  },
  {
    key: "student-early-support",
    label: "Academic Early-Support",
    href: null,
    enabled: false,
    description: "Topic-level early support is planned for a later phase.",
  },
  {
    key: "student-planner",
    label: "Study Planner",
    href: null,
    enabled: false,
    description: "The personal study planner is planned for a later phase.",
  },
  {
    key: "student-progress",
    label: "My Progress",
    href: null,
    enabled: false,
    description: "Progress tracking is planned for a later phase.",
  },
  {
    key: "student-bookmarks",
    label: "Bookmarks",
    href: null,
    enabled: false,
    description: "Bookmarks are planned for a later phase.",
  },
  {
    key: "student-notifications",
    label: "Notifications",
    href: null,
    enabled: false,
    description: "Notifications are planned for a later phase.",
  },
  {
    key: "student-profile",
    label: "My Profile",
    href: null,
    enabled: false,
    description: "Profile editing is planned for a later phase.",
  },
  {
    key: "student-help",
    label: "Help and Support",
    href: null,
    enabled: false,
    description: "Account help tools are planned for a later phase.",
  },
];

const FACULTY_NAVIGATION = [
  {
    key: "faculty-dashboard",
    label: "Dashboard",
    href: "/faculty/dashboard",
    enabled: true,
  },
  {
    key: "faculty-subjects",
    label: "My Assigned Subjects",
    href: null,
    enabled: false,
    description: "Assigned subject workspaces are planned for a later phase.",
  },
  {
    key: "faculty-resources",
    label: "Academic Resource Management",
    href: null,
    enabled: false,
    description: "Resource upload and management are planned for a later phase.",
  },
  {
    key: "faculty-question-papers",
    label: "Question Paper Management",
    href: null,
    enabled: false,
    description: "Question paper management is planned for a later phase.",
  },
  {
    key: "faculty-important-questions",
    label: "Important Questions",
    href: null,
    enabled: false,
    description: "Important-question curation is planned for a later phase.",
  },
  {
    key: "faculty-answers",
    label: "Answer & Explanation Management",
    href: null,
    enabled: false,
    description: "Answer and explanation authoring is planned for a later phase.",
  },
  {
    key: "faculty-assessments",
    label: "Practice Assessment Management",
    href: null,
    enabled: false,
    description: "Practice assessment authoring is planned for a later phase.",
  },
  {
    key: "faculty-reviews",
    label: "Content Verification & Status",
    href: null,
    enabled: false,
    description: "Content review status is planned for a later phase.",
  },
  {
    key: "faculty-student-progress",
    label: "Assigned Student Progress",
    href: null,
    enabled: false,
    description: "Authorized student progress views are planned for a later phase.",
  },
  {
    key: "faculty-notifications",
    label: "Notifications",
    href: null,
    enabled: false,
    description: "Notifications are planned for a later phase.",
  },
  {
    key: "faculty-profile",
    label: "Profile",
    href: null,
    enabled: false,
    description: "Profile editing is planned for a later phase.",
  },
];

const ADMIN_NAVIGATION = [
  {
    key: "admin-dashboard",
    label: "Overview",
    href: "/admin/dashboard",
    enabled: true,
  },
  {
    key: "admin-academics",
    label: "Academic Management",
    href: "/admin/academics",
    enabled: true,
    matchPrefix: true,
  },
  {
    key: "admin-faculty-requests",
    label: "Faculty Requests",
    href: "/admin/faculty-requests",
    enabled: true,
  },
  {
    key: "admin-content-approvals",
    label: "Content Approval Queue",
    href: null,
    enabled: false,
    description: "Content approval is planned for a later phase.",
  },
  {
    key: "admin-users",
    label: "Student & Faculty Management",
    href: null,
    enabled: false,
    description: "Account management is planned for a later phase.",
  },
  {
    key: "admin-payments",
    label: "Payment Management",
    href: null,
    enabled: false,
    description: "Payment operations are planned for a later phase.",
  },
  {
    key: "admin-audit-logs",
    label: "Security & Audit Logs",
    href: null,
    enabled: false,
    description: "Audit log viewing is planned for a later phase.",
  },
  {
    key: "admin-settings",
    label: "Website Settings",
    href: null,
    enabled: false,
    description: "Website settings are planned for a later phase.",
  },
];

const NAVIGATION_BY_ROLE = {
  student: STUDENT_NAVIGATION,
  faculty: FACULTY_NAVIGATION,
  admin: ADMIN_NAVIGATION,
};

/**
 * Returns a copy of the role-specific navigation items. Unknown roles get no
 * navigation items.
 * @param {string | null | undefined} role
 * @returns {Array<{ key: string, label: string, href: string | null, enabled: boolean, description?: string, matchPrefix?: boolean }>}
 */
export function getWorkspaceNavigation(role) {
  const items = NAVIGATION_BY_ROLE[role] || [];
  return items.map((item) => ({ ...item }));
}

/**
 * Resolves the active navigation key for a trusted role and current path.
 * Exact matches win; prefix matches use the longest matching href.
 * @param {string | null | undefined} role
 * @param {string | null | undefined} activePath
 * @returns {string | null}
 */
export function resolveActiveNavigationKey(role, activePath) {
  if (!activePath) return null;
  const items = getWorkspaceNavigation(role).filter((item) => item.enabled && item.href);
  const exact = items.find((item) => item.href === activePath);
  if (exact) return exact.key;

  const prefixMatches = items
    .filter(
      (item) =>
        item.matchPrefix &&
        (activePath === item.href || activePath.startsWith(`${item.href}/`))
    )
    .sort((left, right) => right.href.length - left.href.length);
  return prefixMatches[0]?.key || null;
}

export const WORKSPACE_ROLE_KEYS = Object.freeze(["student", "faculty", "admin"]);
