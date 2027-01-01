# EduSpark Implementation Continuation Checkpoint

## Professional UI/UX Redesign Update (December 20, 2026)

### Repository and Git state
- Branch: `master` (uncommitted local workspace changes; no commits or pushes performed).
- Remote Supabase project (`dlyoaphuyclcxddigedj`) preserves the 49-table foundation, additive migration `20261219000900_student_regulation_nullable.sql`, base CMREC academic structure (`CSE`, `ECE`, `CSM`, `CSD`, `B.Tech`, Years 1–4, Semesters 1–8), and the provisioned admin (`rohitkalyan505@gmail.com`).

### Completed work in this phase
- Replaced the legacy `ES` monogram and `"Learn · Prepare · Improve"` tagline across the entire app with the reusable open-book SVG logo (`src/components/layout/EduSparkLogo.js`).
- Added a unified 24×24 outline SVG icon set (`src/components/icons/EduSparkIcons.js`) and updated `src/app/globals.css` design tokens (`#171B63`, `#3826D9`, `#7465DC`, `#EDEBFF`, `#FFFFFF`), typography rules, and `html` `overflow-x: clip` + `scroll-padding-top` smooth-scrolling rules.
- Updated `SiteHeader.js` (`Login` with `UserIcon` when signed out/incomplete, verified `<Role> Dashboard` button matched to `sanitizeAuthContext()`, responsive mobile navigation drawer), `SiteFooter.js`, `PublicPageShell.js`, `AuthShell.js`, `BackToTopButton.js`, `WorkspaceShell.js` (`showBackToHome = true` default across Student, Faculty, Admin, Onboarding, and Status layouts), `WorkspaceNavList.js`, `WorkspaceMobileMenu.js`, and `LogoutButton.js`.
- Redesigned `/` (with interactive `ProductShowcase.js`), `/how-it-works` (6-step horizontal visual journey), `/features`, `/about`, `/departments`, and `/contact`, and updated `tests/e2e/homepage.spec.js` and `tests/e2e/website.spec.js`.
- Documented verification results in `docs/EDUSPARK_PROFESSIONAL_DESIGN_REDESIGN_REPORT.md`.

### Final verification status
- `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (143/143), `npm run lint` (0 errors), `npm run build` (102 routes), and `npm run test:e2e` (18/18) all passed after the final code edit.
- Live Chromium checks passed across desktop (`1440×900`), laptop (`1366×768`), tablet (`768×1024`), and mobile (`390×844`) with zero horizontal overflow, verified Student & Faculty academic dropdowns, verified `Back to Home` across all roles, and inspected full-page screenshots.

### Remaining external dependencies
- Real inbox click for email verification on newly registered user emails.
- Official CMR Engineering College regulations, subjects, syllabus units, PYQs, and approved answers awaiting institutional authorization.

## Verification Email, Login Autofill & Runtime Error Audit Update (December 20, 2026)

### Completed work in this phase
- Investigated live Firebase Authentication email verification on project `eduspark-5489e`: confirmed first-time `accounts:sendOobCode` returns HTTP `200` while immediate retries hit `auth/too-many-requests`, custom `127.0.0.1` continue URLs hit `auth/unauthorized-continue-uri`, and Admin `generateEmailVerificationLink` returns `auth/internal-error`.
- Updated `src/lib/firebase/client.js`, `src/lib/firebase/errorMessages.js`, `src/components/auth/RegisterForm.js`, `src/components/auth/FacultyRequestForm.js`, and `src/components/auth/VerifyEmailPanel.js` to stop swallowing `sendEmailVerification` errors, await `auth.authStateReady()` before reading `auth.currentUser`, add a 60s resend cooldown, distinguish accepted vs failed send requests truthfully, and display inbox + spam guidance.
- Added `autoComplete="off"` on `<form>` and `#login-email` in `src/components/auth/LoginForm.js`; confirmed zero stored/preset credentials in `src/` and clean empty `/login` state.
- Confirmed `Cannot read properties of undefined (reading 'toLowerCase')` from `chrome-extension://.../data/inject/exam.js` is an external browser extension error (`0` console/page errors in clean `--disable-extensions` Chromium across all auth flows and verified all `.toLowerCase()` call sites in `src/`).
- Added unit tests in `tests/unit/firebaseAuthErrors.test.js` and E2E tests in `tests/e2e/auth.spec.js`, and wrote `docs/EDUSPARK_EMAIL_DELIVERY_AND_AUTH_FIX_REPORT.md`.

