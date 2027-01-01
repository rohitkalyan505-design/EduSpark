import Link from "next/link";
import { ACADEMIC_ADMIN_SECTIONS } from "@/components/admin/academic/academicAdminSections";

/**
 * Section navigation shared by every administrator academic management page.
 * @param {{ active: string }} props
 */
export default function AdminAcademicNav({ active }) {
  return (
    <nav aria-label="Academic management sections" className="rounded-xl border border-border-subtle bg-background p-3">
      <ul className="flex flex-wrap gap-1.5">
        {ACADEMIC_ADMIN_SECTIONS.map((section) => {
          const isActive = section.href === active;
          return (
            <li key={section.key}>
              <Link
                href={section.href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "inline-flex rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                    : "inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-surface"
                }
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

