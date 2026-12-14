# EduSpark

**One Platform. Every Department. Every B.Tech Year.**  
An integrated academic learning, student-support, and examination-preparation platform for B.Tech students (initial institution scope: **CMR Engineering College**).

> **Current Project Stage:** Phase 0 — Foundational Documentation Complete.  
> Application source code, Next.js initialization, package installation, and cloud service provisioning are intentionally deferred until documentation review is approved.

---

## Core Modules

1. **Smart Examination Preparation Library** — Dynamic academic navigation (`Institution → Department → Regulation → Year → Semester → Subject → Unit → Topic`), previous-year papers, important questions, step-by-step answers, and practice assessments with strict source labeling (*Official Paper*, *Faculty Provided*, *Independent Practice*).
2. **AI Academic Early-Support Engine** — Deterministic topic-level mastery scoring, repeated-mistake detection, performance trend comparisons, and rule-based revision recommendations (zero paid AI APIs).
3. **AI Personal Learning & Study Planner** — Adaptable, editable study timetables combining Early-Support priorities, Admin-managed official exam dates, student personal study dates, and realistic daily study limits.

---

## Finalized Technical & Product Baseline

* **Stack**: Next.js App Router (`16.x`), React (`19.x`), JavaScript-first (`JSDoc` + `Zod`), Tailwind CSS v4 (`4.x`), `shadcn/ui` (JS mode), `lucide-react`, `recharts`.
* **Visual Theme**: Light theme only initially (`#173B70` Navy, `#FFFFFF` Background, `#7955B8` Purple Accent, `#F3F5F9` Light Grey).
* **Authentication & Data**: Firebase Authentication + Next.js server-side verification (`firebase-admin`) + Supabase PostgreSQL (47 relational tables) + private Supabase Storage buckets with short-lived signed URLs.
* **Governance**: Mandatory Administrator approval before any faculty-created content is published; mandatory **Regulation** field on student profiles.
* **Pricing**: Fixed **₹59 one-time payment** (never a subscription; entitlement duration configurable via `system_settings` until finalized).
* **Testing & Quality**: ESLint, Vitest (unit/integration/security), and Playwright (E2E & responsive).

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [PROJECT_BLUEPRINT.md](./docs/PROJECT_BLUEPRINT.md) | Vision, finalized decisions, 3 modules, roles, directory layout & 17-phase roadmap |
| [PRODUCT_REQUIREMENTS.md](./docs/PRODUCT_REQUIREMENTS.md) | Functional requirements for modules, roles, public site & non-functional rules |
| [WEBSITE_DESIGN.md](./docs/WEBSITE_DESIGN.md) | Light-theme brand tokens, 13 public/auth flows, homepage sections & role dashboards |
| [SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) | Four-layer architecture, verified stack versions, Firebase–Supabase bridge & scaling |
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

## Next Step

Review the documents in `docs/` for consistency. Once approved, proceed to **Phase 2** (initializing Git, `.gitignore`, `.env.example`, and scaffolding the JavaScript-first Next.js 16 + Tailwind CSS v4 + `shadcn/ui` workspace).
