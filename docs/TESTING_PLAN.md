# EduSpark – Testing & Quality Assurance Plan

**Core Rule (PDF Section 20):** *"We will not consider a module finished merely because its screen looks correct. Every feature must have a defined purpose, a clear user flow, a secure implementation, and a test that proves it works."*

---

## 1. Testing Stack (Free Open-Source Tools)

| Layer | Tool | Purpose | Directory |
| :--- | :--- | :--- | :--- |
| Static Analysis | `eslint` (`eslint-config-next`) | Catch syntax, hook, accessibility & Next.js rule issues | Root (`eslint.config.mjs`) |
| Unit & Component | `vitest` (+ Testing Library) | Calculations (Early-Support, scoring, Study Planner), Zod schemas, policies | `tests/unit/` |
| Integration | `vitest` | Route Handlers, Firebase-to-Supabase auth/role middleware, DB repository contracts | `tests/integration/` |
| Security & AuthZ | `vitest` / API test harness | Role boundaries, privilege escalation blocks, signed-URL & payment spoofing checks | `tests/security/` |
| End-to-End & Responsive | `@playwright/test` | Full browser journeys across desktop (`1440px`), tablet (`768px`), mobile (`390px`) | `tests/e2e/` |
| Database (static) | `vitest` | Migration order, table inventory, key constraints, RLS statements and seed safety | `tests/unit/databaseSchema.test.js` |
| Database (executed) | `vitest` + `@electric-sql/pglite` | Apply all migrations to real PostgreSQL (WASM), test checks/triggers and deny-by-default RLS behavior | `tests/database/` |
| Database (Supabase local) | pgTAP via `supabase test db` | Schema, indexes, grants and RLS checks on a local Supabase stack (requires CLI + Docker) | `supabase/tests/database/` |

---

## 2. Test Coverage Matrix (13 Required Categories)

| Category | What Must Be Verified |
| :--- | :--- |
| 1. **Unit Testing** | Early-Support accuracy/trend formulas, repeated-mistake detection, Study Planner priority & realistic break/daily-limit constraints, Zod schemas |
| 2. **Integration Testing** | Firebase token verification → Supabase profile lookup → Route Handler responses & transaction rollbacks |
| 3. **Authentication Testing** | Student registration, email verification gate, login, forgot password, logout, suspended-account rejection |
| 4. **Authorization Testing** | Student vs. Faculty vs. Admin RBAC matrix enforcement on every endpoint |
| 5. **Database Testing** | Foreign key constraints, unique constraints (e.g., `(department, regulation, semester, subject)`), cascade behavior, index usage & pagination |
| 6. **Library Testing** | Academic hierarchy filters (`dept`, `regulation`, `year`, `semester`), search, pagination, upload validation, signed-URL download |
| 7. **Assessment Testing** | Question retrieval without answer leakage, MCQ/short-answer scoring, attempt submission idempotency, answer review |
| 8. **Early-Support Testing** | Topic score aggregation after submission, recommendation generation, improvement tracking on reassessment |
| 9. **Planner Testing** | Generating realistic timetable from official + personal dates, task completion, rescheduling unfinished tasks, custom edits |
| 10. **Payment Testing** | Valid simulated/gateway signature verification activates entitlement; invalid/tampered payload or client-only status rejected |
| 11. **Security Testing** | Horizontal/vertical IDOR attempts, unauthenticated API calls, direct Supabase `anon` key access denial, XSS/CSRF/input validation |
| 12. **E2E Testing** | Complete student journey, faculty upload → Admin approval → student visibility journey, Admin academic CMS workflow |
| 13. **Responsive Testing** | Light-theme visual layout, navigation drawer, tables, charts, and forms verified on mobile, tablet, and desktop viewports |

---

## 3. Mandatory Release Acceptance Criteria (Must All Pass)