### Verification results after final edits
- `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (20 files, 145/145), `npm run lint` (0 errors), `npm run build` (102 routes), and `npm run test:e2e` (20/20 Playwright tests) all passed.
- Clean Chromium E2E probe verified Student & Faculty Firebase `sendOobCode` HTTP `200` acceptance, `/verify-email` reload hydration, unverified blocking, post-verification refresh routing, and empty login state.

## Production Stability & Complete QA Audit Update (December 20, 2026)

### Root causes & fixes completed
- Fixed the Next.js 16 blocking-route prerender error (`Date.now()` inside `verifySessionCookie()` during prefetch/prerendering with `cacheComponents: true` + `partialPrefetching: true`) by awaiting `connection()` from `next/server` before `cookies()` and `verifySessionCookie()` in `src/server/auth/context.js`.
- Added unit regression test `tests/unit/serverPageAuth.test.js` asserting `["connection", "cookies", "verifySessionCookie"]` order.
- Confirmed `/login` SSR HTML and clean Chromium load render empty `""` email and password inputs with `autoComplete="off"`; prefilled fields in a personal Chrome profile come from browser-saved credentials.
- Confirmed `Cannot read properties of undefined (reading 'toLowerCase')` (`chrome-extension://.../data/inject/exam.js`) originates exclusively from an external browser extension (`0` errors across all 34 live routes in clean Chromium).

### Full verification results after final code edit
- `npm run db:validate`: 10/10 passed.
- `npm run db:test`: 15/15 passed.
- `npm run test`: 21 files, 146/146 passed.
- `npm run lint`: 0 errors, 0 warnings.
- `npm run build`: 102/102 routes built cleanly.
- `npm run test:e2e`: 20/20 Playwright Chromium tests passed (`30.2s`).
- Production `next start` smoke test on port `3005` passed (stopped cleanly after probing); live Chromium audit verified 13 public/auth, 11 student, 3 approved faculty, and 7 read-only admin routes with `0` Next.js error overlays, `0` console/page errors, `0` failed network responses, hard-reload persistence, and strict cross-role/unverified isolation.
- Full report written to `docs/EDUSPARK_COMPLETE_STABILITY_AND_AUTHENTICATION_AUDIT.md`.

### Remaining external checks
- Manual Firebase Console inspection of email templates, authorized domains, quotas, and optional free/existing SMTP relay for `eduspark-5489e` (and real recipient inbox test).
- Official CMR regulations, subjects, syllabus units, PYQs, and approved answers awaiting college authorization.

## Firebase Email Delivery Production-Readiness Update (December 20, 2026)

### Live Firebase config findings (`eduspark-5489e`)
- Inspected `identitytoolkit.googleapis.com/admin/v2/projects/eduspark-5489e/config`: `authorizedDomains` = `["localhost", "eduspark-5489e.firebaseapp.com", "eduspark-5489e.web.app"]`; `sendEmailMethod` = `"DEFAULT"`; `customSmtpConfigured` = `false`; `dnsInfoState` = `"NOT_STARTED"`; `verifyEmailTemplate.senderDisplayName` = `null`; `subject` = `"Verify your email for %APP_NAME%"`; `callbackUri` = `"https://eduspark-5489e.firebaseapp.com/__/auth/action"`.
- Verified Admin OOB API (`USER_NOT_FOUND` for fake email probe) and live client `accounts:sendOobCode` HTTP `200` on fresh signups vs `auth/too-many-requests` on immediate repeat calls.

