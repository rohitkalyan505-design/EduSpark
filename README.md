# EduSpark

**One Platform. Every Department. Every B.Tech Year.**

An integrated academic learning, early-support, and examination-preparation platform built for **B.Tech** students, initially scoped for **CMR Engineering College (CMREC)**.

- **Live Website:** https://eduspark-eta.vercel.app
- **Source Repository:** https://github.com/rohitkalyan505-design/EduSpark
- **License Status:** No `LICENSE` file is currently present in this repository (all rights reserved unless a license is added by the project owner).

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Vision and Objectives](#2-vision-and-objectives)
3. [Problem Statement](#3-problem-statement)
4. [Why EduSpark Is Needed](#4-why-eduspark-is-needed)
5. [Complete Solution](#5-complete-solution)
6. [Features and Functionality](#6-features-and-functionality)
7. [Student Dashboard and Workflows](#7-student-dashboard-and-workflows)
8. [Faculty Dashboard and Workflows](#8-faculty-dashboard-and-workflows)
9. [Administrator Dashboard and Workflows](#9-administrator-dashboard-and-workflows)
10. [Faculty Registration and Approval](#10-faculty-registration-and-approval)
11. [Academic Resource Submission and Publishing](#11-academic-resource-submission-and-publishing)
12. [Smart Examination Preparation Library](#12-smart-examination-preparation-library)
13. [Academic Early-Support Engine](#13-academic-early-support-engine)
14. [Personal Learning and Study Planner](#14-personal-learning-and-study-planner)
15. [Academic Hierarchy](#15-academic-hierarchy)
16. [Supported Departments and B.Tech Years](#16-supported-departments-and-btech-years)
17. [Technology Stack and Versions](#17-technology-stack-and-versions)
18. [Application Architecture](#18-application-architecture)
19. [Database Architecture (49 Tables)](#19-database-architecture-49-tables)
20. [Authentication and Authorization](#20-authentication-and-authorization)
21. [Security Architecture](#21-security-architecture)
22. [File Upload Architecture](#22-file-upload-architecture)
23. [Project Folder Structure](#23-project-folder-structure)
24. [Installation Instructions](#24-installation-instructions)
25. [Local Development Instructions](#25-local-development-instructions)
26. [Environment Variables](#26-environment-variables)
27. [Database Setup and Migrations](#27-database-setup-and-migrations)
28. [Testing Commands and Verified Results](#28-testing-commands-and-verified-results)
29. [Deployment Instructions](#29-deployment-instructions)
30. [Vercel, Firebase and Supabase Configuration](#30-vercel-firebase-and-supabase-configuration)
31. [Known Limitations](#31-known-limitations)
32. [Future Roadmap](#32-future-roadmap)
33. [Contribution Instructions](#33-contribution-instructions)
34. [License Status](#34-license-status)
35. [Documentation Index](#35-documentation-index)

---

## 1. Project Introduction

EduSpark is a full-stack **Next.js App Router** (JavaScript/JSX only) academic platform designed to bring structured B.Tech study resources, faculty-submitted materials with administrator review, practice assessments, deterministic early-support progress tracking, and personal study planning into a single role-based web application.

## 2. Vision and Objectives

- Provide one consistent workspace across all four B.Tech years and supported engineering departments.
- Enforce clear institutional governance: **no academic content is published to students until an administrator reviews and approves it**.
- Keep academic master data truthful: **never fabricate official regulations, subjects, syllabus units, previous-year papers, or approved answers**.
- Operate on zero-cost/free-tier infrastructure during academic piloting (Vercel Hobby, Firebase Spark, Supabase Free Tier, GitHub).

## 3. Problem Statement

Engineering students routinely rely on scattered PDFs, unverified chat forwards, mixed-regulation notes, and ad-hoc revision schedules. Faculty lack a structured, department-scoped portal for submitting notes and question papers under administrative review, and students lack a unified view linking syllabus units, practice attempts, weak-topic signals, and daily study tasks.

## 4. Why EduSpark Is Needed

- Centralizes college-approved materials inside a strict `Institution → Department → Programme → Regulation → Year → Semester → Subject → Unit → Topic` hierarchy.
- Prevents students from accidentally studying materials from the wrong department, year, semester, or regulation.
- Separates trusted administrator governance from faculty submission and student consumption using server-verified RBAC.

## 5. Complete Solution

EduSpark combines:

- **Public marketing & information site** (`/`, `/about`, `/features`, `/how-it-works`, `/departments`, `/contact`, `/pricing`, `/privacy`, `/terms`, `/legal`).
- **Role-based authentication & onboarding** (`/register`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/faculty-request`, `/onboarding`, `/faculty-status`, `/account-status`).
- **Student Workspace** (`/student/*`) for browsing subjects and published resources, practice attempts, bookmarks, notifications, progress insights, and study planning.
- **Faculty Workspace** (`/faculty/*`) for department-based academic resource uploads and missing-subject proposals.
- **Administrator Workspace** (`/admin/*`) for academic master data CRUD, user management, faculty request approvals, missing-subject review, resource management, content approval queue, audit logs, and system settings.

## 6. Features and Functionality

- **Reusable light-theme design system** with an open-book SVG brand mark (`src/components/layout/EduSparkLogo.js`), unified outline icon set (`src/components/icons/EduSparkIcons.js`), Tailwind CSS v4 tokens (`#171B63`, `#3826D9`, `#7465DC`, `#EDEBFF`, `#FFFFFF`), mobile navigation drawer, and `Back to Top` control.
- **Complete public & legal pages**, including Terms of Use (`/terms`), Privacy Policy (`/privacy`), and Legal summary (`/legal`).
- **Shared Help & Support Center** (`src/components/workspace/HelpSupportCenter.js`) with role-aware cards and searchable collapsible FAQs across Student, Faculty, and Admin portals.
- **Structured Account Settings** (`src/components/workspace/AccountSettingsSections.js`) organized into sections A–F with clear separation of editable vs read-only fields.
- **Cascading academic structure selectors** backed by live Supabase master data (`CMREC → CSE / ECE / CSM / CSD → B.Tech → Years 1–4 → Semesters 1–8`; optional regulation when configured).
- **Zero-error client/server boundaries** with `eduspark/no-server-in-client` ESLint rule and server-only Firebase Admin + Supabase `service_role` access.

## 7. Student Dashboard and Workflows

Routes under `/student/*`:

| Route | Purpose |
| --- | --- |
| `/student/dashboard` | Verified student overview with profile scope and quick workspace navigation |
| `/student/subjects` | View department/year/semester academic subjects and offerings |
| `/student/library` | Browse published resources, questions, and answers filtered by academic hierarchy |
| `/student/practice` | Attempt practice assessments and review finalized results |
| `/student/progress` | View topic-level performance and Early-Support recommendations |
| `/student/planner` | Manage exam dates, personal study dates, preferences, plans, tasks, and sessions |
| `/student/bookmarks` | Save and revisit bookmarked study items |
| `/student/notifications` | Read status and academic notifications |
| `/student/profile` | View/manage verified student academic details |
| `/student/settings` | Account, security, preferences, academic info, support, and logout |
| `/student/help` | Student Help & Support Center with searchable FAQs |

**Flow:** Register → Verify email → Complete onboarding (`CMREC → Department → B.Tech → Year → Semester`) → Access `/student/dashboard`.

## 8. Faculty Dashboard and Workflows

Routes under `/faculty/*`:

| Route | Purpose |
| --- | --- |
| `/faculty/dashboard` | Approved faculty overview scoped to verified department |
| `/faculty/resources` | **Upload Academic Materials** (primary 4-section form) + distinct **Propose a New Subject** form with supporting document upload & status tracking |
| `/faculty/profile` | View faculty profile and approved department |
| `/faculty/settings` | Structured account settings and secure logout |
| `/faculty/help` | Faculty Help & Support Center |

**Department-based access model:** Once an administrator approves a faculty member's request for a department (e.g., `CSE`), that faculty member can upload academic resources for **any active subject offering within their approved department across all four B.Tech years and semesters**, without requiring individual `faculty_assignments` rows. Cross-department uploads are rejected server-side with `403 FORBIDDEN_DEPARTMENT`.

## 9. Administrator Dashboard and Workflows

Routes under `/admin/*`:

| Route | Purpose |
| --- | --- |
| `/admin/dashboard` | Platform overview and quick admin shortcuts |
| `/admin/academics` | Overview + CRUD pages for all 10 academic master entities (`institutions`, `departments`, `programmes`, `regulations`, `academic-years`, `semesters`, `subjects`, `subject-offerings`, `syllabus-units`, `topics`) |
| `/admin/faculty-requests` | Review pending, approved, and rejected faculty requests; approve/reject; manage optional assignments |
| `/admin/subject-requests` | Review faculty-proposed missing subjects, inspect attached supporting documents, approve or reject with feedback |
| `/admin/resources` | Administrator resource management and direct upload across authorized departments |
| `/admin/content-approvals` | Review and approve/reject pending faculty resources, questions, answers, and assessments |
| `/admin/users` | Inspect profiles and manage account status (protected-admin & self-suspension guards enforced) |
| `/admin/audit-logs` | Read append-only `audit_logs` records |
| `/admin/settings` | System settings (`system_settings`) plus shared account settings |
| `/admin/help` | Admin Help & Support Center |

## 10. Faculty Registration and Approval

1. Faculty registers at `/faculty-request` (Firebase account + verification email request + `faculty_requests` row with `status = 'pending'`).
2. Pending faculty can only view `/faculty-status`; all `/faculty/*` routes remain blocked.
3. Administrator reviews the request at `/admin/faculty-requests` and approves or rejects (optionally recording a reason).
4. Approval activates the `faculty` role and verified department in Supabase (`audit_logs` recorded).
5. Faculty status states are handled cleanly and consistently: `pending`, `approved`, `approved_unlinked` (if Firebase UID needs admin relinking), `rejected`, and `suspended`.

## 11. Academic Resource Submission and Publishing

- Supported categories (expanded via additive migration `20261221001000_expand_resource_categories.sql`): previous-year question papers, important questions, short-answer questions, long-answer questions, subject notes, unit-wise study materials, syllabus, faculty-provided answers/answer keys, assignments, reference materials, diagrams, and other academic resources.
- Faculty uploads always enter **pending administrator review** (`publication_status = 'pending_review'`).
- Administrators inspect submissions at `/admin/content-approvals`, preview files via short-lived signed URLs, and approve or reject with feedback.
- Students can only view **approved/published** content matching their authorized scope.

## 12. Smart Examination Preparation Library

- Structured navigation across `Institution → Department → Regulation → Year → Semester → Subject → Unit → Topic`.
- API endpoints under `/api/v1/library/*`, `/api/v1/content/*`, and `/api/v1/bookmarks/*`.
- Supports source labeling, topic tagging, bookmarks, and signed-URL file delivery.
- *Current remote data state:* Master structure (`CMREC`, `CSE`, `ECE`, `CSM`, `CSD`, `B.Tech`, Years 1–4, Semesters 1–8) is configured; regulations, subjects, syllabus units, PYQs, and approved answers are intentionally empty (`0` rows) pending authorized college materials.

## 13. Academic Early-Support Engine

- API endpoints under `/api/v1/early-support/*` (`summary`, `recommendations`, `faculty/student-progress`).
- Deterministic rule-based tracking backed by `topic_performance` and `learning_recommendations` tables — **zero paid external AI APIs**.
- Links practice assessment outcomes (`/api/v1/practice/*`, `/api/v1/assessments/*`) to topic-level mastery tracking and revision recommendations.

## 14. Personal Learning and Study Planner

- API endpoints under `/api/v1/planner/*` (`exams`, `personal-dates`, `preferences`, `generate`, `plans`, `tasks`, `tasks/[id]`, `sessions`).
- Backed by `exam_schedules`, `planner_preferences`, `study_plans`, `study_plan_items`, `study_tasks`, and `study_sessions`.
- Lets students manage personal targets, exam dates, daily study limits, tasks, and revision sessions.

## 15. Academic Hierarchy

```text
Institution (CMREC — CMR Engineering College)
  └── Department (CSE, ECE, CSM, CSD)
        └── Academic Programme (B.Tech)
              └── Regulation / Curriculum (optional until officially configured)
                    └── B.Tech Year (1st, 2nd, 3rd, 4th Year)
                          └── Semester (Semesters 1–8)
                                └── Subject
                                      └── Subject Offering
                                            └── Syllabus Unit
                                                  └── Topic
```

## 16. Supported Departments and B.Tech Years

Currently configured in the live Supabase database for **CMR Engineering College (`CMREC`)**:

| Code | Department | Years | Semesters |
| --- | --- | --- | --- |
| `CSE` | Computer Science & Engineering | 1–4 | 1–8 |
| `ECE` | Electronics & Communication Engineering | 1–4 | 1–8 |
| `CSM` | CSE (Artificial Intelligence & Machine Learning) | 1–4 | 1–8 |
| `CSD` | CSE (Data Science) | 1–4 | 1–8 |

## 17. Technology Stack and Versions

Verified directly from `package.json`:

| Layer | Package | Version |
| --- | --- | --- |
| Framework | `next` (App Router) | `16.5.1` |
| UI Runtime | `react` / `react-dom` | `19.3.1` |
| Language | JavaScript / JSX only (no TypeScript) | ES Modules |
| Styling | `tailwindcss` / `@tailwindcss/postcss` / `@tailwindcss/turbopack` | `4.3.3` / `^4.3.5` / `4.3.3` |
| Validation | `zod` | `^4.6.7` |
| Authentication | `firebase` / `firebase-admin` | `^13.5.1` / `^14.6.0` |
| Database & Storage | `@supabase/supabase-js` | `^2.120.1` |
| Unit / Integration Tests | `vitest` | `^5.1.2` |
| Embedded DB Tests | `@electric-sql/pglite` (dev only) | `^0.6.3` |
| E2E Browser Tests | `@playwright/test` | `^1.66.0` |
| Linting | `eslint` / `eslint-config-next` | `^10` / `16.5.1` |
| Node.js Engine | `node` | `24.x` |

Note on styling pipeline: `postcss.config.mjs` enables `@tailwindcss/postcss` so Tailwind CSS v4 compiles identically under both **Webpack** (`next build --webpack`, used by Vercel) and **Turbopack** (`next build`).

## 18. Application Architecture

- **Presentation Layer (`src/app/`, `src/components/`):** 55 App Router page routes across public, auth, Student, Faculty, and Admin portals. Static public routes prerender pure SSR HTML (workspace loading skeletons are scoped to `student/loading.js`, `faculty/loading.js`, and `admin/loading.js`).
- **API Layer (`src/app/api/v1/`):** 84 REST route handlers covering auth, academic structure, admin master CRUD, faculty approvals, missing-subject requests, resources, content reviews, library, practice, assessments, early support, planner, bookmarks, notifications, and audit logs.
- **Domain & Service Layer (`src/server/services/`, `src/server/policies/`, `src/server/http/`):** Pure authorization policies, Zod request validation, safe error mapping (`AppError`), and handler helpers.
- **Data Access Layer (`src/server/repositories/`, `src/server/supabase/`):** Server-only Supabase `service_role` client with bounded `.limit()` queries (`default 200`, `max 500`) and strict repository encapsulation.

## 19. Database Architecture (49 Tables)

Ordered migrations under `supabase/migrations/` define **49 PostgreSQL tables** across 6 domains:

- **Academic Master (10):** `institutions`, `departments`, `academic_programs`, `regulations`, `academic_years`, `semesters`, `subjects`, `subject_offerings`, `syllabus_units`, `topics`
- **Identity & Access (8):** `profiles`, `roles`, `user_roles`, `student_profiles`, `faculty_profiles`, `faculty_requests`, `faculty_assignments`, `account_status_history`
- **Examination Library (13):** `resources`, `resource_files`, `question_papers`, `questions`, `question_options`, `answers`, `question_topic_mappings`, `important_question_sets`, `important_question_set_items`, `bookmarks`, `content_reviews`, `content_versions`, `resource_access_logs`
- **Assessment & Early-Support (6):** `assessments`, `assessment_questions`, `assessment_attempts`, `attempt_answers`, `topic_performance`, `learning_recommendations`
- **Study Planner (6):** `study_plans`, `study_plan_items`, `study_tasks`, `study_sessions`, `exam_schedules`, `planner_preferences`
- **Platform Management (6):** `notifications`, `payments`, `access_entitlements`, `support_requests`, `audit_logs`, `system_settings`

## 20. Authentication and Authorization

1. Users sign up / sign in via Firebase Web SDK (`src/lib/firebase/client.js`).
2. `POST /api/v1/auth/session` exchanges the verified Firebase ID token for a server-side `firebase-admin` session cookie (`eduspark_session`, `HttpOnly`, `SameSite=Lax`, `Secure` in production).
3. Every server page and protected API route runs `await connection()` before reading cookies and calls `verifySessionCookie(cookie, true)` (revocation checked) in `src/server/auth/context.js`.
4. Roles, account status, student academic scope, and faculty approval/department come strictly from Supabase (`profiles`, `user_roles`, `student_profiles`, `faculty_profiles`, `faculty_requests`), never from client-supplied claims or form inputs.
5. Unverified emails, pending/rejected faculty, and suspended accounts are blocked from protected routes and APIs.

## 21. Security Architecture

- **Deny-all RLS:** Row Level Security is enabled on all **49 tables** with zero public policies; privileges are revoked from `PUBLIC`, `anon`, and `authenticated`.
- **Server-only secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PRIVATE_KEY`, and `FIREBASE_CLIENT_EMAIL` are never prefixed with `NEXT_PUBLIC_` and are enforced by `tests/security/securityBoundaries.test.js` and the custom `eduspark/no-server-in-client` ESLint rule.
- **HTTP security headers (`next.config.mjs`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and baseline `Content-Security-Policy`.
- **Admin safeguards:** Protected-admin and self-suspension guards prevent accidental lockout.
- **Append-only auditing:** Sensitive actions write structured entries to `audit_logs`.
- **Production dependency audit:** Checked via `npm audit --omit=dev`.

## 22. File Upload Architecture

- Academic resource files and faculty missing-subject supporting documents are uploaded through authenticated server API routes into a **private Supabase Storage bucket** (`SUPABASE_STORAGE_BUCKET`, default `academic-resources`).
- Uploads undergo server-side **magic-byte verification** (PDF `%PDF-`, PNG `89 50 4E 47`, JPEG `FF D8 FF`, and OOXML signature checks for DOCX/PPTX), MIME/size validation, and SHA-256 hashing.
- Downloads are served strictly via **short-lived signed URLs** after server-side role/department/ownership/publication-status checks (faculty cannot obtain signed URLs for another faculty member's unpublished draft/rejected resources).

## 23. Project Folder Structure

```text
EduSpark/
├── docs/                          # Architecture, auth, schema, API & audit reports
├── public/                        # Static public assets (.gitkeep; favicon is in src/app/)
├── scripts/                       # Admin provisioning & CMREC base catalog setup scripts
├── src/
│   ├── app/                       # Next.js App Router (55 pages, 84 API routes)
│   │   ├── (auth)/                # Login, register, reset/forgot password, verify-email, faculty-request
│   │   ├── admin/                 # Admin dashboard, academics, approvals, resources, users, audit-logs
│   │   ├── api/v1/                # Versioned REST API route handlers
│   │   ├── faculty/               # Faculty dashboard, resources, profile, settings, help
│   │   ├── student/               # Student dashboard, subjects, library, practice, progress, planner, etc.
│   │   └── ...                    # Public pages: /, about, features, how-it-works, departments, contact, legal, privacy, terms, pricing
│   ├── components/                # Shared UI, auth, layout, icons, public, admin, faculty, student, workspace
│   ├── lib/                       # Firebase client helpers, validation schemas, navigation, header cache
│   └── server/                    # Server-only Firebase Admin, Supabase client, auth, policies, services, repos
├── supabase/
│   ├── migrations/                # 10 ordered SQL migrations (49 tables + RLS + additive updates)
│   ├── seed.sql                   # Inserts only the 3 system roles (student, faculty, admin)
│   └── tests/database/            # pgTAP schema & RLS tests
├── tests/
│   ├── database/                  # PGlite embedded PostgreSQL migration & RLS tests
│   ├── e2e/                       # Playwright Chromium E2E tests
│   ├── integration/               # Auth, faculty, provisioning & academic admin integration tests
│   ├── security/                  # Security boundaries, upload hardening & dashboard isolation tests
│   └── unit/                      # Schema, policy, navigation, auth error & config unit tests
├── .env.example                   # Placeholder-only environment variable template
├── eslint.config.mjs              # ESLint flat config + custom no-server-in-client rule
├── next.config.mjs                # Security headers, cacheComponents, partialPrefetching
├── playwright.config.js           # Playwright configuration
├── postcss.config.mjs             # Tailwind CSS v4 PostCSS plugin (Webpack + Turbopack)
└── vitest.config.js               # Vitest configuration
```

## 24. Installation Instructions

Prerequisites: **Node.js `24.x`**, **npm**, and **Git**.

```bash
git clone https://github.com/rohitkalyan505-design/EduSpark.git
cd EduSpark
npm install
cp .env.example .env.local
```

Fill in your real Firebase and Supabase credentials inside `.env.local` (never commit `.env.local`). Public pages and unit/database tests run without external credentials.

## 25. Local Development Instructions

```bash
npm run dev
```

Open `http://localhost:3000`. Note: Playwright tests use `127.0.0.1` / `localhost` (`allowedDevOrigins: ["127.0.0.1"]` is configured in `next.config.mjs`).

## 26. Environment Variables

See [`.env.example`](./.env.example) for the exact placeholder template:

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical base URL of the app |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public | Firebase Web SDK API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public | Firebase Auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Public | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Public | Firebase messaging sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public | Firebase Web App ID |
| `FIREBASE_PROJECT_ID` | Server-only | Firebase Admin project ID |
| `FIREBASE_CLIENT_EMAIL` | **Production Secret** | Firebase Admin service account email |
| `FIREBASE_PRIVATE_KEY` | **Production Secret** | Firebase Admin service account private key |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (blocked by deny-all RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Production Secret** | Supabase server-only service role key |
| `SUPABASE_STORAGE_BUCKET` | Server-only | Private bucket name (default: `academic-resources`) |
| `EDUSPARK_PAYMENT_MODE` | Server-only | Payment mode (`simulated_demo` until approved) |
| `EDUSPARK_PRICE_INR` | Server-only | Planned one-time price (`59`) |

## 27. Database Setup and Migrations

Migrations in `supabase/migrations/` (run in filename order):

1. `20261215000100_extensions_and_helpers.sql`
2. `20261215000200_academic_master.sql`
3. `20261215000300_identity_and_access.sql`
4. `20261215000400_examination_library.sql`
5. `20261215000500_assessment_and_early_support.sql`
6. `20261215000600_study_planner.sql`
7. `20261215000700_platform_management.sql`
8. `20261215000800_row_level_security.sql`
9. `20261219000900_student_regulation_nullable.sql`
10. `20261221001000_expand_resource_categories.sql`

After applying migrations and `supabase/seed.sql`, create the private Storage bucket `academic-resources`, provision the administrator using `scripts/provision-admin.mjs`, and optionally configure the verified base CMREC catalog using `scripts/configure-cmr-base-catalog.mjs`. Validate locally anytime with `npm run db:validate` and `npm run db:test` (in-memory PGlite — no external DB required).

## 28. Testing Commands and Verified Results

| Command | Purpose |
| --- | --- |
| `npm run db:validate` | Static SQL migration, FK & RLS checks |
| `npm run db:test` | Execute all migrations & RLS tests in embedded PostgreSQL (PGlite) |
| `npm run test` | Run Vitest unit, integration & security suites |
| `npm run lint` | Run ESLint including `eduspark/no-server-in-client` |
| `npm run build` | Production Turbopack build |
| `npx next build --webpack` | Production Webpack build (matches Vercel build pipeline) |
| `npm run test:e2e` | Run Playwright Chromium end-to-end tests |

*Verified results on the current codebase (before publishing):*

- `npm run db:validate`: **10/10 passed** (1 file)
- `npm run db:test`: **15/15 passed** (1 file, PGlite embedded PostgreSQL)
- `npm run test`: **166/166 passed** (23 files)
- `npm run lint`: **0 errors, 0 warnings**
- `npm run build` (Turbopack): **110/110 routes** compiled cleanly (compiled Tailwind CSS v4: ~49.5 KB; static public routes emit pure SSR HTML)
- `npx next build --webpack`: **110/110 routes** compiled cleanly (compiled Tailwind CSS v4: ~47.0 KB; static public routes emit pure SSR HTML)
- `npm run test:e2e`: **21/21 Playwright Chromium tests passed**
- `npm audit --omit=dev`: **0 vulnerabilities**

## 29. Deployment Instructions

- Build command: `next build` (or `next build --webpack`; both compile Tailwind v4 identically via `postcss.config.mjs`).
- Runtime: Node.js `24.x`.
- Sensitive server variables (`SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`) must remain restricted to the **Production** environment only.
- Update Firebase Authentication **Authorized domains** to include the deployed domain (`eduspark-eta.vercel.app`).

## 30. Vercel, Firebase and Supabase Configuration

- **Vercel:** Existing project `deadas/eduspark` (`https://eduspark-eta.vercel.app`), linked to `https://github.com/rohitkalyan505-design/EduSpark` (`master` branch).
- **Firebase:** Project `eduspark-5489e` (Authentication with Email/Password + email verification). Currently uses Firebase's default shared sender (`DEFAULT`); configuring a custom sender name or free/existing SMTP relay requires Firebase Console access.
- **Supabase:** Remote PostgreSQL project (`49` tables, deny-all RLS) with private Storage bucket `academic-resources`.

## 31. Known Limitations

- **Firebase email deliverability:** Firebase `accounts:sendOobCode` queues requests successfully (HTTP `200`), but real human inbox delivery with Firebase's default sender (`DEFAULT`) has not been independently confirmed from this environment and may land in spam or throttle without Custom SMTP.
- **Academic content catalog:** Base CMREC structure (`CSE`, `ECE`, `CSM`, `CSD`, `B.Tech`, Years 1–4, Semesters 1–8) is live; official regulations, subjects, syllabus units, PYQs, and approved answers are awaiting authorized institutional uploads.
- **Payments:** ₹59 one-time payment flow is intentionally kept in `simulated_demo` mode — no live payment gateway is enabled.
- **CSP hardening:** Inline script/style directives remain in `next.config.mjs` pending future nonce-based CSP evaluation.
- **Browser extensions:** Third-party Chrome extensions (such as NeoExamShield) can inject crashing scripts into pages if left unrestricted in a user's browser; clean Chromium has zero EduSpark runtime errors.
- **No external fonts / CDN media:** Uses local system font stacks (`Inter`, `Geist`, OS fallbacks) for zero external font latency and privacy.

## 32. Future Roadmap

1. Upload verified CMR Engineering College regulations, subjects, units, PYQs, and faculty-provided answers through the approval workflow.
2. Complete real-inbox email verification testing and configure custom SMTP sender authentication (SPF/DKIM) in Firebase Console if needed.
3. Expand practice question banks, Early-Support analytics, and Study Planner usage with real pilot cohorts.
4. Evaluate nonce-based Content Security Policy and rate-limiting backing store for higher traffic tiers.
5. Integrate an approved payment gateway when commercial hosting and stakeholder sign-off are finalized.

## 33. Contribution Instructions

1. Fork or branch from `master` (never commit directly to production without review).
2. Keep changes strictly in **JavaScript / JSX** (no TypeScript).
3. Never commit `.env.local`, API keys, service-account JSONs, or Playwright `*-storage.json` session captures.
4. Before submitting a PR, run `npm run db:validate`, `npm run db:test`, `npm run test`, `npm run lint`, `npm run build`, and `npm run test:e2e`.
5. Never fabricate academic content or weaken server-side authorization / RLS checks.

## 34. License Status

No `LICENSE` file is currently included in this repository. Until the repository owner explicitly chooses and adds an open-source license, all rights remain reserved.

## 35. Documentation Index

- [docs/PROJECT_BLUEPRINT.md](./docs/PROJECT_BLUEPRINT.md)
- [docs/PRODUCT_REQUIREMENTS.md](./docs/PRODUCT_REQUIREMENTS.md)
- [docs/SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md)
- [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md)
- [docs/API_DESIGN.md](./docs/API_DESIGN.md)
- [docs/AUTH_AND_PERMISSIONS.md](./docs/AUTH_AND_PERMISSIONS.md)
- [docs/SECURITY_AND_PRIVACY.md](./docs/SECURITY_AND_PRIVACY.md)
- [docs/TESTING_PLAN.md](./docs/TESTING_PLAN.md)
- [docs/DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md)
- [docs/EDUSPARK_IMPLEMENTATION_CONTINUATION_CHECKPOINT.md](./docs/EDUSPARK_IMPLEMENTATION_CONTINUATION_CHECKPOINT.md)
- [EDUSPARK_FINAL_COMPREHENSIVE_PRODUCTION_READINESS_REPORT.md](./EDUSPARK_FINAL_COMPREHENSIVE_PRODUCTION_READINESS_REPORT.md)
- [supabase/README.md](./supabase/README.md)
