# EduSpark – Authentication & Role-Based Authorization

**Identity Provider:** Firebase Authentication  
**Authorization Store:** Supabase PostgreSQL (`profiles`, `roles`, `user_roles`, `faculty_assignments`, `access_entitlements`)

---

## 1. Firebase-to-Next.js-to-Supabase Trust Chain

Firebase Authentication proves **who the user is** (`firebase_uid`), while Supabase PostgreSQL defines **what the user can do** (`role`, `account_status`, `faculty_assignments`, `access_entitlements`). A Firebase login never creates an authenticated Supabase session by itself.

```text
[1] Browser (Firebase JS SDK)
      │  Sign-up / Login / Password Reset / Email Verification
      ▼
[2] Firebase ID Token (JWT signed by Google/Firebase)
      │  Sent via Authorization: Bearer <token> (or verified HttpOnly session cookie)
      ▼
[3] Next.js Route Handler Middleware (src/server/middleware/auth.js)
      │  firebase-admin verifyIdToken(token, checkRevoked=true)
      │  Rejects expired, revoked, malformed, or unverified-email tokens
      ▼
[4] Trusted UID Lookup (src/server/repositories/userRepository.js)
      │  Queries Supabase via server-only service_role client using decoded.uid
      │  Loads: profiles.account_status + user_roles.role + academic/entitlement scope
      ▼
[5] Policy Enforcement (src/server/policies/)
      │  Evaluates RBAC, subject assignment, approval status, and ₹59 entitlement
      ▼
[6] Authorized Supabase Query / Signed Storage URL Response
```

### Mandatory Verification Rules
1. **Never trust a role, UID, or `studentProfileId` sent by the browser.** Always extract `uid` from the verified Firebase ID token.
2. **Require Email Verification** (`decodedToken.email_verified === true`) before granting student dashboard or API access.
3. **Check `account_status` on Every Request**: Accounts marked `pending`, `suspended`, `deleted_requested`, or `deleted` are immediately blocked (`403 Forbidden`) even if their Firebase JWT is still valid.
4. **Revocation Support**: When an Admin suspends or revokes an account, Next.js updates `profiles.account_status = 'suspended'`, logs `account_status_history` + `audit_logs`, and calls `adminAuth.revokeRefreshTokens(firebaseUid)`.

---

## 2. Role Lifecycles & Account Creation

### 2.1 Student (`student`)
* **Registration**: Public sign-up on `/register` using Firebase Email & Password (`createUserWithEmailAndPassword` + `sendEmailVerification`).
* **Profile Provisioning**: After email verification, `/api/v1/auth/register-student` creates `profiles`, assigns `student` in `user_roles`, and saves `student_profiles` (Institution = CMR Engineering College, Department, Programme, **Regulation**, Year, Semester).
* **Self-Service Limits**: Cannot change own role, view other students' attempts/progress, publish content, or mark own ₹59 payment as paid.

### 2.2 Faculty (`faculty`)
* **Two Permitted Creation Paths**:
  1. **Admin-Created Account**: Administrator provisions Firebase user + `profiles` + `user_roles (faculty)` + `faculty_profiles (approved)` + `faculty_assignments`.
  2. **Faculty Account Request**: Prospective faculty submits `/faculty-request` → stored in `faculty_requests (status = 'pending')`. **Account remains blocked from `/faculty/*` until an Administrator approves it.**
* **Mandatory Content Approval (Decision 7)**: Faculty can create/edit resources, questions, answers, and assessments for assigned `subject_offerings` only, and submit them to `pending_review`. **Faculty cannot approve or publish their own content**; Administrator review is always required.
* **Student Progress Scope**: Faculty can view student performance **only** for `subject_offerings` where they hold an active `faculty_assignments` row with `can_view_student_progress = true`.

### 2.3 Administrator (`admin`)
* **Controlled Creation Only**: Public admin registration is strictly disabled. Initial administrator accounts are seeded/provisioned through controlled server-side scripts/CLI by the project owner, and subsequent admins only by existing authorized administrators.
* **Least Privilege**: Admin access to student performance records is restricted to legitimate academic/support/audit purposes, and sensitive admin actions are recorded in `audit_logs`.

