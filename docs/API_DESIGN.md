# EduSpark – API Design Specification

**API Root:** `/api/v1/*` (Next.js App Router Route Handlers)  
**Validation:** Zod schemas (`src/lib/validation/`) + JSDoc contracts  
**Auth Header:** `Authorization: Bearer <firebase-id-token>` on all protected endpoints

---

## 1. API Design Standards

### 1.1 Standard JSON Envelope
All endpoints return consistent, predictable JSON structures:

```json
// Success
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "pageSize": 20, "total": 120 }
}

// Error
{
  "success": false,
  "error": {
    "code": "FORBIDDEN_ROLE",
    "message": "Human-readable error without internal stack traces.",
    "details": []
  }
}
```

### 1.2 Global Rules
* **Pagination**: All collection endpoints accept `page` (default `1`) and `pageSize` (default `20`, max `50`).
* **Server-Derived Identity**: `profileId`, `role`, and `studentProfileId` are **always** derived from the verified Firebase token + database lookup—never accepted from request bodies or query strings.
* **Input Sanitization**: Every `POST`/`PATCH`/`PUT` body and query parameter is parsed via `zodSchema.safeParse()`. Invalid payloads fail fast with HTTP `400 Bad Request`.
* **HTTP Status Codes**: `200` OK, `201` Created, `400` Validation Error, `401` Unauthenticated/Invalid Token, `403` Forbidden/Pending/Suspended/No Entitlement, `404` Not Found, `409` Conflict (e.g., duplicate submission/email), `429` Rate Limited, `500` Internal Error.

---

## 2. Endpoint Modules (`/api/v1/`)

### 2.1 Auth & User Session (`/api/v1/auth`, `/api/v1/users`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register-student` | Verified Firebase User (new) | Creates `profiles`, `user_roles (student)`, and initial `student_profiles` after verifying Firebase ID token + `email_verified` |
| `POST` | `/api/v1/auth/faculty-request` | Public / Firebase User | Submits `faculty_requests` (status `pending`); never activates faculty access directly |
| `GET` | `/api/v1/auth/me` | Authenticated | Returns verified profile, active role, account status, academic placement (incl. regulation), and entitlement status |
| `GET/PATCH` | `/api/v1/users/profile` | Student / Faculty / Admin | Reads or updates allowed personal profile fields (students may update department/regulation/year/semester; cannot touch role or status) |
| `POST` | `/api/v1/users/deletion-request` | Student / Faculty | Logs account deletion request into `support_requests` & `audit_logs` |

### 2.2 Academic Master Data (`/api/v1/academics`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/academics/structure` | Public / Authenticated | Returns active institutions (CMR Engineering College), departments, programmes, regulations, years, semesters (cached) |
| `GET` | `/api/v1/academics/subjects` | Authenticated (or Public catalog summary) | Filters `subject_offerings` by `departmentId`, `regulationId`, `yearId`, `semesterId` |
| `GET` | `/api/v1/academics/subjects/[id]/syllabus` | Authenticated | Returns `syllabus_units` and `topics` for a subject offering |
| `GET` | `/api/v1/academics/exam-calendar` | Student / Faculty / Admin | Returns Admin-managed official exam dates (`official_admin`) filtered by regulation/semester + student's own personal dates |

