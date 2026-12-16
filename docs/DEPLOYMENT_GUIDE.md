# EduSpark – Deployment, Hosting & Cost Strategy Guide

**Local Verified Baseline:** Windows 64-bit · Node.js `v24.18.0` · npm `11.16.0` · Git `2.55.0`  
**Target Development Cost:** ₹0 during initial build and non-commercial HOD demonstration

---

## 1. Free-Tier Service Limits & Commercial Hosting Evaluation (Decision 15)

### 1.1 Hosting Policy Warning (Vercel Hobby vs. Commercial ₹59 Launch)
* **Vercel Hobby Plan (Free)**: Suitable **only** for local/non-commercial development previews and pre-payment HOD demonstrations (`100 GB` Fast Data Transfer, `10 GB` Fast Origin Transfer, `1M` function invocations/mo). **Vercel Hobby Terms of Service strictly prohibit commercial or revenue-generating applications.**
* **Commercial Launch Requirement**: Before accepting any real ₹59 payments from students, EduSpark **must** evaluate and migrate to a commercial-eligible hosting plan:
  * **Option A – Cloudflare Workers / Pages (Free or Paid $5/mo)**: Free tier permits commercial SaaS usage (subject to `100,000` requests/day and `10 ms` CPU time per invocation on Free; Next.js runs via OpenNext adapter).
  * **Option B – Vercel Pro ($20/seat/month)**: Full native Next.js App Router support for commercial products.

### 1.2 Backend & Identity Service Limits
| Service | Free Tier Allowance | Operational Risks & Upgrade Triggers |
| :--- | :--- | :--- |
| **Firebase Authentication (Spark)** | **50,000 MAUs/mo** (soft cap **3,000 DAUs**) for Email/Password | Email/Password + verification + reset stay free. **SMS/Phone OTP is never free** (avoid enabling). |
| **Supabase Free Plan** | **500 MB** PostgreSQL, **1 GB** Storage, **10 GB** total egress/mo (`5 GB` uncached + `5 GB` cached), **2 active projects** | **Auto-pauses after 7 days of inactivity**; lacks automated PITR backups. PDFs across 4 B.Tech years can exceed `1 GB` storage or `10 GB` egress quickly—enforce PDF compression & short-lived signed downloads. **Supabase Pro ($25/mo)** removes 7-day pausing and adds capacity. |
| **GitHub Free Plan** | Unlimited private/public repositories | Standard repository collaboration & CI limits |

### 1.3 Expected Future Costs (When Scaling Beyond Demo)
1. **Payment Gateway (e.g., Razorpay)**: `₹0` setup/AMC; standard **2% + 18% GST (~2.36%)** per domestic/UPI transaction (~**₹1.39** fee on a ₹59 payment, netting ~₹57.61 before applicable taxes). RuPay Credit Card on UPI carries 2.15% + GST.
2. **Commercial Hosting**: Cloudflare Workers Paid (`$5/mo`) or Vercel Pro (`$20/seat/mo`) once accepting payments.
3. **Database & File Storage Expansion**: Supabase Pro (`$25/mo`) when approaching 500 MB DB, 1 GB storage, 10 GB egress, or requiring zero auto-pause + automated backups.
4. **Custom Domain & Transactional Email**: Annual `.in`/`.com` domain cost + email service beyond free limits (if adding payment receipts/admin alerts outside Firebase Auth emails).
5. **AI APIs**: **₹0** initially (deterministic Early-Support & Planner; never add paid AI APIs without explicit budget approval).

---

## 2. Environment Variable Contract (`.env.example`)

Secrets must **never** be committed to Git. Only `NEXT_PUBLIC_*` keys are exposed to the browser:

```dotenv
# Public Client Configuration (Browser-Safe)
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Server-Only Secrets (NEVER prefix with NEXT_PUBLIC_)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Payment & Policy Configuration
EDUSPARK_PAYMENT_MODE=simulated_demo
EDUSPARK_PRICE_INR=59
# RAZORPAY_KEY_ID=            # Enable only when authorized for live payments
# RAZORPAY_KEY_SECRET=        # Server-only
# RAZORPAY_WEBHOOK_SECRET=    # Server-only
```

---

## 3. Pre-Deployment Checklist

1. Confirm all tests pass (`npm run lint`, Vitest unit/integration/security suites, Playwright E2E, `npm run build`).
2. Confirm RLS is enabled (deny-all for `anon`/`authenticated`) across all 49 application tables (47 approved + 2 Phase 3 support tables) and the `academic-resources` Storage bucket is private (`public = false`).
3. Confirm `EDUSPARK_PAYMENT_MODE=simulated_demo` for HOD demonstration (never display simulated payments as real revenue).
4. Verify Firebase authorized domains match the deployment domain.
5. Export a clean pre-deployment SQL backup of academic master data (`institutions`, `departments`, `regulations`, `subjects`, `subject_offerings`).

---

## 4. Rollback & Recovery Procedures

