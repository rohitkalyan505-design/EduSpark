# EduSpark – Architectural & Product Decision Log

This log records all finalized baseline decisions from `EDU SPARK.pdf`, our initial environment audit, resolved blueprint contradictions, and remaining open items requiring stakeholder confirmation.

---

## 1. Finalized Decisions

| ID | Decision | Rationale / Source |
| :--- | :--- | :--- |
| **DEC-001** | **JavaScript-first development using JSDoc and Zod** | PDF Section 6 + Finalized Decision 1. Keeps codebase approachable while maintaining runtime validation (`Zod`) and IDE contracts (`JSDoc` + `jsconfig.json`) without mixed `.ts`/`.js` friction. `src/types/` replaced by JSDoc + Zod schemas in `src/lib/validation/`. |
| **DEC-002** | **Next.js App Router (`16.x`), React (`19.x`), Tailwind CSS v4 (`4.x`)** | Verified compatible with local Node.js `v24.18.0` and npm `11.16.0`. Uses CSS-first `@theme` configuration in `globals.css`. |
| **DEC-003** | **shadcn/ui configured for JavaScript** | Finalized Decision 3. `components.json` configured with `"tsx": false` + `lucide-react` + `recharts`. |
| **DEC-004** | **Light theme only initially** | Finalized Decision 4 & PDF Section 2.1 (`#FFFFFF`, `#F3F5F9`, `#173B70`, `#7955B8`). Overrides dark-mode slide visuals shown in PDF illustrations. |
| **DEC-005** | **Firebase Authentication for identity** | PDF Section 6.2 & Decision 5. Email/password, email verification, and password reset. Phone SMS OTP excluded to stay within ₹0 Spark tier. |
| **DEC-006** | **Supabase PostgreSQL + private Supabase Storage** | PDF Sections 6.3, 8.2 & Decision 6. Relational 47-table model + private `academic-resources` bucket with short-lived signed URLs. |
| **DEC-007** | **Mandatory Administrator approval for faculty content** | Decision 7 (resolves PDF p. 24 ambiguity). Faculty cannot self-approve or self-publish resources, questions, answers, or assessments. |
| **DEC-008** | **CMR Engineering College as initial institution scope** | Decision 8. Initial seed targets CMR Engineering College while preserving `institutions` table and `{institution-id}` storage prefix for future expansion. |
| **DEC-009** | **Regulation mandatory on student academic profile** | Decision 9 (resolves PDF p. 5 vs. p. 19 gap). `student_profiles` stores `regulation_id` alongside department, programme, year, and semester. |
| **DEC-010** | **Official vs. personal exam date separation** | Decision 10 (resolves PDF p. 6 ambiguity). Admins manage `official_admin` exam calendar dates; students manage `student_personal` study dates in `exam_schedules`. |
| **DEC-011** | **Fixed ₹59 one-time payment (never a subscription)** | PDF Section 9 & Decision 11. Server-verified payment writes `payments` and separately activates `access_entitlements`. |
| **DEC-012** | **Configurable entitlement duration (`expires_at` nullable)** | PDF p. 42 & Decision 12. Controlled via `system_settings` and `access_entitlements` until B.Tech-course vs. lifetime policy is finalized. |
| **DEC-013** | **Server-side Firebase verification + `service_role` + deny-all RLS** | PDF Section 6.4 & Decision 13 (resolves RLS vs. `service_role` ambiguity). Next.js verifies Firebase ID tokens, enforces policies in `src/server/policies/`, queries Supabase server-side, and locks `anon`/`authenticated` RLS to deny-all. |
| **DEC-014** | **No paid APIs / ₹0 initial build strategy** | PDF Section 10 & Decision 14. Early-Support & Study Planner run deterministically without paid AI APIs. |
| **DEC-015** | **Commercial hosting evaluation before live payments** | Audit finding & Decision 15. Vercel Hobby prohibits commercial apps; evaluate Cloudflare Workers/Pages or Vercel Pro before accepting real ₹59 payments. |
| **DEC-016** | **Reconciled Documentation & App Route Map** | Resolved PDF p. 50 vs. p. 73 doc names (11 docs in `docs/` including `SECURITY_AND_PRIVACY.md`) and aligned `/student/bookmarks`, `/student/help`, `/faculty/reviews`, `/faculty/notifications`, `/faculty/profile`, `/admin/notifications`, `/admin/audit-logs`. |
| **DEC-017** | **Tailwind CSS v4 via `@tailwindcss/turbopack` loader** | Phase 2.2 implementation. Tailwind is configured as a Turbopack loader rule for `*.css` in `next.config.mjs`; no `postcss.config.mjs` exists. Design tokens stay in `src/app/globals.css` with `@theme inline`. |
| **DEC-018** | **System font stack (no external font network requests)** | Phase 2.2 implementation. `src/app/globals.css` defines `--font-sans` and `--font-mono` using system fonts (`ui-sans-serif`, `system-ui`, `Segoe UI`, etc.). This keeps builds offline-safe and avoids third-party font requests for student privacy. |
| **DEC-019** | **Next.js 16 Cache Components + Partial Prefetching baseline** | Phase 2.2 configuration: `cacheComponents: true`, `partialPrefetching: true`. Future authenticated routes must not be cached across users; see `SYSTEM_ARCHITECTURE.md` Section 5.1. |
| **DEC-020** | **Windows worker strategy for Turbopack** | `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` is required on this Windows host because child processes fail with `EACCES` and worker threads otherwise fall back to child processes on Node.js `>= 24.13.1`. This bypasses a known Node.js worker-thread crash guard; re-check on Node.js/Next.js upgrades. |
| **DEC-021** | **Favicon location** | The favicon is the App Router metadata file `src/app/favicon.ico`. No `public/favicon.ico` file exists. |
| **DEC-022** | **Content review decision field naming** | Phase 3 resolves the narrative vs. table conflict in `DATABASE_SCHEMA.md`: `content_reviews` uses `decision` with values `pending`, `approved`, `changes_requested`, `rejected`, and the reviewer FK is `reviewer_id`. `resources.publication_status` keeps `pending_review` for content awaiting approval. |
| **DEC-023** | **Dedicated resource access logging table** | Phase 3 adds `resource_access_logs` (`profile_id`, `resource_id`, `action_type` in `view`/`download`, `created_at`) for student recently-viewed and download history. High-volume access events are not mixed into the administrative/security `audit_logs` table. This is the 48th table and a Phase 3 support table, not a change to the 47 approved domain tables. |
| **DEC-024** | **Ordered important-question join table** | Phase 3 adds `important_question_set_items` with `set_id`, `question_id`, and `position`. `UNIQUE (set_id, position)` and `UNIQUE (set_id, question_id)` keep ordering deterministic and block duplicates. This is the 49th table and a Phase 3 support table. |
| **DEC-025** | **Database security posture: deny-by-default RLS with zero policies** | All 49 application tables have RLS enabled and no policies. Table, sequence and function grants are revoked from `anon`, `authenticated`, and `PUBLIC`; `service_role` keeps server-only access. Firebase UIDs stay as text references with no FK to `auth.users`. Authorization happens only in the Next.js server layer after Firebase ID token verification. |
| **DEC-026** | **Database functions and triggers** | Only two helper functions are defined and both are `SECURITY INVOKER` (no `SECURITY DEFINER`): `set_updated_at()` for `profiles`, `planner_preferences`, `access_entitlements`, and `system_settings`; and `prevent_audit_log_mutation()` to keep `audit_logs` append-only. Approval, price (INR 59.00), ownership and ordering invariants use explicit CHECK/UNIQUE constraints. |
| **DEC-027** | **Local database validation method** | This Windows environment has no Supabase CLI, Docker, or PostgreSQL server. Executed migration and RLS tests use the real PostgreSQL engine in `@electric-sql/pglite` (dev-only). pgTAP tests are provided in `supabase/tests/database/` for `supabase test db` when a Supabase local stack becomes available. No remote Supabase project was created or connected. |
| **DEC-028** | **Phase 4 session and authorization model** | Browser signs in with the Firebase Web SDK and posts the ID token to `POST /api/v1/auth/session`; `firebase-admin` verifies it with revocation checks and sets a 5-day session cookie (`eduspark_session`) with `HttpOnly`, `SameSite=Lax`, `Secure` in production. API routes accept the session cookie or `Authorization: Bearer <idToken>`. Roles, account status, faculty approval and assignments are read only from Supabase through the server-only service-role client. No Supabase Auth, no permissive RLS, no tokens in browser storage. Firebase Admin and Supabase calls are injected and faked for tests because no real credentials are present. |