### Code improvements completed
- Added `applyEmailVerificationCodeSafe(code)` (`checkActionCode` + `applyActionCode`) in `src/lib/firebase/client.js`.
- Added `auth/user-token-expired` mapping in `src/lib/firebase/errorMessages.js`.
- Updated `src/components/auth/VerifyEmailPanel.js` with `?mode=verifyEmail&oobCode=...` link handling, already-verified state detection, throttled `visibilitychange` tab-return auto-check, and Inbox/Spam/Promotions + email-spelling guidance.
- Improved partial-failure error message in `src/components/auth/FacultyRequestForm.js`.
- Extended `tests/unit/firebaseAuthErrors.test.js` and `tests/e2e/auth.spec.js` (including invalid `oobCode` live check).
- Created `EDUSPARK_EMAIL_DELIVERY_PRODUCTION_READINESS_REPORT.md`.

### Verification results after final edits
- `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (21 files, 146/146), `npm run lint` (0 errors), `npm run build` (102 routes), and `npm run test:e2e` (20/20 Playwright tests) all passed.
- Live Chromium email verification flow (`verify_email_and_autofill.mjs`) passed with `0` console/page errors.

### Remaining manual action
- Human inbox receipt test and optional Firebase Console Custom SMTP / sender display name (`EduSpark`) configuration in `eduspark-5489e`.

## Recurring Runtime TypeError Root-Cause Update (December 20, 2026)

### Definitive root cause established & reproduced
- Chrome extension ID `deojfdehldjjfmcjcfaojgaibalafifc` is **NeoExamShield v1.5.1**, loaded unpacked (`location: 4`) from `C:\Users\vishn\Downloads\NeoPass-1.5.1\NeoPass-1.5.1` in **both** Chrome `Profile 14` and `Profile 39`.
- Its `manifest.json` injects scripts onto `https://*/*` and `http://*/*`, including `localhost:3000` and `127.0.0.1:3000`.
- `data/inject/exam.js:263:19` calls `event.key.toLowerCase()` unconditionally inside a `document` `keydown` listener; synthetic/autofill `keydown` events with `event.key === undefined` throw the exact reported `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`.
- Side-by-side Chromium test (`reproduce_neopass_error.mjs`): `0` errors without extensions vs exact `exam.js:263:19` crash with `NeoPass-1.5.1` loaded.
- Audited all `.toLowerCase()` and `addEventListener(` call sites in `src/`; zero EduSpark listeners call `.toLowerCase()` on `event.key`, and no EduSpark code was modified to hide the third-party error.
- Documented permanent Chrome resolution steps in `EDUSPARK_RECURRING_RUNTIME_ERROR_ROOT_CAUSE_AND_RESOLUTION_REPORT.md`.