* **Application Rollback**: Re-promote the previous verified immutable deployment artifact in the hosting dashboard (Vercel/Cloudflare) and verify `/api/v1` health.
* **Database Rollback**: Every migration in `supabase/migrations/` must have a documented forward-fix or paired down-migration plan; always take a `pg_dump` snapshot prior to applying destructive migrations on Supabase Free tier.
* **Key Rotation**: If any server secret (`FIREBASE_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, webhook secret) is suspected exposed, rotate immediately in the provider console, update host env vars, and redeploy.

---

## 5. Phase 3 Database Migration & Local Workflow

### 5.1 Apply Migrations

* Migration files live in `supabase/migrations/` and are ordered by timestamp. Apply them in filename order.
* `supabase/seed.sql` inserts only the three system roles. It does not create CMR academic data.
* **Do not connect this project to a production database during development.** Phase 3 was validated without any remote Supabase project or real credentials.

### 5.2 Local Validation Commands (No Remote Connection)

| Command | Requires | Purpose |
| :--- | :--- | :--- |
| `npm run db:validate` | Node.js only | Static checks on migrations, constraints, RLS statements and seed safety. |
| `npm run db:test` | Node.js only | Applies all migrations and seed to an in-memory real PostgreSQL engine (PGlite) and tests constraints/RLS behavior. |
| `supabase start` | Supabase CLI + Docker | Start the official Supabase local stack (not installed on the Phase 3 host). |
| `supabase db reset` | Supabase CLI + Docker | Rebuild the local database from `supabase/migrations/` and `supabase/seed.sql`. |
| `supabase test db` | Supabase CLI + Docker | Run pgTAP tests in `supabase/tests/database/`. |

### 5.3 RLS and Service-Role Reminder

* All 49 tables have RLS enabled with zero policies. Keep it deny-by-default.
* `SUPABASE_SERVICE_ROLE_KEY` stays server-only. It bypasses RLS, so server-side Firebase token checks and policies are still required.
* No permissive browser policies were added. Do not add them just to pass a test or a quick client query.
* Supabase Storage bucket setup (`academic-resources`, private) is not part of Phase 3 migrations; configure it in its own later phase.

### 5.4 Known Limitations

* Supabase CLI, Docker, and a local PostgreSQL server were not available on the Phase 3 host. `supabase db reset`, `supabase test db`, and full Supabase stack checks are **NOT RUN**.
* PGlite does not provide PostgREST, Supabase Auth, or Storage. It verifies SQL migrations, constraints, triggers and RLS behavior only.
* No remote Supabase project was created or connected.

## 6. Phase 5 Administrator Academic Catalog Setup

* **Environment:** Phase 5 uses the same `.env.local` variables as Phase 4: Firebase Web SDK public values, Firebase Admin server values (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`), `NEXT_PUBLIC_SUPABASE_URL` and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Never expose the service-role key to the browser.
* **Database:** apply all Phase 3 migrations in filename order and `supabase/seed.sql` (which inserts only the three roles). Phase 5 adds no migration and inserts no academic rows. Deny-by-default RLS and zero policies remain unchanged.
* **Administrator access:** provision an active Firebase account with a trusted `profiles` row (`account_status = 'active'`, `email_verified = true`) and an active `user_roles` row for the seeded `admin` role. Public admin registration remains disabled. No bootstrap script or credentials are included in the repository.
* **Entering academic data:** sign in as an active administrator and open `/admin/academics`. If the catalog is empty, the overview shows a clear empty-catalog notice. Create records in order: institution → department → academic programme → regulation → academic year → semester → subject → subject offering → syllabus unit → topic. Enter only authorized CMR data; the repository contains no CMR catalog rows and no demonstration records are inserted automatically.
* **Live verification still required:** no real Firebase project or remote Supabase project was connected during Phase 5. Before relying on the UI, verify the session flow, administrator role lookup, applied migrations, RLS grants and catalog writes against the real services.
* **Operational notes:** academic admin API responses use `Cache-Control: no-store`. Academic writes append to `audit_logs`; the audit table rejects updates and deletes. Because Supabase REST requests are separate, a failed audit insert after a catalog write returns `AUDIT_LOG_FAILED` and should be investigated; no single-transaction RPC was added in Phase 5.

## 7. Phase 6 Website and Dashboard Deployment Notes

* **Environment and migrations:** Phase 6 adds no environment variables, migrations, database policies, auth providers or dependencies. Use the same `.env.local` values and migration order as Phases 4–5.
* **Public pages:** `/`, `/about`, `/features`, `/how-it-works`, `/departments`, `/pricing`, `/contact` and `/legal` are public and do not require Firebase/Supabase configuration. On a server without Supabase server credentials, authenticated dashboard pages show the existing `ServiceUnavailable` boundary.
* **Dashboard data:** student dashboard reads the signed-in student profile and the active academic catalog. Faculty dashboard reads the approved faculty profile, the faculty member’s assignment rows and matching offering summaries. If no catalog or assignments exist, honest empty states show. There is no seed data to install.
* **Live verification checklist:** after real credentials are configured, sign in as each role and check: student sees only `/student/dashboard`; faculty sees only `/faculty/dashboard` and approved assignments; admin sees `/admin/dashboard`, `/admin/faculty-requests` and all `/admin/academics/*` pages; logout clears the session; direct URL changes across roles redirect appropriately; mobile drawer navigation works on a small viewport.
* **Payment note:** the proposed ₹59 price is informational only on `/pricing` and dashboards. No payment gateway, checkout or entitlement activation is active.