---

## 3. Authoritative Permission Matrix

| Action / Capability | Student | Faculty | Admin |
| :--- | :---: | :---: | :---: |
| View published library resources | Yes *(subject to entitlement policy)* | Yes *(assigned / published)* | Yes |
| Download private PDFs via signed URL | Yes *(subject to entitlement policy)* | Assigned subjects | Yes |
| Practice assessments & view own review | Yes | Yes *(preview/test)* | Yes |
| View own Early-Support & progress | Yes | Yes *(own test previews)* | Yes |
| Manage personal Study Planner & personal dates | Yes | No | No |
| Manage official college exam calendar dates | No | No | **Yes** |
| View other students' private records | **No** | Assigned subjects & authorized groups only | Least-privilege only |
| Upload resources / author questions & assessments | No | Assigned subjects (`draft` / `pending_review`) | Yes |
| Approve & publish academic content | No | **No (Mandatory Admin Approval)** | **Yes** |
| Approve/reject faculty requests & assign subjects | No | No | **Yes** |
| Manage users, roles, academic hierarchy | No | No | **Yes** |
| Reconcile ₹59 payments & entitlements | View own only | No | **Yes** |
| Manage `system_settings` & view `audit_logs` | No | No | **Yes** |

---

## 4. Service-Role Security Model & Defense-in-Depth RLS

* **Server-Only `service_role` Key**: `SUPABASE_SERVICE_ROLE_KEY` is stored exclusively in server environment variables and **never** prefixed with `NEXT_PUBLIC_` or imported into client components.
* **How Authorization Works with `service_role`**: Because `service_role` bypasses PostgreSQL Row Level Security (RLS), **every server query must run behind `src/server/policies/`** inside Next.js Route Handlers/Server Components before calling `src/server/repositories/`.
* **Why RLS Must Still Be Enabled (Defense-in-Depth)**:
  1. RLS is enabled on **all 49 application tables** (47 approved domain tables + `resource_access_logs` + `important_question_set_items`) in `supabase/migrations/20261215000800_row_level_security.sql`.
  2. **Zero policies are created.** This is the Phase 3 strict deny-by-default baseline for `anon` and `authenticated`. Table, sequence and function privileges are also revoked from `PUBLIC`, `anon`, and `authenticated`.
  3. `service_role` keeps server-only table access. Because `service_role` bypasses RLS, every server operation must still run behind Firebase token verification and `src/server/policies/`.
  4. Firebase identities are stored as text external references (`profiles.firebase_uid`, `faculty_requests.firebase_uid`) with no foreign key to `auth.users`.
  5. This guarantees that even if `NEXT_PUBLIC_SUPABASE_ANON_KEY` is inspected in browser traffic, direct browser-to-Supabase REST/PostgREST requests cannot read or write application tables.
  6. If direct browser-to-Supabase access is ever introduced in a future phase, a verified Firebase-to-Supabase JWT bridge and fine-grained per-user RLS policies must be implemented and tested first.

> **Phase 3 verification note:** The migration and RLS deny behavior were tested against real PostgreSQL through PGlite (`npm run db:test`). The Supabase CLI local stack and pgTAP suite were not run because Docker/Supabase CLI are unavailable on this host. The Firebase-to-Supabase policy layer is implemented in `src/server/auth/` and `src/server/policies/` (Phase 4), and administrator academic authorization is enforced in `src/server/services/academicAdminService.js` (Phase 5).

---

## 5. Role-Based Redirection & Route Guards

| Auth / Account State | Redirect Target |
| :--- | :--- |
| Unauthenticated on protected route | `/login` |
| Authenticated, `email_verified = false` | `/verify-email` |
| Authenticated, `profiles` missing (new student) | Onboarding / complete academic profile step |
| Faculty request `pending` / `rejected` | Pending/Status notice page (blocked from `/faculty/*`) |
| `account_status = 'suspended'` | Account suspended notice + support contact |
| Active `student` | `/student/dashboard` |
| Approved active `faculty` | `/faculty/dashboard` |
| Active `admin` | `/admin/dashboard` |