---

## 2. Remaining Unresolved Decisions & Risks (Require Stakeholder Input Before Relevant Phases)

| Item | Target Phase | Details / Risk |
| :--- | :---: | :--- |
| **1. Exact ₹59 Entitlement Duration** | Before Phase 14 | Finalize whether ₹59 covers 4-year B.Tech access (plus handling branch changes / detained years) or lifetime access. |
| **2. Actual CMR Academic Catalog & Calendar** | Before Phase 6 | Official CMR Engineering College departments, programmes, regulations (e.g., R20/R22/R24—to be supplied, never invented), subjects, units, topics, and exam dates must be provided by college stakeholders. |
| **3. Institutional Consent & Content Licensing** | Before Pilot | Obtain formal CMR permission before any student pilot and verify copyright/permission for hosting previous-year papers and faculty notes. |
| **4. Commercial Hosting & Payment Gateway Choice** | Before Phase 14 / Go-Live | Select commercial host (Cloudflare Workers/Pages vs. Vercel Pro) and approve payment gateway (e.g., Razorpay, ~2.36% fee = ~₹1.39 on ₹59). |
| **5. Supabase Free-Tier Operational Limits** | Before Pilot / Rollout | 7-day inactivity auto-pause, `500 MB` DB, `1 GB` Storage, `10 GB` egress, and no automated PITR backups—requires monitoring and PDF compression, and upgrade to Pro (`$25/mo`) for production reliability. |
| **6. Minor Schema Enhancements (`resource_access_logs`, `important_question_sets` items)** | Resolved in Phase 3 | Resolved by DEC-023 (`resource_access_logs`) and DEC-024 (`important_question_set_items` with `position`). |
| **7. Malware Scanning & Transactional Email** | Phase 8 / 14 | Decide whether faculty PDF uploads rely strictly on trusted CMR faculty + Admin review or add a free scanning check, and choose a free-tier email provider if non-Auth emails (receipts/alerts) are needed. |