### Automated checks
- `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (21 files, 146/146), `npm run lint` (0 errors), `npm run build` (102 routes), and `npm run test:e2e` (20/20 Playwright tests) all passed.

## Final Comprehensive Production-Readiness Audit (December 20, 2026)

### Fixes & hardening completed
- `src/server/http/contentHandlers.js`: Guarded `?mine=true` when `context.profile` is null (`404 PROFILE_REQUIRED`), and added PDF/PNG/JPEG magic-byte validation on uploads.
- `src/server/services/contentService.js`: Restricted faculty signed-URL access on unpublished resources to the resource creator (or admin); removed dead `db` variable.
- `src/server/repositories/contentRepository.js`: Added `.limit()` bounds (`default 200`, `max 500`) to `listResources`, `listQuestions`, `listAssessments`, and `listProfilesForAdmin`; removed `email` from `profiles:created_by` resource projections.
- Added `tests/security/contentHardening.test.js` (3 security regression tests).

### Verified results after final edits
- `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (22 files, 149/149), `npm run lint` (0 errors), `npm run build` (102/102 routes), `npm run test:e2e` (20/20), `npm audit --omit=dev` (0 vulnerabilities).
- Production `next start` smoke test (`127.0.0.1:3006`) passed (stopped cleanly).
- 8-viewport responsive matrix (`1920x1080` through `360x800` × 9 routes = 72 checks): `0` overflows, `0` errors.
- Live DB integrity: `0` orphan roles, `0` orphan students, admin active/verified/protected; concurrency test (`5 / 10 / 25 / 50` simultaneous requests): `90/90` HTTP `200`, `0` cross-user isolation failures.
- **Important finding**: NeoExamShield (`deojfdehldjjfmcjcfaojgaibalafifc`) is restricted in Chrome `Profile 14` (`withheld_permissions: true`) but **still unrestricted in `Profile 39`** (`withheld_permissions: false`).
- Full report: `EDUSPARK_FINAL_COMPREHENSIVE_PRODUCTION_READINESS_REPORT.md`.

## Final Outstanding Verification Pass (December 20, 2026)
- **NeoExamShield (`deojfdehldjjfmcjcfaojgaibalafifc`)**: `Profile 14` shows `withheld_permissions: true`; **`Profile 39` still shows `withheld_permissions: false` and `runtime_granted_hosts: ["*://*/*"]`** -> `BLOCKED — REQUIRES MANUAL ACTION`.
- **Login autofill**: Verified clean Chromium initial & post-logout `/login` inputs are `""` (`form` and `#login-email` `autoComplete="off"`, `#login-password` `autoComplete="current-password"`), zero app-side credential storage.
- **Real inbox email delivery**: No inbox plugin/credentials available -> `BLOCKED — REQUIRES MANUAL ACTION` (HTTP `200` from Firebase is not treated as inbox receipt).
- **Live real-browser walkthrough (`final_walkthrough.mjs`, `verify_auth_error_states.mjs`)**: Verified Student signup/unverified block/onboarding/dashboard/reload/logout/re-login, invalid login & duplicate signup alerts, Faculty request/pending status/block, and read-only Admin 7-route walkthrough (`unexpectedErrors: []`). All temporary accounts/rows deleted; remote `audit_logs` untouched.
- **No source files modified** in this pass; prior test suite (`149/149` Vitest, `20/20` Playwright, `102` routes built, `0` npm audit vulnerabilities) remains current.

## Navigation, Legal Pages, Help & Support, Settings & Speed Update (December 20, 2026)
- Fixed `/privacy` and `/terms` 404s by creating `src/app/privacy/page.js` and `src/app/terms/page.js`, and fixed `src/app/legal/page.js` (`subtitle=` prop + cross-links).
- Added shared `src/components/workspace/HelpSupportCenter.js` (searchable collapsible FAQ, `lg:grid-cols-3` role-aware cards, honest support notice) and mounted on `/student/help`, `/faculty/help`, and `/admin/help`.
- Added shared `src/components/workspace/AccountSettingsSections.js` (A–F predictable order, read-only identity/academic details, real actions only) and mounted on `/student/settings`, `/faculty/settings`, and `/admin/settings` (preserving `AdminSettingsPanel`).
- Updated `src/lib/navigation/workspaceNavigation.js` & `tests/unit/workspaceNavigation.test.js`.
- Navigation speed optimizations: `sessionHeaderCache.js` (cleared on auth transitions), 60s non-PII `academicService.js` cache (invalidated on admin catalog mutations), and `Promise.all` for student profile + entitlement in `src/server/auth/context.js`. Measured idle `publicSessionApiCalls`: `12` → `1` (−91.7%); student transitions −15.7% to −29.7%.
- Verified: `db:validate` (10/10), `db:test` (15/15), `test` (22 files, 149/149), `lint` (0 errors), `build` (107/107 routes), `test:e2e` (21/21 Playwright tests), 8-viewport legal responsive check (0 overflows), FAQ search, and authenticated Back to Top (`/student/help`, `/student/settings`).
- Updated `EDUSPARK_FINAL_COMPREHENSIVE_PRODUCTION_READINESS_REPORT.md`. No commits or pushes performed.


