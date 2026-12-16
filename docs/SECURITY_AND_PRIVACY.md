# EduSpark – Security, Privacy & Payment Verification Specification

**Principle:** EduSpark handles student identities, academic performance, and payment records. Security and privacy controls are mandatory from Phase 0—never an afterthought.

---

## 1. Authentication & Application Security Controls

### 1.1 Identity & Credential Hygiene
* **Strong Passwords & Verification**: Enforce minimum password strength (client + Firebase policy) and mandatory email verification for students.
* **Controlled Secrets Management**:
  * Never commit `.env.local`, Firebase Admin private keys (`FIREBASE_PRIVATE_KEY`), or `SUPABASE_SERVICE_ROLE_KEY` to Git.
  * Provide `.env.example` with placeholder variable names only.
* **Token & Session Lifecycle (Phase 4 implemented)**: Browser Firebase SDK signs in and posts the ID token to `POST /api/v1/auth/session`; `firebase-admin` verifies it with revocation checks and issues a 5-day Firebase session cookie stored as `eduspark_session` with `HttpOnly`, `SameSite=Lax`, `Secure` in production and `Path=/`. Protected API routes verify either the session cookie or `Authorization: Bearer <idToken>` with `checkRevoked = true`. No token is stored in `localStorage` or `sessionStorage`. Logout clears the cookie and revokes refresh tokens (`revokeRefreshTokens`). Email verification is required before protected access; suspended/disabled accounts are blocked on every request from trusted `profiles.account_status`. Zod `.strict()` rejects mass-assignment fields such as `role`, `accountStatus` and `firebaseUid`.

### 1.2 Backend & API Hardening
* **Zod Validation Everywhere**: Reject unexpected fields (prevent mass-assignment of `role`, `account_status`, or `entitlement_status`).
* **Parameterized Queries**: Use Supabase query builder / parameterized SQL exclusively—never string-concatenated SQL.
* **No Data Leakage**: Strip `question_options.is_correct` and unreleased answers from student assessment-attempt responses until after submission.
* **Server-Side Rate Limiting**: Protect `/api/v1/auth/*`, `/api/v1/payments/*`, `/api/v1/library/reports`, and signed-URL generation against abuse.
* **Centralized Error Handling**: Never return raw database errors, stack traces, or internal paths in API responses; log details server-side.

---

## 2. File & Supabase Storage Security

1. **Private Buckets by Default**: `academic-resources` bucket must have `public = false`.
2. **Strict Upload Validation**:
   * Allow only approved MIME types (`application/pdf`, `image/png`, `image/jpeg`) verified by server-side header/magic-byte inspection where feasible, not just filename extension.
   * Enforce strict max file size (e.g., `15 MB` for PDFs, `5 MB` for answer diagrams) and sanitize filenames into UUID/hierarchy-based storage keys.
3. **Upload Ownership & Mandatory Review**: Record `uploaded_by` in `resource_files`. Newly uploaded files stay invisible to students (`draft` / `pending_review`) until an Administrator approves the parent `resources` record.
4. **Short-Lived Signed URLs**: Issue signed download/preview URLs (`expiresIn: 60–300s`) only after confirming user authentication, active status, publication status, and role/entitlement permissions.
5. **Malware Scanning Note**: Because serverless hosting (Vercel/Cloudflare) does not run native ClamAV daemons, either evaluate a free external/worker scanning option before opening wide faculty uploads or restrict uploads strictly to verified CMR faculty + Admin review.

---

## 3. Secure One-Time ₹59 Payment Verification

**Pricing Rule (Decisions 11 & 12):** Fixed **₹59 one-time access fee**. Never a recurring subscription. Entitlement duration remains configurable via `system_settings` and `access_entitlements.expires_at`.