---

## 6. Phase 4 Implementation Status

### 6.1 Session and token model
* The browser signs in with the Firebase Web SDK and sends the Firebase ID token to `POST /api/v1/auth/session` over same-origin HTTPS (`credentials: same-origin`).
* `firebase-admin` verifies the ID token with `verifyIdToken(token, true)` (revocation check), then issues a Firebase session cookie via `createSessionCookie(idToken, { expiresIn: 5 days })`.
* The session cookie is stored as `eduspark_session` with `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=5 days`, and `Secure` in production. It is never stored in `localStorage` or another browser-readable store.
* Every protected API route uses `authenticateRequest` (`src/server/auth/context.js`): `Authorization: Bearer <idToken>` is verified with `verifyIdToken`, otherwise the session cookie is verified with `verifySessionCookie(cookie, true)` (revocation check).
* Every protected page uses `requirePageUser` (`src/server/auth/pageAuth.js`) against the same session cookie and trusted database role lookup.
* `POST /api/v1/auth/logout` clears the cookie and revokes Firebase refresh tokens (`revokeRefreshTokens(uid)`) when the session is valid, so old sessions stop working.
* Email verification is enforced before protected API access and page rendering (`email_verified === true` required). Account status is checked on every request from `profiles.account_status`; `suspended`, `deleted_requested`, `deleted` and non-active accounts are blocked with `403` and redirected to `/account-status`.

### 6.2 Trusted role lookup and policies
* Roles come only from active rows in `user_roles` joined to `roles` (`student`, `faculty`, `admin`). No request body or query accepts a role, `firebase_uid`, `profileId` or `account_status`.
* Zod schemas use `.strict()` objects and reject extra fields such as `role` or `accountStatus` on sign-up, student registration, faculty request and admin decisions.
* Policies in `src/server/policies/authPolicies.js` enforce: active verified profile, role checks (`assertAdmin`, `assertStudent`, `assertFacultyApproved`), and faculty assignment scope (`assertFacultyOfferingAccess` / `canAccessOffering` require an active `faculty_assignments` row for the requested `subject_offering_id`).
* The server-only Supabase client (`src/server/supabase/adminClient.js`) reads `SUPABASE_SERVICE_ROLE_KEY` only on the server and throws a safe `ConfigurationError` when credentials are absent. No RLS policies were added; the Phase 3 deny-all baseline is unchanged.

### 6.3 Faculty workflow
* `POST /api/v1/auth/faculty-request` creates a `faculty_requests` row with `request_status = 'pending'`. It never creates a faculty role or faculty profile.
* `GET /api/v1/admin/faculty-requests` and `PATCH /api/v1/admin/faculty-requests/[id]` are administrator-only. Approval creates/activates the profile, assigns `faculty` in `user_roles`, upserts an approved `faculty_profiles` row with `approved_by`/`approved_at`, updates the request, and writes `audit_logs` and `notifications`. Rejection requires a reason and also writes audit/notification records.
* Pending or rejected faculty are blocked from `/faculty/*` pages (`/faculty-status`) and from `/api/v1/faculty/*` routes (`403 FACULTY_NOT_APPROVED`).
* `POST /api/v1/admin/faculty-assignments` is administrator-only and rejects unapproved faculty profiles. `GET /api/v1/faculty/assignments` returns only the signed-in approved faculty member's own assignments.

### 6.4 Implemented endpoints and pages
* API: `POST /api/v1/auth/session`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, `POST /api/v1/auth/register-student`, `POST /api/v1/auth/faculty-request`, `GET /api/v1/admin/faculty-requests`, `PATCH /api/v1/admin/faculty-requests/[id]`, `POST /api/v1/admin/faculty-assignments`, `GET /api/v1/faculty/assignments`, `GET /api/v1/academics/structure`.
* Pages: `/login`, `/register`, `/forgot-password`, `/verify-email`, `/faculty-request`, `/onboarding`, `/faculty-status`, `/account-status`, `/student/dashboard`, `/faculty/dashboard`, `/admin/dashboard`, `/admin/faculty-requests`.

