# EduSpark — Final HOD Demonstration Readiness Report

**Date:** December 19, 2026  
**Project:** `C:\Users\vishn\Desktop\Resume-building\EduSpark`  
**Branch:** `master` (no commits or pushes performed)  
**Target Demonstration:** CMR Engineering College HOD Walkthrough

---

## 1. Initial Problems Identified

1. **Academic Onboarding Blocker**: After email verification, the Student Onboarding screen (`/onboarding`) and Faculty Access Request screen (`/faculty-request`) showed empty, non-clickable dropdowns and displayed `Institution must be a valid UUID.` / `Department must be a valid UUID.` on submission.
2. **Provisioned Administrator Screenshot Confusion**: The supplied screenshot appeared to show the provisioned administrator email on `/onboarding`.
3. **Logo Navigation & Session Perception Issue**: Clicking the EduSpark logo inside an authenticated workspace navigated to `/` (the public landing page), which always displayed `Login` and `Get Started`, making authenticated users think they had been logged out.
4. **Pending Faculty Routing Bug**: Verified faculty applicants with a pending `faculty_requests` row and no `profiles` row yet were redirected to `/onboarding` (Student Onboarding) instead of `/faculty-status`.
5. **Public Website Overload**: Public pages contained internal phased-development notes, repeated descriptions, technical implementation notes, and a prominent `₹59` pricing section unsuitable for an HOD demonstration.
6. **Navigation, Scrolling, and Back-to-Top**: No global Back-to-Top button existed, anchored headings lacked scroll-margin offsets under the sticky header, and smooth-scroll reduced-motion handling needed verification.
7. **Portal Usability Gaps**: Faculty Resource Management asked for a raw `Subject offering ID` UUID, Admin Faculty Requests showed raw Institution/Department UUIDs, Student/Faculty profiles omitted resolved academic labels, Student Planner did not load saved plans on mount, and Admin User Management allowed suspending administrator accounts.

---

## 2. Root Causes Discovered

1. **Empty Academic Master Tables & Mandatory Regulation Constraint**:
   - Inspection of the live Supabase PostgreSQL database (`dlyoaphuyclcxddigedj`) confirmed `0` rows across all academic master tables (`institutions`, `departments`, `academic_programs`, `regulations`, `academic_years`, `semesters`, `subjects`, `subject_offerings`). `AcademicSelect` disables `<select>` when `options.length === 0`.
   - `student_profiles.regulation_id` was `NOT NULL` in migration `20261215000300_identity_and_access.sql`, which blocked student onboarding whenever official regulations were not yet configured.
   - `uuidSchema` in `src/lib/validation/authSchemas.js` ran `.uuid()` on empty string `""`, emitting `"Institution must be a valid UUID."` instead of `"Institution is required."`.
2. **Verified Explanation for the Admin Screenshot**:
   - Firebase Admin inspection confirmed **two separate Firebase users**:
     - `rohitkalyan505@gmail.com` (`uid: uzjB3WrDkYRGjKbSA19tVEyA9M53`) — the provisioned active administrator linked to Supabase profile `76452ef3-169d-4a40-be50-3906f03a3660` with active `admin` role.
     - `rohithkalyan505@gmail.com` (spelled with an extra `h`, `uid: ynY9mS8oQrY1dgUsQkBgYORSEbn2`) — a separate verified Firebase account with no Supabase profile.
   - Thus the screenshot captured the separate `rohithkalyan505@gmail.com` account on `/onboarding`, not the provisioned administrator account.
3. **Hardcoded `/` Logo Links & Unauthenticated Public Header**:
   - `WorkspaceShell.js` and `WorkspaceMobileMenu.js` hardcoded `href="/"` on the EduSpark logo instead of resolving the role's dashboard route.
   - `SiteHeader.js` did not check session status, and `/login` and `/register` did not redirect already-authenticated users.
4. **Missing `faculty_requests` Lookup in `resolveAuthContext`**:
   - `resolveAuthContext` in `src/server/auth/context.js` returned early when `profiles` had no row for a UID, causing `getRedirectPathForContext` and `evaluatePageUserAccess` to route pending/rejected faculty applicants to `/onboarding`.

---

## 3. Exact Fixes Implemented

