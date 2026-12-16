# Phase 6.2 Infrastructure Audit — Firebase and Supabase Readiness

Date: December 16, 2026  
Starting commit: `fde0475`  
Branch: `master`  
Scope: Stage A preparation only. No live Firebase or Supabase project was created, changed, or verified.

## 1. Audit method

This audit inspected the repository at commit `fde0475`. It did not create accounts, projects, credentials, database rows, or remote resources. It used repository files, migrations, tests, and existing documentation. Live integration remains unverified.

## 2. Existing Firebase implementation

### 2.1 Packages

- `firebase` `^13.5.1` is the browser SDK dependency.
- `firebase-admin` `^14.6.0` is the server SDK dependency.

### 2.2 Client files

- `src/lib/firebase/config.js`
  - Defines `FIREBASE_PUBLIC_ENV_KEYS`.
  - Reads six public variables with `NEXT_PUBLIC_FIREBASE_*`.
  - Requires `apiKey`, `authDomain`, `projectId`, and `appId`.
  - Rejects placeholder values such as `your_...` and `your_project_id`.
- `src/lib/firebase/client.js`
  - Creates or reuses a Firebase app lazily.
  - Provides registration, sign-in, ID token, password reset, verification email, reload, and sign-out helpers.
- `src/lib/firebase/ensureApp.js`
  - Reuses an existing Firebase app instance to avoid duplicate initialization.

### 2.3 Server files