A phase or release **fails** verification if any of the following fail:
1. A student **cannot** access another student's private attempts, performance, bookmarks, or study plan.
2. A faculty member **cannot** access or upload to unassigned restricted subjects or view unauthorized student groups.
3. A pending or rejected faculty request **cannot** access `/faculty/*` or faculty APIs before Administrator approval.
4. A student **cannot** promote themselves (or any user) to `faculty` or `admin` via UI or forged API payloads.
5. Admin-only endpoints **reject** all unauthenticated, student, and faculty requests (`401`/`403`).
6. Invalid, forged, tampered, or client-asserted payments **never** activate `access_entitlements`.
7. Search and library results **strictly respect** department, regulation, year, semester, and resource-type filters.
8. Assessment scores, Early-Support topic percentages, and repeated-mistake counts **calculate accurately**.
9. Study plans are **persisted accurately** and support manual edits and task rescheduling without exceeding realistic daily limits.
10. Unverified or pending faculty content **never** appears to students until explicitly approved by an Administrator (`publication_status = 'approved'`).
11. `npm run lint`, unit/integration/security tests, E2E smoke tests, and `npm run build` **complete with zero unresolved errors**.

---

## 4. Phase Gate Rule
Before advancing from any phase in [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md), the corresponding tests in `tests/` must be implemented, executed, and recorded in the phase verification notes.

---

## 5. Phase 3 Database Testing Commands & Status

| Command | What it proves | Phase 3 status |
| :--- | :--- | :--- |
| `npm run db:validate` | Static checks: 47 approved domain tables + 2 support tables, ordered migrations, PKs, FK ordering, key constraints, RLS statements, zero policies, indexes, function/trigger definitions, seed contains only roles. | **PASSED** (executed) |
| `npm run db:test` | Applies every migration and `seed.sql` to a fresh embedded PostgreSQL instance (PGlite); verifies actual table creation, constraints, triggers, fixed price, audit immutability, privilege revocation and RLS denial for a non-owner role. | **PASSED** (executed) |
| `supabase test db` | Runs `supabase/tests/database/001_schema_and_security.test.sql` with pgTAP against the local Supabase stack. | **NOT RUN** — Supabase CLI and Docker are not installed on this host. File is provided for later use. |

**Important distinction:** PGlite is a real PostgreSQL engine compiled to WebAssembly, not a fake SQL parser. It validates migrations and RLS behavior. It does not replace the full Supabase local stack (PostgREST, GoTrue, Storage, Supabase CLI policy checks). No remote Supabase project was used.

**RLS behavior test scope:** After migrations, test roles `anon` and `authenticated` have no table privileges. A separate probe role is granted table privileges but has no matching policy and is not the table owner; `SELECT` returns zero rows and `INSERT` is rejected. `service_role` with `BYPASSRLS` can read rows as designed.

## 6. Phase 4 Authentication Testing Commands & Status

| Command / suite | What it proves | Phase 4 status |
| :--- | :--- | :--- |
| `npm run test` (`tests/unit/authSchemas.test.js`) | Zod `.strict()` validation, password rules, rejection of client role/status fields, faculty decision validation | **PASSED** |
| `npm run test` (`tests/unit/authPolicies.test.js`) | Role priority, verified/active guards, suspended/disabled blocks, unapproved faculty blocks, faculty assignment scope, redirect matrix, context sanitization | **PASSED** |
| `npm run test` (`tests/unit/sessionCookies.test.js`, `firebaseConfig.test.js`) | HttpOnly/Secure/SameSite cookie flags, clearing cookie, Firebase public/Admin config guards, private key newline normalization, Supabase config guard | **PASSED** |
| `npm run test` (`tests/integration/authFlow.test.js`, `adminFaculty.test.js`) | Route-handler flow with injected fake Firebase/repository: session creation, suspended/unverified rejection, `/me`, student registration mapping, logout revocation, faculty request → admin approval/rejection, faculty assignment restrictions | **PASSED** |
| `npm run test` (`tests/security/securityBoundaries.test.js`) | No `localStorage`/`sessionStorage`, no server secrets in client files, no server imports in Client Components, no public admin registration, no Supabase Auth, no committed credentials | **PASSED** |
| `npm run test:e2e` (`tests/e2e/auth.spec.js`) | Auth pages render, client-side validation, protected pages redirect to `/login`, unauthenticated API calls return 401 | **PASSED** (see final Phase 4 verification note) |
| `npm run db:validate`, `npm run db:test` | Phase 3 database schema and RLS regression (49 tables) | **PASSED** |

**Phase 4 credential note:** Integration tests use injected fake Firebase/repository dependencies. They do **not** prove a live Firebase project or live Supabase connection. Real login, session cookie issuance and profile persistence require real `.env.local` credentials and applied migrations.

**Remaining later-phase note:** Non-auth student/faculty module endpoints and full assessment/planner/payment tests remain for later phases.

## 7. Phase 5 Academic Master Data Testing Commands & Status