1. **Additive Migration & Live Master Data**:
   - Added `supabase/migrations/20261219000900_student_regulation_nullable.sql` (`ALTER TABLE public.student_profiles ALTER COLUMN regulation_id DROP NOT NULL;`) and pushed it to remote Supabase (`dlyoaphuyclcxddigedj`).
   - Created idempotent `scripts/configure-cmr-base-catalog.mjs` using `createAcademicEntityService` as the provisioned administrator (`76452ef3-169d-4a40-be50-3906f03a3660`) to configure ONLY verified baseline master data:
     - Institution: `CMREC` — `CMR Engineering College`
     - Departments: `CSE`, `ECE`, `CSM`, `CSD`
     - Academic Programme: `BTECH` — `B.Tech` (4 years)
     - Academic Years: `1st Year` – `4th Year`
     - Semesters: `Semester 1` – `Semester 8`
   - Zero official regulations, subjects, offerings, units, topics, PYQs, or answers were invented.
2. **Onboarding & Server Validation**:
   - Updated `src/lib/validation/authSchemas.js`: empty strings normalize to `undefined` for required UUIDs (emitting `"<Field> is required."`) and `null` for optional `regulationId`.
   - Updated `src/server/services/authService.js`: `registerStudentService` and `submitFacultyRequestService` validate all selected IDs and parent-child relationships directly against `listActiveAcademicStructure()` on the server, and block administrator accounts from student onboarding.
   - Updated `src/components/auth/academicStructure.js`, `src/components/auth/OnboardingForm.js`, and `src/components/auth/FacultyRequestForm.js` with cascading parent-child filtering, disabled child states until parents are chosen, automatic clearing of child selections and errors on parent change, retry handling on fetch errors, and optional-regulation guidance when no official regulations exist.
3. **Authentication, Role Routing & Logo Navigation**:
   - Updated `src/server/repositories/userRepository.js`, `src/server/auth/context.js`, `src/server/policies/authPolicies.js`, `src/server/auth/pageAccess.js`, `src/app/faculty-status/page.js`, and `src/app/onboarding/page.js` so pending/rejected faculty applicants route to `/faculty-status` and admins always route to `/admin/dashboard`.
   - Added `getWorkspaceHomeHref` in `src/lib/navigation/workspaceNavigation.js` and updated `WorkspaceShell.js` and `WorkspaceMobileMenu.js` so the workspace logo navigates to the role's dashboard.
   - Added `GET /api/v1/auth/session` (`handleGetSessionStatus` in `src/server/http/authHandlers.js`) and updated `SiteHeader.js` so authenticated users see `Dashboard` and a role-aware logo link on public pages without triggering 401 console errors.
   - Updated `/login`, `/register`, and `/faculty-request` server pages to redirect already-authenticated users to their workspace destination.
4. **Public Website Simplification & Global Navigation**:
   - Simplified `src/app/page.js`, `about/page.js`, `features/page.js`, `how-it-works/page.js`, `departments/page.js`, `contact/page.js`, `pricing/page.js`, `SiteHeader.js`, and `SiteFooter.js` for HOD demonstration clarity. Removed `Pricing` from public navigation and homepage, removed internal phase labels, and retained clean `next/link` navigation.
   - Added `src/components/layout/BackToTopButton.js` to `src/app/layout.js` and `scroll-padding-top: 5.5rem` in `src/app/globals.css` with `prefers-reduced-motion` support.
5. **Portal Polish & Admin Protection**:
   - Student Portal: streamlined `student/dashboard/page.js`, added full resolved academic placement to `student/profile/page.js`, fixed relation extraction and profile filtering in `student/subjects/page.js`, and updated `PlannerPanel.js` with proper labels, honest empty states, and initial loading of saved plans (`GET /api/v1/planner/plans`).
   - Faculty Portal: resolved Institution and Department labels in `faculty/profile/page.js`, replaced raw UUID input with assigned-subject dropdown selection in `FacultyResourcesPanel.js`, and removed stale placeholder notice in `faculty/dashboard/page.js`.
   - Admin Portal: added live database summary counts and removed stale `"coming soon"` card in `admin/dashboard/page.js`, resolved Institution/Department labels in `AdminFacultyRequestsPanel.js`, and protected admin accounts from self-suspension or deactivation in `updateUserStatusService` and `AdminUsersPanel.js`.

---

## 4. Academic Onboarding Verification