## Faculty Approval Fix, Resource Upload System & Library Integration Update (December 21, 2026)

### Root cause & fix for Faculty approval status contradiction
- **Verified live DB state for Kalyan (`258r1a05f5@cmrec.ac.in`)**: `faculty_requests.request_status = "approved"`, `faculty_profiles.approval_status = "approved"`, `user_roles = ["student", "faculty"]`, and `faculty_assignments = []` (0 subject offerings assigned).
- **Primary bug**: `src/app/faculty-status/page.js` only handled `rejected` and `suspended`, so `approval === "approved"` fell into the default `"pending administrator review"` message.
- **Fixes**:
  - Added canonical `getFacultyAccessState(context)` in `src/server/policies/authPolicies.js` covering all 4 states: `pending`, `approved_unassigned`, `approved_assigned`, and `rejected` (+ `suspended`).
  - Updated `src/server/auth/context.js` to load active `facultyAssignments` into `context.facultyAssignments`.
  - Updated `src/server/auth/pageAccess.js` and `src/app/faculty-status/page.js` so `approved_unassigned` keeps faculty workspace blocked with the explicit `"Approved — Awaiting subject assignment"` message, while `approved_assigned` activates `/faculty/dashboard`.
  - Updated `src/server/repositories/userRepository.js`, `src/server/services/authService.js`, `src/server/http/authHandlers.js`, and added `GET /api/v1/admin/faculty-assignments` + `PATCH /api/v1/admin/faculty-assignments/[id]`.
  - Upgraded `src/components/admin/AdminFacultyRequestsPanel.js` with activation badges, reviewed timestamps, rejection reason display, inline subject-offering assignment, and activate/deactivate controls.

### Resource categories, upload security & reusable Faculty/Admin upload system
- Added additive migration `supabase/migrations/20261221001000_expand_resource_categories.sql` expanding `resources_resource_type_check` to all 12 resource types (`question_paper`, `important_questions`, `short_answer_questions`, `long_answer_questions`, `notes`, `unit_study_material`, `syllabus`, `answer_key`, `assignment`, `reference_material`, `diagram`, `other`) plus nullable `academic_year_label` and `source_reference` columns. **Tested with `db:validate` / `db:test` and applied cleanly to remote `EduSpark (dlyoaphuyclcxddigedj)`** with zero dropped tables or deleted data.
- Added shared constants in `src/lib/content/resourceCategories.js` and upgraded `src/lib/validation/contentSchemas.js`, `src/server/repositories/contentRepository.js`, `src/server/services/contentService.js`, `src/server/http/contentHandlers.js`, and `src/app/api/v1/content/resources/[id]/route.js`.
- **Security hardening**: enforced `assertFacultyOfferingAccess` on faculty resource/question/assessment submissions; validated unit/topic parent-child ownership; forced faculty submissions to `pending_review`; allowed admin-only direct publish/draft/archive controls; added OOXML signature verification for DOCX/PPTX alongside PDF/PNG/JPEG magic-byte checks + SHA-256 checksums; fixed `handleGetResource` authorization leak for unpublished resources.
- Built shared 4-section `src/components/content/AcademicResourceUploadForm.js` with cascading `Department → Regulation → Year → Semester → Subject → Unit → Topic` selection, category-specific metadata (`question_papers`, `important_question_sets`), XHR upload progress bar, and duplicate-submit protection.
- Upgraded `src/components/faculty/FacultyResourcesPanel.js`, created `src/components/admin/AdminResourcesPanel.js` + `/admin/resources`, upgraded `src/components/admin/AdminContentApprovalsPanel.js` (status tabs, dept/year/semester/category filters, preview, review history), upgraded `src/app/student/library/page.js` + `src/components/student/StudentLibraryBrowser.js`, updated `src/lib/navigation/workspaceNavigation.js` & `src/app/admin/dashboard/page.js`, and fixed `syllabusUnit` subject label rendering in `academicAdminRepository.js` / `academicAdminService.js` / `academicEntityConfigs.js`.

