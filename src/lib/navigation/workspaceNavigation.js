const STUDENT_NAVIGATION = [
  { key: "student-dashboard", label: "Dashboard", href: "/student/dashboard", enabled: true },
  { key: "student-subjects", label: "My Subjects", href: "/student/subjects", enabled: true },
  { key: "student-library", label: "Examination Library", href: "/student/library", enabled: true },
  { key: "student-practice", label: "Practice", href: "/student/practice", enabled: true },
  { key: "student-early-support", label: "Academic Early-Support", href: "/student/progress", enabled: true },
  { key: "student-planner", label: "Study Planner", href: "/student/planner", enabled: true },
  { key: "student-progress", label: "My Progress", href: "/student/progress", enabled: true },
  { key: "student-bookmarks", label: "Bookmarks", href: "/student/bookmarks", enabled: true },
  { key: "student-notifications", label: "Notifications", href: "/student/notifications", enabled: true },
  { key: "student-profile", label: "My Profile", href: "/student/profile", enabled: true },
  { key: "student-settings", label: "Settings", href: "/student/settings", enabled: true },
  { key: "student-help", label: "Help and Support", href: "/student/help", enabled: true },
  { key: "student-advanced", label: "Advanced AI Tutor", href: null, enabled: false, description: "Advanced AI tutoring is planned for a future release." },
];

const FACULTY_NAVIGATION = [
  { key: "faculty-dashboard", label: "Dashboard", href: "/faculty/dashboard", enabled: true },
  { key: "faculty-subjects", label: "My Assigned Subjects", href: "/faculty/dashboard#assigned-subjects", enabled: true },
  { key: "faculty-resources", label: "Academic Resource Management", href: "/faculty/resources", enabled: true },
  { key: "faculty-profile", label: "Profile", href: "/faculty/profile", enabled: true },
  { key: "faculty-settings", label: "Settings", href: "/faculty/settings", enabled: true },
  { key: "faculty-help", label: "Help and Support", href: "/faculty/help", enabled: true },
  { key: "faculty-notifications", label: "Notifications", href: null, enabled: false, description: "Notifications are available from the student workspace." },
];

const ADMIN_NAVIGATION = [
  { key: "admin-dashboard", label: "Overview", href: "/admin/dashboard", enabled: true },
  { key: "admin-academics", label: "Academic Management", href: "/admin/academics", enabled: true, matchPrefix: true },
  { key: "admin-faculty-requests", label: "Faculty Requests", href: "/admin/faculty-requests", enabled: true },
  { key: "admin-subject-requests", label: "Subject Requests", href: "/admin/subject-requests", enabled: true },
  { key: "admin-resources", label: "Resource Management", href: "/admin/resources", enabled: true },
  { key: "admin-content-approvals", label: "Content Approval Queue", href: "/admin/content-approvals", enabled: true },
  { key: "admin-users", label: "Student & Faculty Management", href: "/admin/users", enabled: true },
  { key: "admin-audit-logs", label: "Security & Audit Logs", href: "/admin/audit-logs", enabled: true },
  { key: "admin-settings", label: "Website Settings", href: "/admin/settings", enabled: true },
  { key: "admin-help", label: "Help and Support", href: "/admin/help", enabled: true },
  { key: "admin-advanced", label: "Advanced Analytics", href: null, enabled: false, description: "Advanced analytics are planned for a future release." },
];

const NAVIGATION_BY_ROLE = {
  student: STUDENT_NAVIGATION,
  faculty: FACULTY_NAVIGATION,
  admin: ADMIN_NAVIGATION,
};

export function getWorkspaceNavigation(role) {
  const items = NAVIGATION_BY_ROLE[role] || [];
  return items.map((item) => ({ ...item }));
}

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

const HOME_BY_ROLE = {
  student: "/student/dashboard",
  faculty: "/faculty/dashboard",
  admin: "/admin/dashboard",
};

/**
 * Resolves the role-aware logo destination inside workspaces.
 * @param {"student" | "faculty" | "admin" | null | undefined} role
 * @param {string} [fallbackHref]
 * @returns {string}
 */
export function getWorkspaceHomeHref(role, fallbackHref = "/") {
  if (role && HOME_BY_ROLE[role]) return HOME_BY_ROLE[role];
  return fallbackHref || "/";
}