- Verified live `GET /api/v1/academics/structure` returns `CMREC · CMR Engineering College`, departments `CSE, ECE, CSM, CSD`, programme `BTECH · B.Tech`, `4` years, `8` semesters, and `0` regulations.
- Verified live `/faculty-request` cascading dropdown behavior in Playwright (`#faculty-department` starts disabled, enables upon selecting `CMREC`, lists `CSE`, `ECE`, `CSM`, `CSD`).
- Verified Zod schema & server validation in `tests/unit/authSchemas.test.js` and `tests/integration/authFlow.test.js` (empty selections report required messages, arbitrary UUIDs fail with `400 INVALID_ACADEMIC_SELECTION`, and null `regulationId` succeeds when no regulations are configured).

---

## 5. Authentication and Session Verification

- Verified live Firebase signup in Playwright on `/register` with an isolated disposable test user (`eduspark.verify.*@example.com`): created Firebase account, issued `HttpOnly` `eduspark_session` cookie, redirected to `/verify-email`, persisted across full page reload, and blocked `/onboarding` until email verification. (Disposable Firebase user was deleted after verification.)
- Verified `GET /api/v1/auth/session` returns `{ authenticated: false, homeHref: "/" }` without 401 console errors for guests, and `{ authenticated: true, homeHref }` for authenticated users.
- Verified `getWorkspaceHomeHref`, `evaluatePageUserAccess`, and `getRedirectPathForContext` in Vitest unit and integration tests.

---

## 6. Student Journey Verification

- **Automated & Live Coverage**:
  - Live browser signup → session cookie → `/verify-email` → session persistence on reload verified against real Firebase and Next.js server.
  - Student onboarding with `CMREC` + department + `B.Tech` + optional regulation + year + semester, dashboard academic view (`Name`, `Institution`, `Department`, `Programme`, `Regulation: Not configured yet`, `Year`, `Semester`), and protected routing verified via `tests/integration/authFlow.test.js`, `tests/unit/dashboardView.test.js`, and `tests/unit/pageAccess.test.js`.
- **Inbox Email Verification Boundary**:
  - Automated runs do not bypass Firebase email verification or read a personal email inbox. Complete the final inbox click step manually with a real student test email (or sign in with an already-verified student account) during live walkthrough.

---

## 7. Faculty Journey Verification

- **Automated & Live Coverage**:
  - Live `/faculty-request` cascading Institution → Department UI verified against real Supabase data.
  - Pending faculty routing (`resolveAuthContext` → `facultyRequest` → `/faculty-status`, blocked from `/onboarding` and `/faculty/*`), admin approval (`PATCH /api/v1/admin/faculty-requests/[id]`), faculty assignments, and resource submission workflow verified via `tests/integration/authFlow.test.js` and `tests/integration/adminFaculty.test.js`.

---

## 8. Administrator Verification

- Verified provisioned administrator account `rohitkalyan505@gmail.com` (`uzjB3WrDkYRGjKbSA19tVEyA9M53` → profile `76452ef3-169d-4a40-be50-3906f03a3660`, active `admin` role) remains intact and unchanged in Firebase and Supabase.
- Verified `configure-cmr-base-catalog.mjs` executed idempotently using the administrator context and recorded audit logs.
- Verified unauthenticated requests to all `/admin/*` pages and `/api/v1/admin/academics/*` APIs are rejected in Playwright (`tests/e2e/academicAdmin.spec.js`, `tests/e2e/auth.spec.js`).
- Verified `updateUserStatusService` and `AdminUsersPanel.js` block suspending own or administrator accounts.

---

## 9. Navigation and Scrolling Improvements

- Verified client-side `<Link>` transitions across `/about`, `/features`, `/how-it-works`, `/departments`, `/contact`, and browser Back/Forward without full-page reload (`tests/e2e/website.spec.js`).
- Verified global `BackToTopButton` hidden at top, visible after scrolling, and smoothly scrolls back to `y = 0` (`tests/e2e/homepage.spec.js`).
- Added `scroll-padding-top: 5.5rem` and `scroll-mt-24` offsets with `@media (prefers-reduced-motion: reduce)` preserved in `src/app/globals.css`.

---

## 10. Public Website Simplification

