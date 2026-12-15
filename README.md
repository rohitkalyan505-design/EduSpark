# EduSpark

**One Platform. Every Department. Every B.Tech Year.**  
An integrated academic learning, student-support, and examination-preparation platform for B.Tech students (initial institution scope: **CMR Engineering College**).

> **Current Project Stage:** Phase 2.2 complete — application foundation, security headers, and unit/E2E test setup are in place.  
> The homepage is a static introduction to the three core modules. Firebase Authentication, Supabase, payments, dashboards, and the three academic modules are **not** implemented yet (planned for later phases). No academic content is seeded.

---

## Core Modules (planned)

1. **Smart Examination Preparation Library** — Dynamic academic navigation (`Institution → Department → Regulation → Year → Semester → Subject → Unit → Topic`), previous-year papers, important questions, step-by-step answers, and practice assessments with strict source labeling (*Official Paper*, *Faculty Provided*, *Independent Practice*).
2. **AI Academic Early-Support Engine** — Deterministic topic-level mastery scoring, repeated-mistake detection, performance trend comparisons, and rule-based revision recommendations (zero paid AI APIs).
3. **AI Personal Learning & Study Planner** — Adaptable, editable study timetables combining Early-Support priorities, Admin-managed official exam dates, student personal study dates, and realistic daily study limits.

---

## Implemented Baseline (Phase 2.2)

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

`firebase`, `firebase-admin`, `@supabase/supabase-js`, `react-hook-form`, `@hookform/resolvers`, `shadcn/ui` (`components.json`), `lucide-react`, `recharts`. The finalized technical baseline below describes the target stack; only the "Implemented Baseline" list is installed today.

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

---

## Local Environment Baseline (Audited)

* **OS**: Windows 64-bit (`Microsoft Windows [Version 10.0.26300.9974]`)
* **Node.js / npm**: `v24.18.0` / `11.16.0`
* **Git**: `2.55.0.windows.3`
* **Python**: `3.12.10`
* **Editor**: VS Code `1.144.1`
* **Free Disk Space (`C:\`)**: ~92.59 GiB

---

## Environment Files

`.env.example` contains placeholder values only. Copy it to `.env.local` and fill in real values when a later phase needs them. No environment variables are required to run the Phase 2.2 app or tests. Real `.env*` files (except `.env.example`) are ignored by Git.

---

## Next Step

Phase 3 — database foundation (Supabase SQL migrations) or the next approved milestone. Phase 3–16 features must follow the phased roadmap in [PROJECT_BLUEPRINT.md](./docs/PROJECT_BLUEPRINT.md).