### 3.1 Server-Verified Payment Flow
```text
Student (/student/profile or /pricing)
   │ 1. POST /api/v1/payments/initiate (authenticated student)
   ▼
Next.js Backend
   │ 2. Checks no active entitlement exists; creates `payments` row (`initiated`, 59.00 INR)
   │    Returns order/intent reference (or simulated demo session if payment_mode='simulated_demo')
   ▼
Payment Provider Checkout (Razorpay in prod / Clearly Labelled Simulator in demo)
   │ 3. Provider returns payment_id + order_id + cryptographic signature
   ▼
Next.js Backend (/api/v1/payments/verify & /api/v1/payments/webhook)
   │ 4. Server verifies HMAC-SHA256 signature using server-only secret
   │    Verifies amount === 5900 paise (₹59.00) and currency === 'INR'
   │ 5. Inside DB transaction:
   │    - Updates `payments.transaction_status = 'verified'` (idempotent on provider_payment_id)
   │    - Inserts/activates `access_entitlements` (`entitlement_status = 'active'`)
   │    - Writes `audit_logs` + `notifications`
   ▼
Student sees active access status
```

### 3.2 Critical Payment Security Rules
1. **Browser Cannot Grant Access**: Client callbacks can only trigger `/api/v1/payments/verify`; the server independently verifies the provider signature and amount (`₹59.00 INR`) before updating `payments` or `access_entitlements`.
2. **Separation of Records**: `payments` (financial transaction history) and `access_entitlements` (current authorization state) are separate tables so refunds, chargebacks, or admin revocations can revoke access without erasing financial history.
3. **Simulated Demo Integrity**: During pre-commercial demonstration (`payment_mode = 'simulated_demo'`), UI must clearly display **"Demo / Simulated Payment — No Real Money Charged"** and store `is_simulated = true` in `payments`.
4. **No Live Gateway Before Authorization**: Razorpay (or another Indian gateway) will not be connected to live keys until pricing, entitlement duration, commercial hosting, and institutional permissions are approved.

---

## 4. Student Privacy & Institutional Governance

* **Data Minimization**: Collect only required academic profile fields (name, email, CMR department, programme, regulation, year, semester).
* **No Public Student Exposure**: Individual student scores, weak topics, and study plans are strictly private—never exposed publicly or to un-assigned faculty.
* **Consent & Transparency**: Privacy Policy and registration flow must explain what learning/attempt data is collected and why; obtain appropriate institutional approval and student consent before any live CMR pilot.
* **Account Deletion & Retention**: Provide a clear account/data deletion request flow (`/student/profile` → `support_requests`) and configurable retention schedules for old assessment attempts and audit logs.
* **AI Privacy Rule**: Never send personal student academic records to external AI providers.

---

## 5. Reliability, Backups & Audit Trail

* **Version-Controlled Migrations**: All schema changes live in `supabase/migrations/`.
* **Immutable Audit Logging**: Administrative actions (role changes, faculty approvals, content approvals/rejections, account suspensions, payment reconciliations, `system_settings` updates) write append-only records to `audit_logs`.
* **Backup & Recovery**: Document and periodically export/back up critical academic master data and configuration before schema migrations (noting Supabase Free tier lacks automated Point-in-Time Recovery).

---

## 6. Database Security Baseline (Phase 3)

* **Deny-by-default RLS:** all 49 application tables have RLS enabled and **no policies**. `anon` and `authenticated` get zero rows and no write access. Do not add permissive policies to make tests pass.
* **Grant hardening:** in addition to RLS, `ALL` privileges on public tables, sequences and functions are revoked from `PUBLIC`, `anon`, and `authenticated`. `service_role` keeps server-only access. RLS alone is not treated as the authorization system.
* **service_role restrictions:** never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code (`NEXT_PUBLIC_*`) or commit it. A server query with `service_role` must still verify Firebase identity and enforce ownership, role, approval, and entitlement rules in `src/server/policies/`.
* **Firebase identity storage:** `profiles.firebase_uid` and `faculty_requests.firebase_uid` are external text references. No foreign key references `auth.users`, and Supabase Auth is not enabled as the application login provider.
* **Database invariants:** `payments` enforces fixed `59.00 INR`; `access_entitlements.expires_at` stays configurable and must be after `starts_at`; approved content requires an approver/reviewer; `exam_schedules` separates official and personal dates; `bookmarks` requires exactly one target; `audit_logs` rejects `UPDATE` and `DELETE` through a trigger.
* **SQL injection and secrets:** all migrations use static SQL with explicit constraints and no embedded credentials. `supabase/seed.sql` contains only the three system roles.
* **Local validation:** `npm run db:validate` and `npm run db:test` verify the migrations, constraints and deny behavior on real PostgreSQL compiled to WebAssembly (PGlite). pgTAP tests are provided for `supabase test db` when a local Supabase/Docker stack is available. No remote or production database was connected.
* **Known limitation:** RLS policies for future direct browser access and Supabase Storage bucket policies are not implemented in Phase 3.