- Simplified `src/app/page.js`, `about/page.js`, `features/page.js`, `how-it-works/page.js`, `departments/page.js`, `contact/page.js`, `SiteHeader.js`, and `SiteFooter.js`.
- Highlighted the core message (`"One Platform. Every Department. Every B.Tech Year."`), three modules, complementarity with existing college systems, 6-step workflow, and CMR Engineering College's four known departments (`CSE`, `ECE`, `CSM`, `CSD`).
- Removed internal development-phase commentary and removed `Pricing` from public navigation and homepage.

---

## 11. Student, Faculty and Administrator Portal Improvements

- Streamlined dashboards, removed stale `"coming soon"` / `"not active yet"` notices, resolved human-readable Institution/Department/Placement labels on profiles and faculty requests, added assigned-subject dropdowns to Faculty Resource Management, loaded saved plans on Study Planner mount, and added live overview metrics and admin self-protection to the Administrator portal.

---

## 12. Security Checks

- Deny-by-default RLS on all 49 Supabase tables (`0` permissive policies) preserved and verified in PGlite (`tests/database/schemaAndSecurity.test.js`).
- Server-only `SUPABASE_SERVICE_ROLE_KEY` and `FIREBASE_PRIVATE_KEY` boundaries verified in `tests/security/securityBoundaries.test.js`, `tests/security/academicAdminSecurity.test.js`, and `tests/security/phase6DashboardSecurity.test.js`.
- No secrets printed or committed; `.env.local` remains untracked.

---

## 13. Database Changes

- **Additive Migration**: `supabase/migrations/20261219000900_student_regulation_nullable.sql`
  - Executes `ALTER TABLE public.student_profiles ALTER COLUMN regulation_id DROP NOT NULL;`
  - Preserves all 49 tables, all existing data, all foreign keys (`regulation_id` still references `public.regulations(id)` when set), and all RLS protections.
  - Applied to remote Supabase (`dlyoaphuyclcxddigedj`) via `supabase db push --remote=dlyoaphuyclcxddigedj --yes`.
- **Master Data Configured**:
  - `institutions`: `CMREC` (`CMR Engineering College`)
  - `departments`: `CSE`, `ECE`, `CSM`, `CSD`
  - `academic_programs`: `BTECH` (`B.Tech`)
  - `academic_years`: `1st Year` – `4th Year`
  - `semesters`: `Semester 1` – `Semester 8`

---

## 14. Responsive Design Checks

- Verified zero horizontal overflow (`scrollWidth <= innerWidth`) across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) on `/`, `/about`, `/features`, `/how-it-works`, `/departments`, `/contact`, `/login`, `/register`, and `/faculty-request`.
- Mobile navigation drawer open/close/Escape focus-restoration verified in Playwright (`tests/e2e/website.spec.js`).

---

## 15. All Test Results

| Command | Result | Scope / Counts |
| :--- | :--- | :--- |
| `npm run db:validate` | PASS | 1 file, 10 tests |
| `npm run db:test` | PASS | 1 file, 15 tests (PGlite PostgreSQL + RLS) |
| `npm run test` | PASS | 19 files, 143 tests |
| `npm run lint` | PASS | 0 ESLint errors/warnings |
| `npm run build` | PASS | Next.js 16.5.1 production build (102 routes) |
| `npm run test:e2e` | PASS | 18 Playwright Chromium E2E tests |

---

## 16. Remaining Genuine Limitations

1. **Real Inbox Email Verification**: Automated tests cannot access external personal email inboxes to click Firebase verification links; a human user completes that click on first registration of a real email address.
2. **Official College Content Not Loaded**: Student Library, My Subjects, Practice Assessments, and Early-Support pages display honest empty states until authorized college academic materials are entered by administrators and faculty.
3. **Uncommitted Working Tree**: Per instructions, no `git commit` or `git push` was performed.

---

## 17. College Materials Still Awaiting Authorization

- Official CMR Engineering College curriculum regulations (e.g., R22/R24 codes and effective years)
- Official subject lists, subject offerings, syllabus units, and topics
- Previous-year question papers (PYQs), important questions, and faculty/college-approved answers
- Official examination timetable dates

---

## 18. Exact Instructions to Launch EduSpark Locally

1. Ensure `.env.local` is present in `C:\Users\vishn\Desktop\Resume-building\EduSpark` with valid Firebase Web, Firebase Admin, and Supabase keys.
2. Install dependencies if needed: `npm install`
3. Start the application:
   - Development mode: `npm run dev`
   - Or production mode: `npm run build` followed by `npm run start`
