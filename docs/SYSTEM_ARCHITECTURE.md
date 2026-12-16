# EduSpark – System Architecture

**Runtime Target:** Node.js `v24.18.0` (verified local), Next.js `16.x` (App Router), React `19.x`, Tailwind CSS `4.x`  
**Language Mode:** JavaScript-first (`jsconfig.json`) with **JSDoc** typedefs and **Zod** schemas

---

## 1. High-Level Four-Layer Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PRESENTATION LAYER                                                   │
│    Next.js App Router (RSC + Client Components) · React 19              │
│    Tailwind CSS v4 (Light Theme) · shadcn/ui (JS) · Lucide · Recharts   │
│    React Hook Form + Zod client validation                              │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTPS + Firebase ID Token (Bearer)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. APPLICATION / BACKEND LAYER (Next.js Route Handlers: /api/v1/*)      │
│    Auth Middleware (Firebase Admin SDK token verification)              │
│    Authorization Policies (src/server/policies/)                        │
│    Zod Request Validation → Domain Services (src/server/services/)      │
│    Data Access Repositories (src/server/repositories/)                  │
└──────────────┬────────────────────────────────────────┬─────────────────┘
               │                                        │
               ▼                                        ▼
┌──────────────────────────────┐         ┌────────────────────────────────┐
│ 3. IDENTITY LAYER            │         │ 4. DATA & STORAGE LAYER        │
│    Firebase Authentication   │         │    Supabase PostgreSQL (47 tbl)│
│    Email/Password, Verify,   │         │    Supabase Storage (Private   │
│    Password Reset, Sessions  │         │    Buckets + Signed URLs)      │
└──────────────────────────────┘         └────────────────────────────────┘
                                                        ▲
                                                        │
                                         ┌──────────────┴─────────────────┐
                                         │ 5. OPTIONAL EXTERNAL SERVICES  │
                                         │    Payment Gateway (later)     │
                                         │    Transactional Email (later) │
                                         │    Monitoring / Alerts         │
                                         └────────────────────────────────┘
```

---

## 2. Technology Stack & Verified Compatibility

| Layer | Technology | Target Version | Role & Constraints |
| :--- | :--- | :--- | :--- |
| Framework | Next.js (App Router) | `16.x` (`16.5+`) | SSR/RSC pages, route groups, `/api/v1/*` Route Handlers |
| UI Library | React / React DOM | `19.x` | Server Components by default; `"use client"` for hooks/charts/forms |
| Styling | Tailwind CSS + `@tailwindcss/turbopack` | `4.x` (`4.3.3` installed) | CSS-first `@import "tailwindcss";` & `@theme inline` tokens (light theme only). Configured as a Turbopack loader rule for `*.css` in `next.config.mjs`. No `postcss.config.mjs` is used. |
| Fonts | System font stack | N/A | No external font requests. `--font-sans` and `--font-mono` in `src/app/globals.css` use `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, ...` and monospace equivalents. |
| UI Primitives | `shadcn/ui` (JS) + `lucide-react` | `latest` / `^1.91.0` | `components.json` configured with `"tsx": false` |
| Forms & Validation | `react-hook-form`, `zod`, `@hookform/resolvers` | `^7.93`, `^4.6`, `^7.0` | Shared Zod schemas validate both browser forms & API payloads |
| Charts | `recharts` | `^3.11.3` | Topic mastery & progress charts inside Client Components |
| Identity | `firebase` (client) + `firebase-admin` (server) | `^13.5`, `^14.6` | Admin SDK requires Node `22+` (satisfied by Node `24.18.0`) |
| Data & Storage | `@supabase/supabase-js` | `^2.110+` | Requires Node `22+`; used exclusively inside server repositories |
| Testing & Lint | `vitest`, `@playwright/test`, `eslint`, `eslint-config-next` | `^5.1`, `^1.66`, `10.x` | Flat ESLint config (`eslint.config.mjs`) |

---

## 3. Core Architectural Principles

### 3.1 Clean Backend Layering (No Fat Route Handlers)
Every API request flows strictly through four separated server layers under `src/server/`:
1. **Route Handler (`src/app/api/v1/.../route.js`)**: Parses HTTP request, invokes auth middleware, parses body/query with Zod, delegates to a service, and formats standardized JSON responses.
2. **Middleware & Policies (`src/server/middleware/`, `src/server/policies/`)**: Verifies Firebase ID token, loads `profiles` + `user_roles` + account status + entitlement, and checks RBAC/subject-scope permissions.
3. **Domain Services (`src/server/services/`)**: Implements business logic across the **10 core backend modules**:
   `Auth`, `Users`, `Academics`, `Library`, `Assessment`, `Early-Support`, `Planner`, `Payments`, `Notifications`, `Administration`.
4. **Repositories (`src/server/repositories/`)**: Single database/storage access layer wrapping Supabase queries and Storage signed-URL calls. **Never duplicate database queries directly inside UI components or Route Handlers.**

### 3.2 Firebase-to-Next.js-to-Supabase Integration Model
Firebase Authentication and Supabase PostgreSQL are independent systems. Signing into Firebase does **not** create a Supabase session:
1. User authenticates in the browser via Firebase JS SDK and obtains a short-lived **Firebase ID token** (JWT).
2. Browser sends `Authorization: Bearer <idToken>` (or HttpOnly session cookie verified server-side) to Next.js Route Handlers.
3. Next.js verifies the signature, expiry, issuer, and `email_verified` status using **Firebase Admin SDK** (`firebase-admin`).
4. Next.js extracts `uid` from the verified token (never from the request body) and queries Supabase (`profiles` + `user_roles`) using the **server-only Supabase client (`service_role` key)**.
5. Policies validate account status (`active`), role (`student` / `faculty` / `admin`), faculty approval & subject assignment, or student ₹59 entitlement before reading/writing data.
6. Database RLS on `anon` and `authenticated` Postgres roles is locked to **deny-all by default** as defense-in-depth, ensuring zero direct unauthenticated browser access to Supabase tables or buckets.

### 3.3 Database Foundation (Phase 3)

The database layer is implemented in `supabase/`:

* `supabase/migrations/` contains eight ordered SQL migrations (helpers/extensions, Academic Master, Identity & Access, Examination Library, Assessment & Early-Support, Study Planner, Platform Management, RLS/grants).
* All **47 approved domain tables** plus two Phase 3 support tables (`important_question_set_items`, `resource_access_logs`) are created. Total: **49 application tables**.
* `supabase/seed.sql` inserts only the three system roles. No CMR academic catalog data is seeded.
* RLS is enabled on all 49 tables with **zero policies**. Table, sequence and function grants are revoked from `PUBLIC`, `anon`, and `authenticated`; `service_role` keeps server-only access.
* Firebase UIDs are stored as text references. No foreign key points to `auth.users`.
* Server-side repositories must use `service_role` only after Firebase token verification and policy checks in `src/server/policies/`. The database schema does not replace those checks.
* Local database tests: `npm run db:validate` (static migration checks) and `npm run db:test` (migrations and RLS behavior on embedded PostgreSQL through PGlite). `supabase test db` pgTAP definitions are in `supabase/tests/database/` for use when Docker and Supabase CLI are available.

See [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) Section 6 for the full inventory, constraints, indexes, triggers and limitations.

### 3.4 Phase 5 Administrator Academic Catalog Layer

* **Routes:** thin Route Handlers under `src/app/api/v1/admin/academics/*` forward to `src/server/http/academicAdminHandlers.js`.
* **Authorization and validation:** handlers authenticate with the Phase 4 session/Bearer mechanism, call `assertAdmin`, then parse query/body with strict Zod schemas from `src/lib/validation/academicAdminSchemas.js`.
* **Business rules:** `src/server/services/academicAdminService.js` owns explicit entity mapping, DTO serialization, cross-table relationship validation and audit metadata. Every service export calls `assertAdmin` again as defense in depth.
* **Data access:** `src/server/repositories/academicAdminRepository.js` is the only academic catalog Supabase access layer. It uses fixed table/column metadata, parameterized Supabase query builders, bounded pagination (`pageSize <= 50`), exact counts for the overview and append-only `audit_logs` inserts. No generic client-supplied table or column names are accepted.
* **UI:** `/admin/academics/*` pages use `requirePageUser({ allowedRoles: ['admin'] })` server-side plus `AdminAcademicShell` navigation. Client components fetch only same-origin admin APIs. Shared list/form/table behavior lives in `AcademicManagerPanel`; entity fields, columns and filters are declared in `academicEntityConfigs.js`, while relationship rules stay on the server.
* **Caching:** administrator catalog responses use `Cache-Control: no-store`; counts and lists are read from the database rather than cached. No cache invalidation dependency on unrelated student/faculty state was introduced.
* **Schema:** no Phase 3 migration was changed and no table was added. Phase 5 works with the existing columns and constraints, including tables that have no `is_active` or `updated_at` column.

### 3.5 Phase 6 Website, Shell and Dashboard Layer

* **Public layout:** `SiteHeader` (client component) and `SiteFooter` are shared across public pages. `PublicPageShell` provides the consistent hero/header/footer layout for `/about`, `/features`, `/how-it-works`, `/departments`, `/pricing`, `/contact` and `/legal`. The homepage at `/` uses the same header/footer and the approved light-theme token palette.
* **Authenticated shell:** `WorkspaceShell` receives the trusted role, active path, user name and email from server pages. It renders the fixed desktop sidebar, mobile drawer (`WorkspaceMobileMenu`), role navigation (`WorkspaceNavList`), trusted profile summary and the existing secure `LogoutButton`. Permissions are never derived from browser state.
* **Navigation model:** `src/lib/navigation/workspaceNavigation.js` contains pure role navigation data. Enabled items only point to implemented routes; future modules use `enabled: false`, `href: null` and a short description. Students never see faculty/admin links; faculty never see admin links.
* **Page authorization:** `src/server/auth/pageAccess.js` provides the pure evaluator `evaluatePageUserAccess(context, options)`, used by `requirePageUser` in `src/server/auth/pageAuth.js`. It preserves the existing server redirect behavior for unauthenticated, unverified, missing-profile, suspended/disabled, wrong-role and unapproved-faculty states. Every protected dashboard and Phase 5 admin page still calls `requirePageUser` server-side.
* **Dashboard view models:** `src/lib/dashboard/dashboardView.js` maps trusted raw student/faculty profiles and catalog rows (including snake_case fields) into readable view data. `buildStudentAcademicContext` and `buildFacultyContext` show honest unavailable/empty notices. `buildFacultyDashboardView` uses only real `faculty_assignments` rows and `listSubjectOfferingSummariesByIds` summaries from `academicRepository`. No marks, CGPA, attendance, assessments, study hours or other invented data are produced.
* **Admin integration:** the administrator dashboard, faculty request page and all 11 `/admin/academics/*` pages keep their Phase 5 functions and now pass trusted role/user/path data to the shared shell. `AdminAcademicShell` retains the in-page academic navigation.
* **Caching:** public pages are static where possible; authenticated dashboard pages remain dynamic (partial prerender) and must not be cached across users. No database migrations, RLS policies, auth providers or dependencies were added in Phase 6.

---

## 4. Storage Architecture & Document Delivery

* **Private Buckets Only**: PDFs (question papers, notes, answer diagrams) reside in private Supabase Storage buckets—never as `bytea` columns in PostgreSQL and never in public buckets.
* **Logical Object Naming Scheme**:
  ```text
  academic-resources/
    {institution-id}/
      {department-id}/
        {regulation-id}/
          {year}/
            {semester}/
              {subject-id}/
                question-papers/
                important-questions/
                answers/
                notes/
  ```
  *(Note: `institution-id` is included at the top of the logical path—defaulting to CMR Engineering College's UUID—so future multi-institution expansion requires zero path migration.)*
* **Authorized Signed URLs**: When an authorized user requests a preview/download, the backend checks publication status, entitlement/role scope, logs the access if applicable, and returns a **short-lived signed URL** (e.g., 60–300 seconds TTL).
* **Upload Constraints**: Server-enforced MIME type (`application/pdf`, `image/png`, `image/jpeg` for diagrams), file size caps (e.g., 10–15 MB max per PDF), upload ownership metadata in `resource_files`, and mandatory Admin approval before student visibility.

---

## 5. Scalability, Search & Deterministic "AI" Architecture

### 5.1 Next.js Caching, Prefetching & Worker Configuration (Phase 2.2)

Current baseline in `next.config.mjs`:
* **`cacheComponents: true`** enables Next.js 16 Cache Components: data fetching is dynamic by default, caching is opt-in with `use cache` / `cacheLife` / `cacheTag`, and Partial Prerendering is the default behavior. Cache Components requires the Node.js runtime (no `runtime = 'edge'`).
* **`partialPrefetching: true`** is set explicitly as required with `cacheComponents`. Links prefetch one reusable App Shell per route; route-specific data resolves after navigation.
* **`experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"`** is set because the default child-process strategy fails with `EACCES` on this Windows host, and Node.js `>= 24.13.1` falls back to child processes when worker threads are not forced. This setting bypasses Next.js protection against a known Node.js worker-thread teardown crash; review it when upgrading Node.js or Next.js.
* **Public home page**: `/` is currently statically prerendered. No cache directives are used yet.

**Future authenticated-route caching requirements (not yet implemented):**
1. Authenticated student, faculty, and admin routes must never be cached publicly or shared across users. Any `use cache` entry that reads user identity, role, entitlement, or attempt data must include a user-scoped cache key or avoid caching entirely.
2. Read-heavy public academic master data (departments, regulations, subjects) may use `use cache` with short `cacheLife` and `cacheTag` values, invalidated by Admin CMS writes.
3. Never cache Route Handler responses that return private files, signed URLs, payment status, or assessment answers without explicit per-user cache keys.
4. Dynamic APIs such as `cookies()` and `headers()` must be read inside the route or a request-scoped function; keep session-dependent UI out of statically prerendered shells or let Partial Prerendering stream it.
5. Re-verify these rules with tests when Firebase Auth and Supabase are connected.

### 5.2 Query & Data Growth Strategy
* **Academic Master vs. Activity Separation**: Slowly changing academic structure (`institutions` through `topics`) is strictly separated from high-volume student activity (`assessment_attempts`, `attempt_answers`, `study_sessions`, `audit_logs`).
* **Pagination & Projections**: Every list endpoint enforces bounded pagination (`page`, `pageSize` capped e.g. `<= 50`) and selects only screen-required columns.
* **Measured Caching**: Read-heavy academic master trees (CMR departments, regulations, subjects) can use short-TTL server caching (`revalidateTag`) invalidated when an Admin edits academic structure.
* **Search**: Initial search uses indexed PostgreSQL `ILIKE` / `pg_trgm` / `tsvector` full-text indexes on `subjects`, `resources`, `questions`, and `question_papers`—no paid search cluster until telemetry proves need.

### 5.3 Deterministic Early-Support & Study Planner (₹0 AI Cost)
* **Early-Support Engine**: Computes topic accuracy `correct / total`, weighted recency score (comparing last $N$ attempts vs. historical baseline), repeated-mistake flags (same question or sub-topic missed $\ge 2$ times), and threshold rules (e.g., `< 50%` *Needs More Practice*, `50%–79%` *Revise & Reassess*, `>= 80%` *On Track*).
* **Study Planner Engine**: Prioritizes topics using `urgency (days to exam) × weakness (1 - accuracy) × unfinished_tasks`, slots study blocks within `planner_preferences.daily_hours_limit`, inserts mandatory breaks, and outputs editable `study_tasks`.
* **No External AI Data Leakage**: Student identities and performance records are never transmitted to external AI APIs.

---

## 6. Free-Tier Limits & Scaling Strategy

| Stage | Target Scope | Operational Focus |
| :--- | :--- | :--- |
| **Stage 1: Initial Demo** | Sample/approved test dataset, HOD evaluation | Verify architecture, RBAC, and simulated ₹59 flow at ₹0 |
| **Stage 2: College Pilot** | Authorized CMR Engineering College data & consented testers | Monitor Supabase 500 MB DB, 1 GB storage, 10 GB egress; enforce PDF compression |
| **Stage 3: Initial Rollout** | Paid ₹59 cohort | **Migrate off Vercel Hobby** (non-commercial) to commercial-eligible hosting; upgrade Supabase Pro ($25/mo) if 7-day auto-pause, 1 GB storage, or 10 GB egress thresholds approach |
| **Stage 4: Larger Adoption** | Full CMR multi-year traffic | Materialized topic analytics, read caching, retention archiving for old attempt logs |
| **Stage 5: Multi-College** | Beyond CMR Engineering College | Tenant-scoped admin roles using existing `institutions` hierarchy |
