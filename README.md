# EduSpark

**One Platform. Every Department. Every B.Tech Year.**  
An integrated academic learning, student-support, and examination-preparation platform for B.Tech students (initial institution scope: **CMR Engineering College**).

> **Current Project Stage:** Phase 6.2 Stage A complete — Infrastructure Bootstrap, Firebase Setup, Supabase Setup and Live Integration Readiness preparation. Setup guides, environment documentation, migration readiness, secure administrator provisioning, and security review notes were added. Stage B requires the user to create real Firebase and Supabase projects and configure `.env.local` locally. No remote Supabase project was created or connected. The public website, shared authenticated shell, student, faculty and administrator dashboard foundations, and all Phase 5 administrator academic pages remain available and protected.
> Live Firebase Authentication and Supabase runtime calls require real credentials in `.env.local`; tests use injected fakes and do not connect to external services. The academic catalog is empty by default and no CMR academic data is seeded. The three learning modules, payments and Phase 7 features are not started.

---

## Core Modules (planned)

1. **Smart Examination Preparation Library** — Dynamic academic navigation (`Institution → Department → Regulation → Year → Semester → Subject → Unit → Topic`), previous-year papers, important questions, step-by-step answers, and practice assessments with strict source labeling (*Official Paper*, *Faculty Provided*, *Independent Practice*).
2. **AI Academic Early-Support Engine** — Deterministic topic-level mastery scoring, repeated-mistake detection, performance trend comparisons, and rule-based revision recommendations (zero paid AI APIs).
3. **AI Personal Learning & Study Planner** — Adaptable, editable study timetables combining Early-Support priorities, Admin-managed official exam dates, student personal study dates, and realistic daily study limits.

---

## Implemented Baseline (Phases 2.2–6)