### 2.3 Examination Library (`/api/v1/library`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/library/resources` | Student (entitled/preview rules), Faculty (assigned), Admin | Paginated search & filter across published resources (`department`, `regulation`, `year`, `semester`, `subject`, `type`, `sourceOrigin`, `q`) |
| `GET` | `/api/v1/library/resources/[id]` | Authorized Role | Resource details + linked metadata; records view activity |
| `POST` | `/api/v1/library/resources/[id]/signed-url` | Authorized Role | Verifies publication & entitlement/scope, issues short-lived Supabase Storage signed URL |
| `GET` | `/api/v1/library/questions` | Authorized Role | Paginated published questions with unit/topic filters & provenance badges |
| `GET` | `/api/v1/library/questions/[id]/answers` | Authorized Role | Published step-by-step answers & supporting diagrams |
| `GET/POST/DELETE` | `/api/v1/library/bookmarks` | Student | Manage saved resources/questions |
| `POST` | `/api/v1/library/reports` | Student / Faculty | Submit `support_requests` (`content_report`) for broken or inaccurate content |
| `POST/PATCH` | `/api/v1/library/faculty/upload` | Faculty (assigned subject) / Admin | Validates file metadata, generates signed upload target or uploads via server, stores `resources` + `resource_files` in `draft` or `pending_review` |
| `POST/PATCH` | `/api/v1/library/faculty/questions` | Faculty (assigned) / Admin | Create/edit questions, MCQ options, answers & submit to Admin approval queue |

### 2.4 Assessments & Practice (`/api/v1/assessments`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/assessments` | Student (published), Faculty (assigned), Admin | List available topic-wise practices and mock exams |
| `POST` | `/api/v1/assessments/[id]/attempts` | Student | Starts an `assessment_attempts` record and returns questions **without** `is_correct` flags |
| `POST` | `/api/v1/assessments/attempts/[attemptId]/submit` | Student (owner) | Evaluates answers server-side in a transaction, persists `attempt_answers`, updates `topic_performance`, and triggers deterministic `learning_recommendations` |
| `GET` | `/api/v1/assessments/attempts/[attemptId]/review` | Student (owner) | Returns submitted score, correct/incorrect breakdown, and step-by-step explanations |

### 2.5 Early-Support Engine (`/api/v1/early-support`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/early-support/summary` | Student | Returns topic-level mastery breakdown, repeated-mistake flags, and progress trend |
| `GET` | `/api/v1/early-support/recommendations` | Student | Lists active rule-based revision recommendations linked to Library & Planner |
| `GET` | `/api/v1/early-support/faculty/student-progress` | Faculty (strictly assigned & `can_view_student_progress = true`) | Returns authorized student/cohort topic progress for assigned subjects only |

### 2.6 Study Planner (`/api/v1/planner`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET/PUT` | `/api/v1/planner/preferences` | Student | Read/update daily hours limit, breaks, and weekly study targets |
| `GET/POST` | `/api/v1/planner/personal-dates` | Student | Create/edit/delete personal study milestones (`schedule_source = 'student_personal'`) |
| `POST` | `/api/v1/planner/generate` | Student | Generates realistic editable timetable combining official + personal exam dates & Early-Support topic priorities |
| `GET/PATCH` | `/api/v1/planner/plans` | Student | View active study plan and edit items |
| `POST/PATCH/DELETE` | `/api/v1/planner/tasks` | Student | Create tasks, mark complete, or reschedule unfinished tasks |
| `POST` | `/api/v1/planner/sessions` | Student | Log completed study session durations |

### 2.7 Payments & Entitlements (`/api/v1/payments`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/payments/status` | Student | Returns student's current payment records and `access_entitlements` status |
| `POST` | `/api/v1/payments/initiate` | Student | Creates server-side payment intent (`59.00 INR`); rejects if active entitlement already exists |
| `POST` | `/api/v1/payments/verify` | Student / Gateway Callback | Verifies cryptographic gateway signature (or explicit server-side simulated demo token when `payment_mode = 'simulated_demo'`), writes `payments`, activates `access_entitlements` |
| `POST` | `/api/v1/payments/webhook` | Payment Provider (Signed) | Server-to-server idempotent webhook verification (production gateway) |