### 6.5 Verification note (honest limits)
* Unit, integration, security and database tests run locally with Vitest/PGlite; Firebase Admin and Supabase calls are replaced by injected fakes in integration tests. No live Firebase project or Supabase project was connected, because no real credentials are present on this host.
* Playwright tests start the local Next.js app and check UI rendering, client-side validation, protected-route redirects and unauthenticated API rejections without real credentials.

---

## 7. Phase 5 Administrator Academic Catalog Permissions

* **Trusted authorization:** every `/api/v1/admin/academics/*` handler authenticates the request with the Phase 4 session cookie or Bearer token and calls `assertAdmin(context)` before validation or data access. The same `assertAdmin` guard is called inside every academic catalog service function, so route-level mistakes cannot bypass it.
* **Allowed role:** only an active, email-verified administrator whose trusted `profiles.account_status = 'active'` and active `user_roles` code is `admin` can read or write the administrator catalog APIs.
* **Blocked roles:** unauthenticated requests return `401`; students and faculty return `403 FORBIDDEN_ROLE`; suspended accounts return `403 ACCOUNT_SUSPENDED`; disabled/deleted/pending accounts return `403 ACCOUNT_INACTIVE` / `ACCOUNT_DISABLED`.
* **UI guards:** every `/admin/academics/*` page calls `requirePageUser({ allowedRoles: ['admin'] })` server-side. Hiding or editing browser UI is never relied on for security.
* **Scope in Phase 5:** faculty and students cannot create, edit, activate or deactivate academic master rows. Students have no public academic write endpoint; the existing public `/api/v1/academics/structure` remains read-only and returns only active catalog rows for forms.
* **No client role fields:** strict Zod schemas reject client-supplied `role`, `accountStatus`, `firebaseUid`, unknown fields and database-only columns. Actor identity always comes from the verified session context.
* **Audit trail:** successful academic writes append `audit_logs` entries with actor profile id, `actor_role = 'admin'`, action, target table/id and safe metadata. Audit rows cannot be updated or deleted.

## 8. Phase 6 Page Authorization and Shared Shell

* **Server guards remain mandatory:** `/student/dashboard` calls `requirePageUser({ allowedRoles: ['student'] })`; `/faculty/dashboard` calls `requirePageUser({ allowedRoles: ['faculty'] })`; `/admin/dashboard`, `/admin/faculty-requests` and every `/admin/academics/*` page call `requirePageUser({ allowedRoles: ['admin'] })`. Changing a URL never grants another role’s page.
* **Pure evaluator:** `evaluatePageUserAccess` in `src/server/auth/pageAccess.js` preserves the existing redirects: unauthenticated → `/login`, unverified → `/verify-email`, missing profile → `/onboarding`, inactive/suspended/deleted → `/account-status`, wrong role → own dashboard, and unapproved faculty → `/faculty-status`. `requirePageUser` calls this evaluator and still performs the Next.js server redirect.
* **Shell trust boundary:** `WorkspaceShell` receives role, active path, name and email only from server page context. It never accepts role, account status or permissions from a query string, local storage or client form data.
* **Role navigation:** `getWorkspaceNavigation(role)` exposes only implemented paths for that role. Future modules are disabled “Soon” items with no href. Student navigation contains only `/student/dashboard`; faculty only `/faculty/dashboard`; admin only `/admin/dashboard`, `/admin/academics` and `/admin/faculty-requests`.
* **Logout:** desktop and mobile shells use the existing `LogoutButton`, which calls `POST /api/v1/auth/logout`; no auth tokens are stored in browser storage.
* **Dashboard data:** student and faculty pages read only trusted server context and server-side repository data. Faculty assignments are scoped to the signed-in faculty profile id. Missing catalog or assignment data shows an empty/error notice and never invents records.
* **Live verification limit:** authenticated dashboard rendering and cross-role redirects are tested with pure guard/view-model tests and static source checks. They are not E2E-tested with real Firebase/Supabase credentials because no live credentials exist on this host.
