# EduSpark – Project Blueprint

**Version:** 1.0 (Aligned with `EDU SPARK.pdf` and Initial Environment Audit)  
**Initial Institution Scope:** CMR Engineering College  
**Pricing Model:** Fixed ₹59 one-time access fee (no recurring subscription)

---

## 1. Executive Vision & Purpose

**EduSpark** (*"One Platform. Every Department. Every B.Tech Year."*) is an integrated academic learning, student-support, and examination-preparation web platform for B.Tech engineering students.

Students currently rely on disconnected tools to locate past question papers, identify weak syllabus topics, and organize exam study schedules. EduSpark unifies these workflows into a single structured platform powered by a shared academic hierarchy and student profile.

### Core Objectives
1. Centralize verified examination resources across all B.Tech years, semesters, regulations, and college departments.
2. Identify topic-level learning gaps early through practice assessments and deterministic performance analysis.
3. Convert performance insights and exam dates into realistic, adaptable personal study plans.
4. Enforce strict role-based governance where faculty-authored material always undergoes administrator approval prior to publication.

---

## 2. Finalized Project Decisions (Baseline)

The following decisions are locked as the foundation for all architecture, design, and implementation work (see [DECISION_LOG.md](./DECISION_LOG.md) for full rationale):

| # | Decision | Baseline Rule |
|---|---|---|
| 1 | Language & Type Safety | **JavaScript-first** (`Next.js` App Router `.js`/`.jsx`) with **JSDoc** annotations and **Zod** schemas for validation and contracts. |
| 2 | Core Web Stack | **Next.js App Router (16.x)**, **React (19.x)**, **Tailwind CSS v4 (4.x)**. |
| 3 | UI Component System | **shadcn/ui** configured for JavaScript (`tsx: false`) + **Lucide** icons + **Recharts**. |
| 4 | Visual Theme | **Light theme only initially** (`#FFFFFF` background, `#F3F5F9` secondary surface, `#173B70` navy primary, `#7955B8` purple accent). |
| 5 | Identity Provider | **Firebase Authentication** (email/password, email verification, password reset). |
| 6 | Data & File Storage | **Supabase PostgreSQL** + private **Supabase Storage** buckets with short-lived signed URLs. |
| 7 | Content Publishing Governance | **Faculty-created content always requires Administrator approval** before publication. |
| 8 | Institution Scope | **CMR Engineering College** is the initial institution (schema retains `institutions` for clean future expansion). |
| 9 | Student Academic Profile | **Regulation** is mandatory in every student's academic profile alongside department, year, and semester. |
| 10 | Exam Calendar Ownership | **Administrators manage official examination dates**; **students can enter personal study dates/milestones**. |
| 11 | Pricing Model | **Fixed ₹59 one-time payment** — never a monthly, weekly, or annual subscription. |
| 12 | Entitlement Duration | **Configurable (`expires_at` nullable / settings-driven)** until B.Tech-duration vs. lifetime policy is finalized. |
| 13 | Auth-to-DB Security | **Server-side Firebase ID token verification** in Next.js Route Handlers + server-side Supabase authorization (`service_role` never exposed to browser). |
| 14 | Cost Discipline | **No paid APIs or unnecessary subscriptions** (`₹0` prototype dev target; deterministic/rule-based Early-Support & Planner). |
| 15 | Hosting Governance | **Commercial hosting must be evaluated before accepting payments** (Vercel Hobby forbids commercial use). |

---

## 3. Three Integrated Core Modules

All three modules operate on one shared relational academic hierarchy and student profile—never as isolated mini-apps:

```text
[Module 1: Exam Library] ──(practice questions & topic mappings)──▶ [Module 2: Early-Support Engine]
         │                                                                    │
         │ (selected topics & resources)                                      │ (topics needing revision)
         ▼                                                                    ▼
[Module 3: Study Planner] ◀───────────────────────────────────────────────────┘
         │
         ├──▶ [Module 2: Early-Support Engine] (planned practice & reassessment)
         └──▶ [Student Dashboard] (today's tasks, priorities & progress)
```

1. **Module 1 – Smart Examination Preparation Library**: Dynamic academic navigation, previous-year question papers, unit-wise important questions (short/long answer), linked step-by-step answers/explanations, topic/mock practice assessments, bookmarks, recently viewed items, and content reporting. Explicitly separates *Official Papers*, *Faculty-Provided Questions*, and *Independent Practice Questions*.
2. **Module 2 – AI Academic Early-Support Engine**: Evaluates assessment attempts, detects repeated mistakes, calculates topic-level mastery, compares recent vs. earlier attempts, highlights weak topics, and provides deterministic, rule-based revision recommendations without external paid AI APIs.
3. **Module 3 – AI Personal Learning and Study Planner**: Generates editable, realistic study timetables using student subjects, weak topics from Early-Support, official/personal exam dates, and available daily study hours (enforcing breaks and realistic daily limits).