### 2.8 Notifications & Administration (`/api/v1/notifications`, `/api/v1/admin`)
| Method | Endpoint | Allowed Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET/PATCH` | `/api/v1/notifications` | Authenticated | List user notifications and mark read |
| `GET/POST/PATCH` | `/api/v1/admin/users` | Admin | Manage accounts, status (`suspend`/`activate`), and controlled faculty/admin provisioning |
| `GET/POST` | `/api/v1/admin/faculty-requests` | Admin | Approve or reject pending faculty requests; assigns `faculty` role |
| `POST/PATCH/DELETE` | `/api/v1/admin/academics/*` | Admin | CRUD for departments, programmes, regulations, years, semesters, subjects, offerings, units, topics, and **official exam schedules** |
| `POST` | `/api/v1/admin/faculty-assignments` | Admin | Assign faculty to `subject_offering_id` and student progress scope |
| `GET/POST` | `/api/v1/admin/approvals` | Admin | Review `pending_review` faculty content; approve (publish), request changes, or reject (`content_reviews` + `audit_logs`) |
| `GET/PATCH` | `/api/v1/admin/payments` | Admin | Reconcile payment records and manage access entitlements |
| `GET/PUT` | `/api/v1/admin/settings` | Admin | Manage `system_settings` (e.g., `entitlement_duration_policy`, `payment_mode`) |
| `GET` | `/api/v1/admin/audit-logs` | Admin | Paginated administrative and security audit trail |

---

## 2.9 Phase 4 Implemented Auth and Governance Endpoints

| Method | Endpoint | Allowed Role | Phase 4 status | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/session` | Verified Firebase token (issuing session) | Implemented | Verifies Firebase ID token, rejects suspended/disabled accounts, sets HttpOnly session cookie, returns trusted role and next route |
| `POST` | `/api/v1/auth/logout` | Session/Bearer (optional) | Implemented | Clears session cookie and revokes Firebase refresh tokens |
| `GET` | `/api/v1/auth/me` | Authenticated verified profile | Implemented | Returns sanitized profile, role, academic placement and entitlement status |
| `POST` | `/api/v1/auth/register-student` | Verified Firebase user without profile | Implemented | Creates `profiles` (`active`, `email_verified`), `user_roles (student)` and `student_profiles`; rejects client role/status fields |
| `POST` | `/api/v1/auth/faculty-request` | Public or verified Firebase user | Implemented | Creates pending `faculty_requests`; self-approval is impossible |
| `GET` | `/api/v1/admin/faculty-requests` | Admin | Implemented | Lists faculty requests, optional `?status=pending|approved|rejected` |
| `PATCH` | `/api/v1/admin/faculty-requests/[id]` | Admin | Implemented | Approves (grants faculty role/profile, audit + notification) or rejects with required reason |
| `POST` | `/api/v1/admin/faculty-assignments` | Admin | Implemented | Assigns approved faculty to a subject offering; rejects unapproved profiles |
| `GET` | `/api/v1/faculty/assignments` | Approved faculty | Implemented | Returns only the signed-in faculty member's own assignments |
| `GET` | `/api/v1/academics/structure` | Public | Implemented | Returns active institutions, departments, programmes, regulations, years, semesters; returns `503 SERVICE_NOT_CONFIGURED` when Supabase server config is missing |

All implemented handlers return the standard envelope, use Zod `.strict()` validation, map database errors to safe codes (`400`/`404`/`409`/`503`) and never expose stack traces or credentials. `GET /api/v1/auth/me` returns `404 PROFILE_REQUIRED` for a verified user without a profile and `403 EMAIL_NOT_VERIFIED` / `403 ACCOUNT_SUSPENDED` / `403 ACCOUNT_DISABLED` for blocked states.

---

## 2.10 Phase 5 Implemented Administrator Academic Catalog Endpoints

All endpoints below require an authenticated, active administrator (`assertAdmin`). Unauthenticated requests return `401 UNAUTHENTICATED`; student, faculty, suspended or disabled accounts return `403` (`FORBIDDEN_ROLE`, `ACCOUNT_SUSPENDED`, `ACCOUNT_INACTIVE`). Request bodies are strict Zod objects; client-supplied `role`, `accountStatus`, unknown fields and database-only fields are rejected. URL ids are validated as UUIDs. Responses use `Cache-Control: no-store`.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/admin/academics/overview` | Real database counts for institutions, departments, programmes, regulations, years, semesters, subjects, offerings, units and topics; `configured` flag when catalog is empty |
| `GET` | `/api/v1/admin/academics/options` | Lightweight relation choices for administrator forms |
| `GET` | `/api/v1/admin/academics/institutions` | List, search (`q`), filter (`isActive`), paginate |
| `POST` | `/api/v1/admin/academics/institutions` | Create institution; returns `201` |
| `GET` | `/api/v1/admin/academics/institutions/[id]` | Institution detail |
| `PATCH` | `/api/v1/admin/academics/institutions/[id]` | Update institution or `isActive` status |
| `GET/POST` | `/api/v1/admin/academics/departments` | List/create departments (`institutionId`, `isActive` filters) |
| `GET/PATCH` | `/api/v1/admin/academics/departments/[id]` | Detail/update department including status |
| `GET/POST` | `/api/v1/admin/academics/programmes` | List/create academic programmes (`institutionId`, `isActive` filters) |
| `GET/PATCH` | `/api/v1/admin/academics/programmes/[id]` | Detail/update academic programme including status |
| `GET/POST` | `/api/v1/admin/academics/regulations` | List/create regulations (`institutionId`, `academicProgramId`, `isActive` filters) |
| `GET/PATCH` | `/api/v1/admin/academics/regulations/[id]` | Detail/update regulation including status |
| `GET/POST` | `/api/v1/admin/academics/academic-years` | List/create academic years (`academicProgramId` filter); schema has no `is_active` |
| `GET/PATCH` | `/api/v1/admin/academics/academic-years/[id]` | Detail/update academic year |
| `GET/POST` | `/api/v1/admin/academics/semesters` | List/create semesters (`academicYearId` filter); schema has no `is_active` |
| `GET/PATCH` | `/api/v1/admin/academics/semesters/[id]` | Detail/update semester |
| `GET/POST` | `/api/v1/admin/academics/subjects` | List/create subjects (`institutionId`, `departmentId`, `isActive` filters) |
| `GET/PATCH` | `/api/v1/admin/academics/subjects/[id]` | Detail/update subject including status |
| `GET/POST` | `/api/v1/admin/academics/subject-offerings` | List/create subject offerings (`departmentId`, `academicProgramId`, `regulationId`, `academicYearId`, `semesterId`, `subjectId`, `isActive` filters; `q` searches subject code/name) |
| `GET/PATCH` | `/api/v1/admin/academics/subject-offerings/[id]` | Detail/update subject offering including status |
| `GET/POST` | `/api/v1/admin/academics/syllabus-units` | List/create syllabus units (`subjectOfferingId` filter); schema has no `is_active` |
| `GET/PATCH` | `/api/v1/admin/academics/syllabus-units/[id]` | Detail/update syllabus unit |
| `GET/POST` | `/api/v1/admin/academics/topics` | List/create topics (`syllabusUnitId` filter); schema has no `is_active` |
| `GET/PATCH` | `/api/v1/admin/academics/topics/[id]` | Detail/update topic |

**List response shape:** success data contains `{ items: [...] }`; `meta` contains `{ page, pageSize, total, totalPages }`. `pageSize` defaults to `20` and is capped at `50`. Unknown query keys and invalid filter UUIDs/booleans are rejected with `400 VALIDATION_ERROR`.

**Relationship validation (`400 INVALID_REFERENCE` / `400 INVALID_ACADEMIC_RELATIONSHIP`):** referenced rows must exist. Departments must use an existing institution. Programmes belong to an institution. Regulations must belong to the same institution as their programme. Academic year numbers cannot exceed the programme duration. Semester numbers must match their year (Year 1 → 1–2, Year 2 → 3–4, Year 3 → 5–6, Year 4 → 7–8). Subjects must use a department from the same institution. Subject offerings must keep department, programme, regulation, academic year, semester and subject in one compatible institutional/programme structure. Syllabus units must reference an offering; topics must reference a unit. Updates revalidate the merged values.

**Audit actions:** each create/update/status change appends an `audit_logs` row with `actor_profile_id`, `actor_role = 'admin'`, action (`academic.<table>.created`, `academic.<table>.updated`, `academic.<table>.status_changed`), `target_table`, `target_id`, and safe metadata (`changedFields`, code/label/title, and `isActive` when changed). No tokens, passwords or credentials are logged. `audit_logs` remains append-only.

**Known schema limits:** `subjects` has no description column; `academic_years`, `semesters`, `syllabus_units` and `topics` have no `is_active` or `updated_at` columns; academic master tables other than `institutions` have no `created_at`. No migrations were changed to invent these fields.

---

## 3. Database Enforcement Notes (Phase 3)

* **Server-only data access:** the API uses the server-only Supabase `service_role` client inside repositories. Browsers must not query Supabase tables directly. Phase 3 RLS has zero policies for `anon` and `authenticated`.
* **Identity:** after Firebase token verification, repositories use the verified `uid` to look up `profiles.firebase_uid`. No request body may supply a trusted role, Firebase UID, or `studentProfileId`.
* **Response statuses and schema checks:**
  * Payment endpoints must record `amount_inr = 59.00` and `currency = 'INR'`; the database rejects other amounts.
  * `POST /api/v1/payments/verify` must set `paid_at` when moving a payment to `verified`.
  * Resource, question, answer, and assessment approval requests must set the matching approver/reviewer field before `publication_status = 'approved'` is saved.
  * `POST /api/v1/planner/personal-dates` must create `schedule_source = 'student_personal'` rows with `student_profile_id`; official calendar writes are Admin-only with `student_profile_id = NULL`.
  * Library resource detail and signed-URL endpoints should insert `resource_access_logs` rows (`view` or `download`) for *Recently viewed* and *Download history*.
  * Important-question set responses should order items by `important_question_set_items.position`.
* **Error handling:** database check/unique/FK errors must be mapped to safe API error envelopes without exposing SQL text. Return `409 Conflict` for duplicate unique values where appropriate and `400` for invalid state transitions.
* **Phase 4 note:** the auth/session, admin faculty-request/faculty-assignment, faculty assignment list and academic structure endpoints are implemented. The remaining Phase 3/API catalogue endpoints are still specifications for later phases. Firebase token/session verification and trusted role lookup now exist in `src/server/`; live external credentials were not available on this host.

---

## 4. Phase 6 Implemented Pages and Routes (No New API Endpoints)

Phase 6 adds server-rendered public pages and extends dashboard pages. It does not add or change API endpoints or response contracts.

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Homepage with modules, six-step journey, coverage, proposed pricing, FAQ and footer |
| `/about` | Public | Purpose, planned modules, current stage and CMR scope note |
| `/features` | Public | Planned modules plus available/not-yet-available foundations |
| `/how-it-works` | Public | Six-step journey with explicit availability status per step |
| `/departments` | Public | Dynamic academic hierarchy and B.Tech years 1–4 / semesters 1–8 without invented data |
| `/pricing` | Public | Proposed ₹59 one-time price, no subscription, payments not enabled |
| `/contact` | Public | Working help routes; support form not active yet |
| `/legal` | Public | Plain-language privacy (`#privacy`) and terms (`#terms`) sections |
| `/student/dashboard` | Active student | Trusted academic context, access status and coming-soon modules |
| `/faculty/dashboard` | Approved faculty | Trusted profile, real assigned offerings and coming-soon tools |
| `/admin/dashboard` | Active admin | Existing admin links plus planned-module note |
| `/admin/faculty-requests`, `/admin/academics/*` | Active admin | Existing Phase 5 pages using the shared shell |

* **APIs:** `GET /api/v1/academics/structure` remains the read-only active catalog source for student context. Faculty dashboard uses server-side repository queries (`faculty_assignments` plus `subject_offerings` summaries) after `requirePageUser`; it does not expose a new client API.
* **Auth pages:** `/login`, `/register`, `/forgot-password`, `/verify-email`, `/faculty-request`, `/onboarding`, `/faculty-status` and `/account-status` are unchanged in contract.