* **Core Website, Shell & Role Dashboards (Phase 6)**: Public pages at `/`, `/about`, `/features`, `/how-it-works`, `/departments`, `/pricing`, `/contact` and `/legal` with responsive header/footer navigation and honest planned-module labels. The shared `WorkspaceShell` has a desktop sidebar, mobile drawer, trusted profile summary, role-appropriate navigation, logout and coming-soon items that are disabled rather than dead links. Student and faculty dashboard foundations show trusted profile/catalog data and real faculty assignments only; missing data uses helpful empty states. Administrator dashboard and all `/admin/academics/*` pages use the shared shell. Page authorization is evaluated by the pure `evaluatePageUserAccess` helper while `requirePageUser` still redirects server-side. See [docs/PHASE_6_IMPLEMENTATION_REPORT.md](./docs/PHASE_6_IMPLEMENTATION_REPORT.md).
* **Academic Master Data Management (Phase 5)**: Administrator-only catalog foundation for all ten academic master tables (`institutions` → `departments` → `academic_programs` → `regulations` → `academic_years` → `semesters` → `subjects` → `subject_offerings` → `syllabus_units` → `topics`). Admin pages live at `/admin/academics/*` with an overview using real database counts, search, filters, pagination, details, create/edit forms and status toggles where the table has `is_active`. APIs live at `/api/v1/admin/academics/*` and use strict Zod validation, trusted `assertAdmin` authorization, cross-table relationship checks (including cross-institution rejection), safe errors and append-only `audit_logs`. Empty catalog states are shown honestly; no fake CMR data is seeded. See [docs/API_DESIGN.md](./docs/API_DESIGN.md) and [docs/AUTH_AND_PERMISSIONS.md](./docs/AUTH_AND_PERMISSIONS.md).
* **Authentication & RBAC (Phase 4)**: Firebase Web SDK client helpers (`src/lib/firebase/`) and server-only Firebase Admin verification (`src/server/firebase/admin.js`). Auth pages: `/login`, `/register`, `/forgot-password`, `/verify-email`, `/faculty-request`, `/onboarding`, `/faculty-status`, `/account-status`. Protected workspaces: `/student/dashboard`, `/faculty/dashboard`, `/admin/dashboard`, `/admin/faculty-requests`. API routes under `/api/v1/auth/*`, `/api/v1/admin/*`, `/api/v1/faculty/*` and `/api/v1/academics/structure`. Sessions use `firebase-admin` session cookies in an `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookie. Roles and account status come only from Supabase `profiles`, `user_roles`, `faculty_profiles` and `faculty_assignments`; suspended/disabled accounts and unapproved faculty are blocked. See [docs/AUTH_AND_PERMISSIONS.md](./docs/AUTH_AND_PERMISSIONS.md) Section 6.
* **Database foundation (Phase 3)**: `supabase/migrations/` contains ordered SQL for all 47 approved tables plus `important_question_set_items` and `resource_access_logs`. RLS is enabled on all 49 tables with zero policies; `anon`/`authenticated`/`PUBLIC` privileges are revoked. Firebase UIDs are text references with no `auth.users` FK. `supabase/seed.sql` inserts only the three system roles. See `supabase/README.md` and [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) Section 6.
* **Database tests**: `npm run db:validate` (static checks) and `npm run db:test` (migrations, constraints and RLS behavior in embedded real PostgreSQL through `@electric-sql/pglite`, dev-only). pgTAP definitions are in `supabase/tests/database/` for future `supabase test db` runs; Supabase CLI/Docker are not installed on this host.
* **Framework**: Next.js `16.5.1` App Router (Turbopack) with React `19.3.1`, JavaScript only (no TypeScript).
* **Styling**: Tailwind CSS `4.3.3` through `@tailwindcss/turbopack` (loader configured in `next.config.mjs`; there is no `postcss.config.mjs`). Light-theme tokens are defined with `@theme inline` in `src/app/globals.css`.
* **Fonts**: System font stack (`--font-sans` / `--font-mono` in `globals.css`). No external font network requests.
* **Caching & workers**: `cacheComponents: true` and `partialPrefetching: true` in `next.config.mjs`; `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` is set for this Windows host.
* **Validation**: Zod `4.6.7` used in `src/lib/validation/` (example: `contactInquirySchema`).
* **App Router boundaries**: `src/app/error.js`, `src/app/not-found.js`, `src/app/loading.js`.
* **Security headers**: Baseline HTTP headers and CSP in `next.config.mjs` (no nonce-based script policy yet).
* **Favicon**: `src/app/favicon.ico` (App Router metadata file). There is no `public/favicon.ico`.
* **Testing**: Vitest `5.1.2` unit tests (`tests/unit/`) and Playwright `1.66.0` E2E tests (`tests/e2e/`).
* **ESLint**: Flat config (`eslint.config.mjs`) with a custom `eduspark/no-server-in-client` rule.

### Dependencies not yet installed (planned for later phases)

`react-hook-form`, `@hookform/resolvers`, `shadcn/ui` (`components.json`), `lucide-react`, `recharts`. Phase 4 installed `firebase`, `firebase-admin` and `@supabase/supabase-js`. `@electric-sql/pglite` is installed as a dev-only database test engine, not an application runtime dependency.

---

## Planned Technical & Product Baseline

* **Stack (target)**: Next.js App Router, React, JavaScript-first (`JSDoc` + `Zod`), Tailwind CSS v4, `shadcn/ui` (JS mode), `lucide-react`, `recharts`.
* **Visual Theme**: Light theme only initially (`#173B70` Navy, `#FFFFFF` Background, `#7955B8` Purple Accent, `#F3F5F9` Light Grey).
* **Authentication & Data**: Firebase Authentication + Next.js server-side verification (`firebase-admin`) + Supabase PostgreSQL (47 relational tables) + private Supabase Storage buckets with short-lived signed URLs.
* **Governance**: Mandatory Administrator approval before any faculty-created content is published; mandatory **Regulation** field on student profiles.
* **Pricing**: Fixed **₹59 one-time payment** (never a subscription; entitlement duration configurable via `system_settings` until finalized).
* **Testing & Quality**: ESLint, Vitest (unit/integration/security), and Playwright (E2E & responsive).

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit tests once |
| `npm run test:unit` | Run Vitest tests in `tests/unit` |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright E2E tests (starts dev server on port 3000) |
| `npm run db:validate` | Static Phase 3 migration/schema security checks (no database server needed) |
| `npm run db:test` | Apply migrations and test constraints/RLS on embedded PostgreSQL (PGlite, in-memory) |

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [PROJECT_BLUEPRINT.md](./docs/PROJECT_BLUEPRINT.md) | Vision, finalized decisions, 3 modules, roles, directory layout & 17-phase roadmap |
| [PRODUCT_REQUIREMENTS.md](./docs/PRODUCT_REQUIREMENTS.md) | Functional requirements for modules, roles, public site & non-functional rules |
| [WEBSITE_DESIGN.md](./docs/WEBSITE_DESIGN.md) | Light-theme brand tokens, 13 public/auth flows, homepage sections & role dashboards |
| [SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) | Four-layer architecture, verified stack versions, Firebase–Supabase bridge, caching & scaling |
| [DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Full 47-table PostgreSQL blueprint, duplication/FK review & indexing strategy |
| [API_DESIGN.md](./docs/API_DESIGN.md) | `/api/v1/*` endpoint catalog, JSON envelope, Zod validation & authorization rules |
| [AUTH_AND_PERMISSIONS.md](./docs/AUTH_AND_PERMISSIONS.md) | Firebase-to-Next.js-to-Supabase trust chain, RBAC matrix & `service_role` + RLS model |
| [SECURITY_AND_PRIVACY.md](./docs/SECURITY_AND_PRIVACY.md) | App hardening, private Storage rules, secure ₹59 payment verification & student privacy |
| [TESTING_PLAN.md](./docs/TESTING_PLAN.md) | 13 test categories, Vitest/Playwright strategy & mandatory release acceptance criteria |
| [DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md) | Free-tier limits, Vercel Hobby commercial warning, env vars, backup & rollback guide |
| [DECISION_LOG.md](./docs/DECISION_LOG.md) | Finalized decisions register, resolved contradictions & open stakeholder items |
| [PHASE_6_1_AUDIT_REPORT.md](./docs/PHASE_6_1_AUDIT_REPORT.md) | Phase 6.1 audit findings |
| [PHASE_6_1_IMPLEMENTATION_REPORT.md](./docs/PHASE_6_1_IMPLEMENTATION_REPORT.md) | Phase 6.1 implementation report |
| [PHASE_6_2_INFRASTRUCTURE_AUDIT.md](./docs/PHASE_6_2_INFRASTRUCTURE_AUDIT.md) | Phase 6.2 infrastructure audit |
| [FIREBASE_SETUP.md](./docs/FIREBASE_SETUP.md) | Firebase project setup guide |
| [SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) | Supabase project setup guide |
| [ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) | Local environment configuration guide |
| [PHASE_6_2_DATABASE_DEPLOYMENT_PLAN.md](./docs/PHASE_6_2_DATABASE_DEPLOYMENT_PLAN.md) | Database migration deployment plan |
| [PHASE_6_2_IMPLEMENTATION_REPORT.md](./docs/PHASE_6_2_IMPLEMENTATION_REPORT.md) | Phase 6.2 Stage A implementation report |
| [supabase/README.md](./supabase/README.md) | Database folder layout, migration order, RLS model and local validation workflow |

---

## Local Environment Baseline (Audited)

* **OS**: Windows 64-bit (`Microsoft Windows [Version 10.0.26300.9974]`)
* **Node.js / npm**: `v24.18.0` / `11.16.0`
* **Git**: `2.55.0.windows.3`
* **Python**: `3.12.10`
* **Editor**: VS Code `1.144.1`
* **Free Disk Space (`C:\`)**: ~92.59 GiB
* **Database tooling check (Phase 3)**: Supabase CLI, Docker, and local PostgreSQL are not installed. Executed migration/RLS tests use `@electric-sql/pglite` (dev-only). `supabase db reset` and `supabase test db` were not run.

---

## Environment Files

`.env.example` contains placeholder values only. Copy it to `.env.local` and fill in real values when a later phase needs them. No environment variables are required to run the Phase 2.2 app, the Phase 3 in-memory database tests, or the static checks. Real `.env*` files (except `.env.example`) are ignored by Git.

---

## Next Step

Phases 1–6 are complete. Phase 6.2 Stage A is complete. Phase 7 has not been started. Phase 3 database migrations were not applied to any remote Supabase project, and live Firebase/Supabase credentials are still required for real login and data persistence. The next action is for the user to create the Firebase and Supabase projects and configure `.env.local` locally, then request Stage B. Authorized CMR academic data must be entered through the administrator pages after credentials are configured. The Examination Preparation Library, Early-Support Engine, Study Planner and payments remain future milestones. Later features must follow the phased roadmap in [PROJECT_BLUEPRINT.md](./docs/PROJECT_BLUEPRINT.md).