- `src/server/firebase/admin.js`
  - Reads `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.
  - Normalizes escaped `\n` sequences in the private key.
  - Rejects placeholders.
  - Creates a named Admin app (`eduspark-admin`).
  - Verifies Firebase ID tokens and session cookies with revocation checks enabled.
- `src/server/auth/context.js`
  - Verifies Bearer ID tokens or the `eduspark_session` cookie.
  - Resolves the trusted profile and role from Supabase.
- `src/server/services/authService.js`
  - Exchanges a verified ID token for a Firebase session cookie.
  - Registers students only after email verification.
  - Submits faculty requests without granting a role.
  - Logs out and revokes refresh tokens.

### 2.4 Authentication features already implemented

- Email/password registration.
- Email verification.
- Login.
- Password reset.
- ID token verification.
- Five-day HttpOnly session cookie.
- Logout and refresh-token revocation.
- Trusted profile and role lookup.
- Student, faculty, and administrator role handling.
- Faculty request and approval workflow.

## 3. Existing Supabase implementation

### 3.1 Package

- `@supabase/supabase-js` `^2.120.1` is the database client dependency.

### 3.2 Server files

- `src/server/supabase/adminClient.js`
  - Reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
  - Creates a server-only client with no session persistence.
  - Rejects placeholder values.
  - Caches the client by URL and the last eight characters of the service-role key.
- `src/server/repositories/userRepository.js`
  - Uses the service-role client for profile, role, student, faculty, entitlement, request, assignment, and audit operations.
- `src/server/repositories/academicAdminRepository.js`
  - Uses the service-role client for academic master-data operations.

### 3.3 Database files

- `supabase/migrations/` contains eight ordered SQL migration files.
- `supabase/seed.sql` inserts only the three roles: `student`, `faculty`, and `admin`.
- `supabase/tests/database/001_schema_and_security.test.sql` defines pgTAP checks.
- `supabase/config.toml` defines local Supabase CLI settings and disables Supabase Auth for the local stack.

## 4. Migration file inventory

| File | Scope |
|---|---|
| `20261215000100_extensions_and_helpers.sql` | `pg_trgm` extension; `set_updated_at()`; `prevent_audit_log_mutation()` |
| `20261215000200_academic_master.sql` | 10 academic master tables |
| `20261215000300_identity_and_access.sql` | 8 identity and access tables |
| `20261215000400_examination_library.sql` | 11 library tables + 2 support tables |
| `20261215000500_assessment_and_early_support.sql` | 6 assessment and early-support tables |
| `20261215000600_study_planner.sql` | 6 study planner tables |
| `20261215000700_platform_management.sql` | 6 platform management tables |
| `20261215000800_row_level_security.sql` | RLS on all 49 tables; grants and revokes |

Total application tables: 49 (47 approved domain tables + 2 Phase 3 support tables).

## 5. Required environment variables

### 5.1 Public browser variables

| Variable | Used by | Public? |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Application URL | Yes |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase client config | Yes |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase client config | Yes |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase client config | Yes |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase client config | Yes |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase client config | Yes |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase client config | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase server URL and future public client use | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Documented public Supabase key | Yes |

### 5.2 Server-only variables

| Variable | Used by | Secret? |
|---|---|---|
| `FIREBASE_PROJECT_ID` | Firebase Admin | Yes |
| `FIREBASE_CLIENT_EMAIL` | Firebase Admin | Yes |
| `FIREBASE_PRIVATE_KEY` | Firebase Admin | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server client | Yes |
| `SUPABASE_STORAGE_BUCKET` | Documented future storage bucket | Configuration value |

### 5.3 Application policy variables

| Variable | Current value | Notes |
|---|---|---|
| `EDUSPARK_PAYMENT_MODE` | `simulated_demo` | No live payment gateway is enabled. |
| `EDUSPARK_PRICE_INR` | `59` | Fixed one-time price. |

### 5.4 Optional future variables

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

These are commented out in `.env.example` and must stay disabled until a payment gateway is approved.

## 6. Current database schema and security model

### 6.1 Schema

- 49 application tables.
- All application tables have primary keys.
- All application tables have at least one index.
- Firebase UIDs are stored as `TEXT` in `profiles.firebase_uid` and `faculty_requests.firebase_uid`.
- No foreign key references `auth.users`.
- `supabase/seed.sql` inserts only the three system roles.

### 6.2 RLS and grants

- RLS is enabled on all 49 tables.
- There are zero RLS policies.
- `anon` and `authenticated` have no table privileges.
- `PUBLIC` table, sequence, and function privileges are revoked.
- `service_role` retains server-only access and bypasses RLS.
- The audit log table rejects `UPDATE` and `DELETE`.
- Both database functions are `SECURITY INVOKER`.

### 6.3 Security boundary

The database is deny-by-default for direct client access. Authorization is enforced in the Next.js server layer after Firebase identity verification. The service-role key is not an authorization system by itself.

## 7. Current authentication and session flow

1. The browser Firebase SDK signs in or registers the user.
2. The browser obtains a Firebase ID token.
3. The browser calls `POST /api/v1/auth/session` with the ID token.
4. `firebase-admin` verifies the ID token with revocation checks.
5. The server resolves the trusted profile and role from Supabase.
6. The server creates a five-day Firebase session cookie named `eduspark_session`.
7. The cookie is HttpOnly, `SameSite=Lax`, `Secure` in production, and path `/`.
8. Protected pages and APIs verify the cookie or Bearer token.
9. Logout clears the cookie and revokes Firebase refresh tokens.

## 8. Missing configuration

No real infrastructure exists yet. The following items are missing:

- Firebase project.
- Firebase web app registration.
- Firebase Authentication provider configuration.
- Firebase Admin service account credentials.
- Supabase project.
- Supabase database password.
- Supabase project URL.
- Supabase anonymous key.
- Supabase service-role key.
- Applied remote migrations.
- Seeded roles on the remote database.
- Authorized academic catalog data.
- First administrator profile and role.
- Real `.env.local` file with non-placeholder values.

## 9. Setup prerequisites

Before Stage B, the user must have:

- A Google account for Firebase.
- A Supabase account.
- Node.js and npm installed.
- The repository at commit `fde0475`.
- A secure local password manager or secret store.
- A local `.env.local` file that is not committed.

## 10. Security risks and blockers

### 10.1 Current blockers

- No live Firebase project exists, so registration, login, verification, password reset, tokens, sessions, and logout cannot be tested against real services.
- No live Supabase project exists, so database connectivity, migrations, RLS, grants, and audit logging cannot be tested remotely.
- No administrator account exists, so faculty approval and academic catalog entry cannot be tested.
- No academic catalog data exists, so dashboards show honest empty states only.

### 10.2 Security controls to preserve

- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only.
- Keep `FIREBASE_PRIVATE_KEY` server-only.
- Do not add RLS policies to make client access easier.
- Do not expose roles or account status from browser input.
- Do not create an unauthenticated administrator endpoint.
- Do not commit `.env.local` or service-account JSON.
- Do not use Supabase Auth as the application identity provider.

### 10.3 Additional notes

- The Supabase Storage bucket `academic-resources` is documented but not created by migrations. It must be created and kept private when storage is implemented.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` is documented, but the current application uses the service-role client on the server. Direct browser Supabase access is not implemented.
- Payment variables are documented, but live payments remain disabled.
- Free-tier inactivity and storage limits must be reviewed before any pilot use.
