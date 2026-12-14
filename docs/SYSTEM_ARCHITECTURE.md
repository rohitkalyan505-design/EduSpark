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
| Styling | Tailwind CSS + `@tailwindcss/postcss` | `4.x` | CSS-first `@import "tailwindcss";` & `@theme` tokens (light theme only) |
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

### 5.1 Query & Data Growth Strategy
* **Academic Master vs. Activity Separation**: Slowly changing academic structure (`institutions` through `topics`) is strictly separated from high-volume student activity (`assessment_attempts`, `attempt_answers`, `study_sessions`, `audit_logs`).
* **Pagination & Projections**: Every list endpoint enforces bounded pagination (`page`, `pageSize` capped e.g. `<= 50`) and selects only screen-required columns.
* **Measured Caching**: Read-heavy academic master trees (CMR departments, regulations, subjects) can use short-TTL server caching (`revalidateTag`) invalidated when an Admin edits academic structure.
* **Search**: Initial search uses indexed PostgreSQL `ILIKE` / `pg_trgm` / `tsvector` full-text indexes on `subjects`, `resources`, `questions`, and `question_papers`—no paid search cluster until telemetry proves need.

### 5.2 Deterministic Early-Support & Study Planner (₹0 AI Cost)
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