---

## 4. User Roles Overview

| Role | Account Creation | Core Capabilities | Strict Boundaries |
|---|---|---|---|
| **Student** | Self-registration via Firebase Email/Password + email verification | Select institution/dept/programme/regulation/year/semester; browse published resources; take assessments; view personal Early-Support; manage Study Planner; bookmark; view payment/access status; request deletion | Cannot self-promote role, view other students' records, publish content, or access admin tools |
| **Faculty** | Admin-created OR public request approved by Admin | Access assigned subjects; upload resources; author questions, answers, explanations & assessments; submit content for Admin approval; suggest corrections; view authorized assigned student progress | Pending until Admin approval; cannot access unassigned subjects, approve own content, or manage platform users/payments |
| **Administrator** | Controlled creation only (never public registration) | Manage all accounts, roles & faculty approvals; configure dynamic academic structure (departments, programmes, regulations, years, semesters, subjects, official exam dates); approve/publish content; reconcile payments & entitlements; inspect audit logs & system settings | Actions recorded in `audit_logs`; least-privilege access to student data |

---

## 5. Complete Proposed Project Directory Structure

Per Section 12 of `EDU SPARK.pdf` (updated with resolved JavaScript-first and documentation conventions—do **not** create empty scaffolding folders before their phase begins):

```text
EduSpark/
├── public/
│   ├── images/
│   ├── icons/
│   └── logos/
│   # Favicon lives in src/app/favicon.ico (Next.js App Router metadata file)
│
├── docs/
│   ├── PROJECT_BLUEPRINT.md
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── WEBSITE_DESIGN.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_DESIGN.md
│   ├── AUTH_AND_PERMISSIONS.md
│   ├── SECURITY_AND_PRIVACY.md
│   ├── TESTING_PLAN.md
│   ├── DEPLOYMENT_GUIDE.md
│   └── DECISION_LOG.md
│
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.js
│   │   │   ├── about/
│   │   │   ├── features/
│   │   │   ├── how-it-works/
│   │   │   ├── departments/
│   │   │   ├── pricing/
│   │   │   ├── contact/
│   │   │   └── legal/               # privacy-policy & terms-of-use
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── faculty-request/
│   │   │   ├── forgot-password/
│   │   │   └── verify-email/
│   │   ├── (student)/
│   │   │   └── student/
│   │   │       ├── dashboard/
│   │   │       ├── subjects/
│   │   │       ├── library/
│   │   │       ├── early-support/
│   │   │       ├── planner/
│   │   │       ├── progress/
│   │   │       ├── bookmarks/
│   │   │       ├── notifications/
│   │   │       ├── profile/
│   │   │       └── help/
│   │   ├── (faculty)/
│   │   │   └── faculty/
│   │   │       ├── dashboard/
│   │   │       ├── subjects/
│   │   │       ├── resources/
│   │   │       ├── questions/
│   │   │       ├── answers/
│   │   │       ├── assessments/
│   │   │       ├── reviews/         # submission & verification status
│   │   │       ├── student-progress/
│   │   │       ├── notifications/
│   │   │       └── profile/
│   │   ├── (admin)/
│   │   │   └── admin/
│   │   │       ├── dashboard/
│   │   │       ├── users/
│   │   │       ├── faculty-requests/
│   │   │       ├── departments/
│   │   │       ├── programmes/
│   │       │       ├── regulations/
│   │       │       ├── semesters/       # academic years, semesters & official exam dates
│   │       │       ├── subjects/        # subjects, offerings, units & topics
│   │       │       ├── content/
│   │       │       ├── approvals/
│   │       │       ├── payments/
│   │       │       ├── reports/
│   │       │       ├── notifications/
│   │       │       ├── settings/
│   │       │       └── audit-logs/
│   │       └── api/v1/
│   │           ├── auth/
│   │           ├── users/
│   │           ├── academics/
│   │           ├── library/
│   │           ├── assessments/
│   │           ├── early-support/
│   │           ├── planner/
│   │           ├── payments/
│   │           ├── notifications/
│   │           └── admin/
│   │   ├── layout.js
│   │   ├── globals.css
│   │   ├── error.js
│   │   ├── not-found.js
│   │   └── loading.js
│   ├── components/
│   │   ├── ui/                      # shadcn/ui JS components
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── forms/
│   │   ├── charts/
│   │   ├── academic/
│   │   └── shared/
│   ├── features/
│   │   ├── authentication/
│   │   ├── student/
│   │   ├── faculty/
│   │   ├── administration/
│   │   ├── academic-library/
│   │   ├── early-support/
│   │   ├── study-planner/
│   │   ├── assessments/
│   │   ├── payments/
│   │   └── notifications/
│   ├── lib/
│   │   ├── firebase/
│   │   ├── supabase/
│   │   ├── auth/
│   │   ├── permissions/
│   │   ├── validation/              # Zod schemas & JSDoc typedefs
│   │   ├── errors/
│   │   └── utilities/
│   ├── server/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── policies/
│   │   └── integrations/
│   ├── hooks/
│   ├── constants/
│   └── config/
│
├── supabase/
│   ├── migrations/
│   ├── tests/
│   │   └── database/
│   ├── seed.sql
│   └── config.toml
│
├── tests/
│   ├── unit/
│   ├── database/
│   ├── integration/
│   ├── security/
│   └── e2e/
│
├── scripts/
│   ├── database/
│   └── validation/
│
├── .env.example
├── .gitignore
├── components.json                  # shadcn/ui (tsx: false)
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs                  # Tailwind via @tailwindcss/turbopack loader; no postcss.config.mjs
├── package.json
├── package-lock.json
├── playwright.config.js
├── README.md
└── vitest.config.js
```

