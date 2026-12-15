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

> **Phase 3 verification note:** The migration and RLS deny behavior were tested against real PostgreSQL through PGlite (`npm run db:test`). The Supabase CLI local stack and pgTAP suite were not run because Docker/Supabase CLI are unavailable on this host. The Next.js middleware/policy layer does not exist yet (Phase 4/5).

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