4. Open `http://localhost:3000` in a browser.
5. For HOD demonstration:
   - Walk through the public website (`Home`, `About`, `Features`, `How It Works`, `Departments`, `Contact`).
   - Sign in with the provisioned administrator account (`rohitkalyan505@gmail.com`) to demonstrate Academic Management (`CMREC`, `CSE/ECE/CSM/CSD`, `B.Tech`, Years 1–4, Semesters 1–8), Faculty Requests, Content Approvals, User Management, and Audit Logs.
   - Sign in with a verified student account (or register + verify email in inbox) to demonstrate cascading Student Onboarding and the Student Dashboard.

---

## Corrections After Live Browser Review — December 19, 2026

### 1. Academic Dropdowns & Validation Timing (Student & Faculty Onboarding)
- **Original observed problem**: Student Onboarding showed `CMREC · CMR Engineering College` selected, `Department: Select department`, disabled downstream fields, and validation errors (`Department is required.`, etc.). Faculty registration also blocked newly registered unverified applicants with `Verify your email address before submitting a faculty request.`.
- **Actual root cause**:
  - `GET /api/v1/academics/structure` lacked `Cache-Control: no-store`.
  - `OnboardingForm.js` lacked `submitted`/interaction-aware error clearing and blur validation.
  - `submitFacultyRequestService` in `src/server/services/authService.js` blocked creating a pending `faculty_requests` row when `emailVerified === false`, deadlocking new faculty signups before they could reach `/verify-email`.
  - `FacultyRequestForm.js` lacked a dependent `Academic programme` selector.
- **Exact implementation change**:
  - Added `NO_STORE_HEADERS` (`Cache-Control: no-store`) to `handleGetAcademicStructure` in `src/server/http/authHandlers.js`.
  - Updated `OnboardingForm.js` validation timing so required errors appear only after submission/interaction and clear immediately when values change or parents reset children.
  - Removed the `emailVerified !== true` block on creating a **pending** `faculty_requests` row in `submitFacultyRequestService` (while still requiring verified email before `/faculty-status` and `/faculty/*`), and added cascading `Academic programme (optional)` selection to `FacultyRequestForm.js`.
- **Actual browser verification result**:
  - Playwright live browser test verified `/onboarding` loads with `0` initial validation errors, selecting `CMREC · CMR Engineering College` populates `#onboarding-department` with `CSE`, `ECE`, `CSM`, `CSD`, selecting `CSE` populates `BTECH · B.Tech`, selecting `BTECH` populates `1st Year`–`4th Year`, selecting `2nd Year` populates `Semester 3` & `Semester 4`, optional regulation does not block submission, profile saves to Supabase, and `/student/dashboard` persists across page reload.
  - Playwright live browser test verified `/faculty-request` populates `CMREC`, `CSE`/`ECE`/`CSM`/`CSD`, and `BTECH · B.Tech`, submits a real `pending` `faculty_requests` row in Supabase, and routes to `/verify-email`.
- **Relevant automated test result**: `tests/unit/authSchemas.test.js` (8/8 pass) and `tests/integration/authFlow.test.js` (18/18 pass, including unverified faculty signup test).

### 2. Public Header Showing Unexpected `Dashboard` Button
- **Original observed problem**: The public homepage header showed `Dashboard` instead of `Login` when an incomplete or unverified browser session existed.
- **Actual root cause**: `SiteHeader.js` checked `sessionState.authenticated` without verifying that the user had an active email-verified `profile` and an active role (`student`, approved `faculty`, or `admin`).
- **Exact implementation change**: Updated `SiteHeader.js` with `resolveVerifiedWorkspace()` so unauthenticated visitors and incomplete sessions always see `Login` and `Get Started` (on desktop and mobile), while only server-verified active roles see `Student Dashboard`, `Faculty Dashboard`, or `Admin Dashboard`.
- **Actual browser verification result**: Verified in Playwright that signed-out visitors and un-onboarded sessions see `Login` (no `Dashboard` button), clicking `Login` opens `/login`, and once student onboarding completes, the public header shows `Student Dashboard`.
- **Relevant automated test result**: `tests/e2e/website.spec.js` (`public header shows Login when signed out and navigates to login page`) PASS.