## 7. Phase 5 Academic Catalog Security Review

* **Administrator-only writes:** all 22 `/api/v1/admin/academics/*` route files call handlers that authenticate the session and run `assertAdmin` before reading query/body data. Every exported service in `src/server/services/academicAdminService.js` also calls `assertAdmin` independently.
* **No trusted client input:** strict Zod schemas reject unknown fields and client-supplied role/status values. Parent record ids are validated as UUIDs and loaded through the server-side repository before writes; no unchecked foreign key is inserted.
* **Cross-institution protection:** server logic rejects departments/subjects/offerings that mix institutions or programmes, regulations that do not belong to the programme, year numbers beyond programme duration, and semester numbers that do not match their year. Updates validate the merged record.
* **Server-only data access:** all academic queries use the server-only Supabase `service_role` client inside `src/server/repositories/academicAdminRepository.js`. Academic admin client components never import server modules or credentials. No RLS policy was added and the 49-table deny-by-default baseline is unchanged.
* **Safe errors and logging:** handlers use the existing safe error envelope; database error codes are mapped to `409 DUPLICATE_RECORD`, `400 INVALID_REFERENCE` or a generic safe error. No SQL text or stack traces are returned. Audit metadata contains only safe entity identifiers and changed field names; it never contains tokens, passwords or service credentials.
* **Audit immutability:** academic create/update/status actions append to `audit_logs`. The Phase 3 `audit_logs_prevent_update_delete` trigger remains unchanged, so audit rows cannot be updated or deleted.
* **No fake institutional data:** no CMR institution, department, programme, regulation, subject, unit or topic is seeded or inserted by Phase 5 code. Empty states are shown until an administrator enters authorized data.
* **Static checks:** `tests/security/academicAdminSecurity.test.js` verifies thin route wrappers, `assertAdmin` coverage per service export, and no server/secret imports in academic client components. Integration tests verify unauthorized and cross-institution rejection with an in-memory repository fake.

## 8. Phase 6 Website and Dashboard Security Review

* **Protected pages:** every student, faculty and admin dashboard keeps a server-side `requirePageUser` guard with explicit `allowedRoles`. Suspended/disabled accounts, unapproved faculty and cross-role URL changes remain blocked through the pure `evaluatePageUserAccess` evaluator.
* **No client-only authorization:** the shared `WorkspaceShell` and mobile drawer show navigation only. They do not decide permissions, and no role/status is read from query parameters, local storage or session storage.
* **Safe logout:** desktop and mobile shells use the existing `LogoutButton` and `POST /api/v1/auth/logout`; no new token storage or auth provider was added.
* **Trusted dashboard data:** student context is mapped from raw server profile/catalog rows; faculty assignments are fetched only for the signed-in faculty profile. Missing or failed loads show honest empty/error notices. No student marks, CGPA, attendance, exam schedules, scores or activity records are fabricated.
* **Public content honesty:** public pages label proposed modules as planned/coming soon and state that payments are not enabled, CMR adoption is not claimed, and CMR catalog data is not preloaded.
* **Client boundary checks:** `tests/security/phase6DashboardSecurity.test.js` verifies server role guards, admin academic guards, secure logout usage, no server imports in new client navigation components and no role-switching query behavior.
* **Live limit:** authenticated browser/dashboard security is verified by unit/security tests, not live-service Playwright tests, because no real Firebase/Supabase credentials are present.
