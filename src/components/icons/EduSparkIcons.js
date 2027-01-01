/**
 * Consistent 24x24 outline SVG icon system for EduSpark.
 * All icons share a single geometric stroke style (strokeWidth 1.75, round caps/joins).
 */

function createIcon(paths) {
  return function OutlineIcon({ className = "h-5 w-5", strokeWidth = 1.75, ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const UserIcon = createIcon(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </>
);

export const UserPlusIcon = createIcon(
  <>
    <circle cx="9.5" cy="8" r="3.5" />
    <path d="M3.5 20a6 6 0 0 1 12 0" />
    <path d="M18.5 8v6" />
    <path d="M15.5 11h6" />
  </>
);

export const UserCircleIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="9.5" r="2.75" />
    <path d="M7 18.2a5.5 5.5 0 0 1 10 0" />
  </>
);

export const HomeIcon = createIcon(
  <>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-5.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V21h3.5a1 1 0 0 0 1-1V9.5" />
  </>
);

export const MenuIcon = createIcon(
  <>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </>
);

export const CloseIcon = createIcon(
  <>
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  </>
);

export const BookOpenIcon = createIcon(
  <>
    <path d="M2.5 6.5A2.5 2.5 0 0 1 5 4h5a2.5 2.5 0 0 1 2 1 2.5 2.5 0 0 1 2-1h5a2.5 2.5 0 0 1 2.5 2.5v11.2a.8.8 0 0 1-.9.8c-1.8-.3-4.6-.4-7.1.6a2.3 2.3 0 0 0-1.5 1.4 2.3 2.3 0 0 0-1.5-1.4c-2.5-1-5.3-.9-7.1-.6a.8.8 0 0 1-.9-.8V6.5Z" />
    <path d="M12 5v15.5" />
  </>
);

export const BookIcon = createIcon(
  <>
    <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22V4.5Z" />
    <path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H19" />
    <path d="M9 7h6" />
  </>
);

export const FolderDocIcon = createIcon(
  <>
    <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11Z" />
    <path d="M8.5 12h7" />
    <path d="M8.5 15.5h4.5" />
  </>
);

export const SearchIcon = createIcon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </>
);

export const CalendarIcon = createIcon(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M8 3v3.5" />
    <path d="M16 3v3.5" />
    <path d="M3.5 9.5h17" />
    <path d="M8 13.5h3" />
    <path d="M13 13.5h3" />
    <path d="M8 17h5" />
  </>
);

export const ClipboardCheckIcon = createIcon(
  <>
    <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
    <path d="M9 4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5v1H9v-1Z" />
    <path d="m9 13 2 2 4-4" />
  </>
);

export const ChartBarIcon = createIcon(
  <>
    <path d="M4 19.5h16" />
    <rect x="5.5" y="12" width="3" height="5" rx="0.8" />
    <rect x="10.5" y="8.5" width="3" height="8.5" rx="0.8" />
    <rect x="15.5" y="5" width="3" height="12" rx="0.8" />
  </>
);

export const TargetIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </>
);

export const LayoutGridIcon = createIcon(
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </>
);

export const SettingsIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2" />
    <path d="M12 18.5v2" />
    <path d="M5.6 5.6l1.4 1.4" />
    <path d="M17 17l1.4 1.4" />
    <path d="M3.5 12h2" />
    <path d="M18.5 12h2" />
    <path d="M5.6 18.4 7 17" />
    <path d="M17 7l1.4-1.4" />
  </>
);

export const BellIcon = createIcon(
  <>
    <path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5Z" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </>
);

export const HelpCircleIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7" />
    <circle cx="12" cy="17.2" r=".7" fill="currentColor" />
  </>
);

export const BookmarkIcon = createIcon(
  <>
    <path d="M6.5 4.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5V20l-5.5-3.5L6.5 20V4.5Z" />
  </>
);

export const ArrowLeftIcon = createIcon(
  <>
    <path d="M19 12H5" />
    <path d="m11 6-6 6 6 6" />
  </>
);

export const ArrowRightIcon = createIcon(
  <>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </>
);

export const ArrowUpIcon = createIcon(
  <>
    <path d="M12 19V5" />
    <path d="m6 11 6-6 6 6" />
  </>
);

export const LogOutIcon = createIcon(
  <>
    <path d="M10 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h4" />
    <path d="M14.5 16.5 19 12l-4.5-4.5" />
    <path d="M19 12H9.5" />
  </>
);

export const ShieldCheckIcon = createIcon(
  <>
    <path d="M12 3.5 5 6.5v5.8c0 4.5 3 7.5 7 8.7 4-1.2 7-4.2 7-8.7V6.5l-7-3Z" />
    <path d="m9.2 12 2 2 3.8-4" />
  </>
);

export const CpuIcon = createIcon(
  <>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
    <rect x="10" y="10" width="4" height="4" rx="0.5" />
    <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
  </>
);

export const SignalChipIcon = createIcon(
  <>
    <path d="M4.5 18V8.5a2 2 0 0 1 2-2H17.5a2 2 0 0 1 2 2V18" />
    <path d="M8.5 11.5a3.5 3.5 0 0 1 7 0" />
    <path d="M10.5 14a1.5 1.5 0 0 1 3 0" />
    <path d="M3 18h18" />
  </>
);

export const SparkNetworkIcon = createIcon(
  <>
    <circle cx="12" cy="6" r="2.2" />
    <circle cx="6" cy="17.5" r="2.2" />
    <circle cx="18" cy="17.5" r="2.2" />
    <path d="M10.8 7.9 7.2 15.6" />
    <path d="m13.2 7.9 3.6 7.7" />
    <path d="M8.2 17.5h7.6" />
  </>
);

export const DatabaseIcon = createIcon(
  <>
    <ellipse cx="12" cy="6.5" rx="7" ry="2.8" />
    <path d="M5 6.5v5.2c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6.5" />
    <path d="M5 11.7v5.5c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-5.5" />
  </>
);

export const MailIcon = createIcon(
  <>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
    <path d="m4.5 7 7.5 5.5L19.5 7" />
  </>
);

export const ClockIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>
);