> **Note on `src/types/`**: Replaced by Zod schemas and JSDoc `@typedef` definitions inside `src/lib/validation/` (per Decision 1: JavaScript-first using JSDoc and Zod) to avoid mixed `.ts`/`.js` tooling conflicts.

---

## 6. Phased Delivery Roadmap (Phases 0–16)

Every phase follows the strict engineering loop: **Plan → Implement → Test → Verify → Document → Advance**.

| Phase | Milestone | Completion Evidence |
|---|---|---|
| **0** | Product Blueprint & Documentation | All 11 `docs/*.md` files + `README.md` reviewed for consistency |
| **1** | Design System & Wireframes | Reviewed light-theme UI specifications & component patterns |
| **2** | Dev Environment & Project Structure | Clean Next.js 16 + React 19 + Tailwind v4 + JS `shadcn/ui` build & lint pass |
| **3** | Database Foundation | Versioned Supabase SQL migrations for all 47 tables, indexes, constraints & schema tests |
| **4** | Firebase Authentication | Verified student sign-up, email verification, login, reset & logout |
| **5** | Academic Master Data Management & Admin Foundation (implemented) | Existing Phase 3 ten-table hierarchy managed by active administrators through guarded `/api/v1/admin/academics/*` APIs and `/admin/academics/*` pages, with relationship validation, real overview counts, search/filter/pagination and audit logging. The Phase 4 RBAC layer supplies trusted authorization. |
| **6** | Core Website Experience, Application Shell & Role-Based Dashboards (implemented) | Public informational pages, responsive header/footer, shared authenticated workspace shell, role navigation, secure logout, student/faculty dashboard foundations, administrator shell integration and Phase 6 tests/documentation. |
| **7** | Next phase (not started) | Continue the remaining roadmap from Phase 7 onward; no Phase 7 work is included in Phase 6. |
| **8** | Examination Library (Module 1) | Search, filters, private Storage upload/signed-URL download, Q&A & Admin approval workflow |
| **9** | Assessments | Topic-wise & mock assessments with verified scoring |
| **10** | Early-Support Engine (Module 2) | Deterministic topic performance, mistake analysis & recommendations |
| **11** | Study Planner (Module 3) | Timetable generation, task management, rescheduling & official/personal exam dates |
| **12** | Faculty Workspace | Scoped subject resource/question authoring, review queue & authorized student progress |
| **13** | Admin Workspace | User management, faculty approvals, academic CMS, content approval & audit logs |
| **14** | Payments & Entitlements | Clearly-labelled simulated ₹59 flow (demo) + server-verified payment & entitlement architecture |
| **15** | Integration & Security Hardening | Full Vitest + Playwright + security boundary test suite passing |
| **16** | Demonstration Preparation | Verified HOD/stakeholder demo build with zero unresolved errors |

---

## 7. Non-Negotiable Quality Guardrails (What We Will Deliberately Avoid)

1. No cluttered single-screen dashboards stuffing every feature together.
2. No hardcoded departments, regulations, or subjects in application source code.
3. No PDF binaries stored inside PostgreSQL rows.
4. No unrestricted faculty access to unassigned subjects or unrelated students.
5. No public administrator registration.
6. No trusting browser-supplied roles or payment success flags.
7. No exposed Firebase Admin or Supabase `service_role` keys in client code.
8. No untested AI claims, fabricated academic answers, or demo questions labeled as official university papers.
9. No Dhondi integration without explicit approval and a formal integration agreement.
10. No paid APIs or student pilots without cost evaluation, institutional approval, and user consent.
