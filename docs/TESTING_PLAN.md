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