### 3. Missing `Back to Home` on Student & Faculty Onboarding
- **Original observed problem**: Student Onboarding header had no way to return to the public home page.
- **Actual root cause**: `WorkspaceShell.js` rendered `Verified session` without a `Back to Home` link.
- **Exact implementation change**: Added `showBackToHome` prop to `WorkspaceShell.js` and enabled it on `src/app/onboarding/page.js`, `src/app/faculty-status/page.js`, and `src/app/account-status/page.js` (`AuthShell.js` on `/faculty-request` already renders `Back to Home`).
- **Actual browser verification result**: Verified on `/onboarding` at `1366x768`: `Back to Home` (`x=1100.5`, `width=115.2`) sits cleanly beside `Verified session` (`x=1227.7`) with zero overlap, navigates to `/`, and preserves the authenticated session.
- **Relevant automated test result**: Covered in Playwright live verification script.

### 4. Unwanted Sections on `About` Page
- **Original observed problem**: `/about` still rendered `Complements existing college systems`, `Academic governance`, and `Institutional alignment` with a shaded aside card.
- **Actual root cause**: The earlier edit simplified those sections instead of removing them.
- **Exact implementation change**: Replaced `src/app/about/page.js` with the concise `About EduSpark` heading, single main explanation paragraph, and three numbered points (`Prepare`, `Improve`, `Plan`) with minimal layout and no shaded cards.
- **Actual browser verification result**: Verified on `/about` in Playwright that all three unwanted sections are absent and only the concise explanation + three points render.
- **Relevant automated test result**: `tests/e2e/website.spec.js` (`About page is concise and excludes removed sections`) PASS.

### 5. Repeated Middle `Get Started` / `Login` Actions on Features, How It Works, Departments
- **Original observed problem**: `/features`, `/how-it-works`, and `/departments` rendered `Get Started` / `Login` button groups below the main content.
- **Actual root cause**: Each page retained a bottom CTA link block inside `<main>`.
- **Exact implementation change**: Removed those CTA button groups from `src/app/features/page.js`, `src/app/how-it-works/page.js`, and `src/app/departments/page.js`, keeping primary actions in `SiteHeader`.
- **Actual browser verification result**: Verified zero `Get Started` / `Create student account` / `Login` buttons inside `<main>` on all three pages.
- **Relevant automated test result**: `tests/e2e/website.spec.js` (`Features, How It Works, and Departments omit repeated middle CTA button groups`) PASS.

### 6. Global Back to Top Button Visibility
- **Original observed problem**: Back to Top button was not appearing on moderately tall pages such as `/onboarding` or `/about`.
- **Actual root cause**: `BackToTopButton.js` used a `280px` `window.scrollY` threshold, whereas pages like `/onboarding` at `1366x900` had `maxScrollY = 216px`.
- **Exact implementation change**: Lowered threshold to `80px`, added document/container scroll fallbacks and capture-phase scroll listener in `src/components/layout/BackToTopButton.js`.
- **Actual browser verification result**: Verified visible after scrolling on `/` (`600px`), `/about`, and `/onboarding` (`348px`), and clicking smoothly returns `scrollY` to `0`.
- **Relevant automated test result**: `tests/e2e/homepage.spec.js` and `tests/e2e/website.spec.js` PASS.

### 7. Smooth Scrolling & Client-Side Navigation
- **Original observed problem**: Abrupt jumps and missing on-page section anchors.
- **Actual root cause**: Homepage had sections without in-page anchor links, while header links navigate across separate App Router pages.
- **Exact implementation change**: Added `Homepage sections` anchor bar (`#modules`, `#how-it-works`, `#departments`, `#roles`) in `src/app/page.js` paired with `scroll-padding-top: 5.5rem`, `scroll-behavior: smooth`, and `scroll-mt-24` offsets, plus `prefers-reduced-motion` support in `src/app/globals.css`.
- **Actual browser verification result**: Verified smooth anchor scrolling leaves `#departments h2` cleanly below the sticky header (`y >= header.height`) and client-side `<Link>` transitions preserve JS window state without full-page reloads.
- **Relevant automated test result**: `tests/e2e/website.spec.js` PASS.

### Remaining Genuinely Unresolved Items
- Real human inbox email verification click for newly registered email addresses cannot be automated without inbox access.
- Official CMR regulations, subjects, syllabus units, PYQs, and approved answers remain awaiting college authorization.