### Verified results after final edits
- `npm run db:validate`: **10/10 passed**.
- `npm run db:test`: **15/15 passed**.
- `npm run test`: **22 files, 155/155 passed** (includes new faculty state and upload/authorization security tests).
- `npm run lint`: **0 errors, 0 warnings**.
- `npm run build`: **108/108 routes compiled cleanly**.
- `npm run test:e2e`: **21/21 Playwright Chromium tests passed**.
- Remote Supabase migration `20261221001000_expand_resource_categories.sql`: **applied cleanly**.

### Remaining data prerequisite
- Remote DB currently holds base CMREC catalog (`1` institution, `4` departments: CSE/ECE/CSM/CSD, `1` programme: B.Tech, `4` years, `8` semesters) and **`0` regulations, `0` subjects, `0` subject offerings, `0` syllabus units, `0` topics, and `0` resources**. Official college-authorized academic data must be entered via Academic Management before subject assignment and real HOD resource upload demo. No fabricated college data was created.


## Department-Based Faculty Access & Missing Subject Request Workflow (December 21, 2026)

### Architectural change (zero schema migration required)
- Replaced mandatory individual `faculty_assignments` gating with **department-based faculty authorization** backed by `faculty_profiles.primary_department_id` and `subject_offerings.department_id`.
- Preserved all 49 exact tables and existing `faculty_assignments` rows as **optional** metadata.
- Reused `public.support_requests` (`category = 'general'`, `related_entity_type = 'missing_subject_request'`, `related_entity_id = departmentId`) for the missing academic subject request queue — zero migrations needed.

### Key changes completed
- `src/server/policies/authPolicies.js`: Added `assertFacultyDepartmentOfferingAccess(context, subjectOffering)`; simplified `getFacultyAccessState` to `pending | approved | rejected | suspended`; updated `getRedirectPathForContext` so approved faculty go directly to `/faculty/dashboard`.
- `src/server/auth/pageAccess.js`, `src/app/faculty-status/page.js`, `src/server/repositories/userRepository.js`, `src/server/services/authService.js`, `src/lib/dashboard/dashboardView.js`: Removed assignment gating, updated approval status/notification copy, and kept pending/rejected protections intact. Existing approved Kalyan profile (`258r1a05f5@cmrec.ac.in`, CSE) is untouched and gains immediate department-based access.
- `src/server/repositories/contentRepository.js`, `src/server/services/contentService.js`, `src/lib/validation/contentSchemas.js`, `src/server/http/contentHandlers.js`: Enforced server-side `offering.department_id === context.facultyProfile.primary_department_id` on faculty resource, question, and assessment submissions (never trusting client department IDs); kept faculty submissions forced to `pending_review`; added `GET/POST /api/v1/academics/subject-requests` (with duplicate rejection `409 DUPLICATE_REQUEST`) and `PATCH /api/v1/admin/subject-requests/[id]`.
- `src/app/faculty/resources/page.js`, `src/components/faculty/FacultyResourcesPanel.js`, `src/components/content/AcademicResourceUploadForm.js`: Scoped offerings to the faculty's verified department across all 4 B.Tech years & semesters; added **Request a missing subject** form + history.
- `src/components/admin/AdminFacultyRequestsPanel.js`, `src/components/admin/AdminSubjectRequestsPanel.js`, `src/app/admin/subject-requests/page.js`, `src/lib/navigation/workspaceNavigation.js`, `src/app/admin/dashboard/page.js`: Marked approved faculty as `Active — Department access`, relabeled individual assignments as optional, and added the admin **Subject Requests** review queue.