| Command / suite | What it proves | Phase 5 status |
| :--- | :--- | :--- |
| `npm run test` (`tests/unit/academicAdminSchemas.test.js`) | Strict Zod schemas for all ten entities; required fields, UUID ids, codes, numeric/date bounds, semester/year limits, unit/topic ordering, partial updates, query pagination caps, strict rejection of role/status/unknown fields | **PASSED** |
| `npm run test` (`tests/integration/academicAdmin.test.js`) | Admin authorization (401/403/ACCOUNT_SUSPENDED), empty catalog overview, real count aggregation, create/update chain for all ten entities, status changes, duplicates, missing records, pagination/search/filters, options, audit logging, missing references, cross-institution and mismatched relationship rejection | **PASSED** using injected fake repository; live Supabase not connected |
| `npm run test` (`tests/security/academicAdminSecurity.test.js` + existing boundary suite) | Thin guarded route wrappers, `assertAdmin` in every service export, no server/secret imports in client academic components, existing Phase 4 boundaries | **PASSED** |
| `npm run test:e2e` (`tests/e2e/academicAdmin.spec.js`) | All 11 `/admin/academics/*` pages redirect unauthenticated users to `/login`; unauthenticated catalog API reads/writes return safe `401` JSON without console errors | **PASSED** for unauthenticated access control; authenticated admin UI creation/editing is not E2E-tested because no live Firebase/Supabase credentials exist on this host |
| `npm run db:validate`, `npm run db:test` | Unchanged Phase 3 migrations, 49 tables, constraints, audit immutability and deny-by-default RLS | **PASSED** |

**Phase 5 credential note:** Integration tests use an in-memory Supabase repository fake (`tests/integration/helpers/fakeAcademicRepo.js`). They do not prove live Supabase queries, transaction behavior, or a live Firebase login. No fake CMR academic rows are inserted into migrations, seed SQL or a real database. The existing `tests/database/schemaAndSecurity.test.js` hook timeout was raised to 60 seconds for this Windows host to avoid PGlite startup timeouts under parallel Vitest load; no assertion was changed or removed.

**Remaining later-phase note:** Student/faculty academic module UI, assessments, planner, payments and live external-service verification remain for later phases.

## 8. Phase 6 Website, Shell and Dashboard Testing Commands & Status

| Command / suite | What it proves | Phase 6 status |
| :--- | :--- | :--- |
| `npm run test` (`tests/unit/workspaceNavigation.test.js`) | Role navigation definitions, only implemented links enabled, future items disabled with descriptions, student/faculty nav contains no cross-role routes, active key resolution | **PASSED** |
| `npm run test` (`tests/unit/dashboardView.test.js`) | Raw snake_case student/faculty context mapping, catalog labels, empty/error notices, real faculty assignment mapping, offering details unavailable state, no fabricated metrics | **PASSED** |
| `npm run test` (`tests/unit/pageAccess.test.js`) | Pure page access evaluator: unauthenticated, unverified, missing profile, suspended/deleted, role mismatch, approved/unapproved faculty and admin guards | **PASSED** |
| `npm run test` (`tests/security/phase6DashboardSecurity.test.js`) | Server role guards on dashboards, admin guard on all academic pages, secure logout usage, no server imports in new client navigation components, no role switching | **PASSED** |
| `npm run test:e2e` (`tests/e2e/website.spec.js` + existing suites) | All public pages load, header/footer navigation works, homepage CTAs lead to features/login/register, mobile menu opens/navigates, additional protected routes redirect to `/login`, existing homepage/auth/admin tests still pass | **PASSED** for unauthenticated/public flows; authenticated dashboard browser tests are not possible without live credentials |
| `npm run lint` | ESLint clean including custom server-in-client boundary rule | **PASSED** |
| `npm run build` | Production build compiles all public/auth/dashboard/admin pages and existing APIs | **PASSED** |
| `npm run db:validate`, `npm run db:test` | Existing schema, constraints, audit immutability and RLS unchanged | **PASSED** |

**Phase 6 credential note:** Dashboard view models and page access are tested with pure functions and static security checks. The authenticated dashboard pages themselves were not rendered in Playwright against real Firebase/Supabase because no live credentials exist on this host. No fake authentication bypass or test-only backdoor was added. Responsive checks cover the public mobile navigation at 390×844; authenticated workspace drawer behavior on mobile/tablet was not browser-tested without credentials.