### Verified results after final edits
- `npm run db:validate`: **10/10 passed**.
- `npm run db:test`: **15/15 passed**.
- `npm run test`: **22 files, 158/158 passed** (including department-based access, cross-department rejection `403 FORBIDDEN_DEPARTMENT`, pending/rejected blocking, forced `pending_review`, and missing subject request duplicate protection).
- `npm run lint`: **0 errors, 0 warnings**.
- `npm run build`: **110/110 routes compiled cleanly**.
- `npm run test:e2e`: **21/21 Playwright Chromium tests passed**.


## Faculty Resources Redirect Fix — Stale Firebase UID Root Cause (December 21, 2026)

### Exact root cause verified against Firebase Auth + Supabase
- Kalyan's live Firebase user (`258r1a05f5@cmrec.ac.in`, `emailVerified: true`, `disabled: false`) has UID prefix **`cB96NRvc`**, matching `faculty_requests` row `8ad733fb-dec0-4035-84d8-1a2fb5978263` (`request_status: "approved"`, department: `CSE`).
- However, his Supabase `profiles` row `1aa9ceba-d168-49e0-a3bc-894380148214` (holding `roles: ["student", "faculty"]` and approved `faculty_profiles` row `366a73cb-6b2e-4739-8a03-ba1b29ac0fb3`) still held an older **deleted** Firebase UID prefix **`qUICOpYj`** (`auth/user-not-found` in Firebase Auth).
- `approveFacultyRequest` previously fell back to `findProfileByEmail` without relinking a stale deleted UID, so `resolveAuthContext` saw `profile: null` + `facultyRequest: { request_status: "approved" }`, causing `/faculty-status` to display `APPROVED` while `evaluatePageUserAccess` redirected `/faculty/dashboard` and `/faculty/resources` back to `/faculty-status`.

### Fixes applied
1. Relinked `profiles.firebase_uid` on `1aa9ceba-d168-49e0-a3bc-894380148214` from deleted `qUICOpYj...` to live verified `cB96NRvc...` (preserving all roles, profile/faculty IDs, and recording `profile_firebase_uid_relinked` in `audit_logs`).
2. Updated `src/server/services/authService.js`, `src/server/auth/context.js`, and `src/server/repositories/userRepository.js` so `approveFacultyRequest` safely relinks ONLY when Firebase confirms the old UID no longer exists (`auth/user-not-found`) and rejects active UID conflicts with `409 ACCOUNT_UID_CONFLICT`.
3. Updated `src/server/policies/authPolicies.js` and `src/app/faculty-status/page.js` to return `approved_unlinked` (`Account link required`) if a `faculty_request` is approved without a linked `faculty_profile` (never falsely claiming `"Faculty workspace active"`).
4. Added unit regression test in `tests/unit/authPolicies.test.js`.

### Live browser & full suite verification
- Live Playwright Chromium check with Kalyan's real verified session (`verify_kalyan_live_browser.mjs`):
  - `POST /api/v1/auth/session`: `nextPath: "/faculty/dashboard"`, `role: "faculty"`, `approvalStatus: "approved"`, `accessState: "approved"`.
  - `/faculty-status`: stayed on path, showed `CSE · Computer Science and Engineering` and **Open Faculty Workspace**.
  - `/faculty/dashboard`: stayed on path, showed `Academic Resource Management` and `CSE — Computer Science and Engineering`.
  - `/faculty/resources`: stayed on path, rendered `Academic Resource Management`, `CSE · Computer Science and Engineering`, **Request a missing subject** form, and **Submission history**.
  - `/faculty/profile`: stayed on path.
  - Clicking sidebar **Academic Resource Management** link from `/faculty/dashboard` navigated directly to `/faculty/resources` (`0` console/page errors).
- `npm run db:validate`: **10/10 passed**.
- `npm run db:test`: **15/15 passed**.
- `npm run test`: **22 files, 158/158 passed**.
- `npm run lint`: **0 errors, 0 warnings**.
- `npm run build`: **110/110 routes compiled cleanly**.
- `npm run test:e2e`: **21/21 Playwright Chromium tests passed**.


## Complete Faculty Academic Upload & Subject Proposal Workflow (December 21, 2026)

### Key changes completed
- **`src/components/content/AcademicResourceUploadForm.js`**:
  - Removed the early return that hid the upload form when `offerings.length === 0`.
  - **Upload Academic Materials** is now the primary, always-visible 4-section form (`1. Academic Information`, `2. Resource Information`, `3. File Upload`, `4. Review and Submit`) with all 12 resource categories, verified read-only faculty department, cascading `Department → Regulation → B.Tech Year → Semester → Subject → Unit → Topic` dropdowns (populated from `structure` fallback when no offerings exist yet), helpful empty-state notice linking to `#propose-new-subject`, and submit safely disabled until an active offering is selected.
- **Supporting document upload & admin feedback for subject proposals (zero schema migration)**:
  - Reused existing `public.support_requests` JSON metadata (`attachment` + `adminFeedback` + `reviewedAt`) and private Supabase bucket `academic-resources` (`subject-proposals/${departmentId}/...`).
  - Updated `src/lib/validation/contentSchemas.js`, `src/server/repositories/contentRepository.js`, `src/server/services/contentService.js`, `src/server/http/contentHandlers.js`, and added `GET /api/v1/academics/subject-requests/[id]/signed-url` (admin or requesting faculty owner only, 300s signed URL).
  - Updated `src/server/http/contentHandlers.js` to accept `multipart/form-data` (validated via extension, MIME type, 15 MB cap, binary magic-byte/OOXML check, and SHA-256 checksum) as well as JSON on `POST /api/v1/academics/subject-requests`.
- **Distinct faculty & admin sections**:
  - Updated `src/components/faculty/FacultyResourcesPanel.js`: **Upload Academic Materials** (primary) → **Propose a New Subject** (separate section with supporting syllabus/document file input, proposal tracking badges, attachment preview, and administrator feedback) → **Resource submission history**.
  - Updated `src/components/admin/AdminSubjectRequestsPanel.js`: status tabs (`Pending review`, `In review`, `Approved / Added`, `Rejected / Closed`), **Preview document**, **Administrator feedback** textarea, and quick links to **Manage Subjects** / **Manage Subject Offerings**.
- Added regression test in `tests/security/contentHardening.test.js` covering proposal attachments, admin feedback, and signed-URL ownership enforcement.
- Also fixed duplicate `const repo = getRepo(deps);` declaration inside `submitMissingSubjectRequestService` caught by Vitest/Turbopack.

### Live Chromium & full suite verification
- Live Chromium check against Kalyan's verified CSE session (`verify_faculty_upload_page.mjs` + full-page screenshot inspected visually):
  - `hasUploadHeading: true`, `hasProposeHeading: true`, `hasHistoryHeading: true`
  - `deptValue: "CSE · Computer Science and Engineering"`, `categoryCount: 12`, `yearOptionCount: 5`, `semOptionsAfterYearPick: ["Select semester", "Semester 1", "Semester 2"]`
  - `submitSafelyDisabledWhenNoSubjects: true`, `hasProposalFileInput: true`, `errors: []`.
- `npm run db:validate`: **10/10 passed**.
- `npm run db:test`: **15/15 passed**.
- `npm run test`: **22 files, 159/159 passed**.
- `npm run lint`: **0 errors, 0 warnings**.
- `npm run build`: **110/110 routes compiled cleanly**.
- `npm run test:e2e`: **21/21 Playwright Chromium tests passed**.
