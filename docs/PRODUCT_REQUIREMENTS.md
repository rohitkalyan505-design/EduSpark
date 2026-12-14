# EduSpark – Product Requirements Document (PRD)

**Initial Institution:** CMR Engineering College  
**Academic Scope:** All B.Tech Years (Years 1–4), All Semesters (1–8), All College Departments, Dynamic Regulations  
**Pricing:** ₹59 One-Time Access Fee (No Subscription)

---

## 1. Functional Scope & User Journey

### Complete Student Journey
1. Register with email/password and verify email via Firebase Authentication.
2. Complete academic profile: Institution (CMR Engineering College), Department, Programme, **Regulation**, B.Tech Year, and Semester.
3. Access subjects mapped to their exact `department + programme + regulation + semester`.
4. Browse and search the **Smart Examination Preparation Library** (notes, previous papers, important questions, linked answers).
5. Practice topic-wise quizzes and mock assessments.
6. Review **AI Academic Early-Support** topic mastery scores, repeated mistakes, and revision priorities.
7. Build and adapt a realistic timetable in the **AI Personal Learning and Study Planner** using official exam dates and personal study dates.
8. Reassess after revision and track progress over time.

---

## 2. Core Modules Requirements

### 2.1 Module 1: Smart Examination Preparation Library
* **Academic Navigation**: Drill-down and filter across `Institution → Department → Regulation → B.Tech Year → Semester → Subject → Unit / Topic → Resource Category`.
* **Previous-Year Question Papers**:
  * Organized by subject, year, semester, and examination type (where known, e.g., mid-term, semester-end, supplementary).
  * Authenticated preview and short-lived signed-URL download.
  * Server-side search and filtering; visible upload and verification status.
* **Important Questions**:
  * Subject-wise and unit-wise collections; supports short-answer, long-answer, and custom classifications where provided.
  * Curated faculty-authored collections published only after Administrator approval.
* **Answers & Explanations**:
  * Linked directly to questions and syllabus units/topics.
  * Supports step-by-step explanations, diagrams, and supporting documents.
  * Supports faculty correction suggestions and versioned Admin-approved updates.
* **Practice Facility**:
  * Topic-wise question practice and timed/untimed mock assessments (MCQs and other supported question types).
  * Immediate/submitted results, step-by-step explanations, incorrect-answer review, and full practice history.
* **Resource Management & Integrity**:
  * Search by subject/question; filter by year, semester, regulation, and resource type.
  * Bookmarks/saved resources, recently viewed materials, download history, and "Report incorrect or unavailable content" workflow.
  * **Source Transparency Mandate**: Must visually distinguish **Official University Papers**, **Faculty-Provided Questions**, and **Independent Practice Questions**. Demo/practice items must never be labeled as official or promised to appear in future exams.

### 2.2 Module 2: AI Academic Early-Support Engine
* **Inputs**: Practice and mock assessment attempts (`assessment_attempts`, `attempt_answers`) mapped to syllabus `topics`.
* **Core Calculations (Deterministic & Transparent — No Paid AI APIs)**:
  * Topic-level accuracy and mastery percentage (`topic_performance`).
  * Identification of repeated mistakes across attempts.
  * Classification of topics into actionable states (e.g., *Needs More Practice*, *Revise & Reassess*, *Continue Revision / On Track*).
  * Comparison of recent performance vs. earlier performance (trend tracking) and post-revision reassessment verification.
* **Outputs**:
  * Personalized rule-based revision recommendations (`learning_recommendations`) linked back to Library resources and Study Planner priorities.
  * Summary cards on Student Dashboard and detailed analytics on `/student/early-support` and `/student/progress`.

### 2.3 Module 3: AI Personal Learning and Study Planner
* **Inputs**:
  * Student's active subjects and topics (enriched with Early-Support weakness priority).
  * **Official Examination Dates** managed by Administrators (`schedule_source = 'official_admin'`) and **Personal Study Dates / Milestones** entered by the student (`schedule_source = 'student_personal'`).
  * Available daily study hours, preferred time windows, and daily/weekly targets (`planner_preferences`).
* **Schedule Generation & Management**:
  * Rule-based prioritization balancing exam proximity, Early-Support weak topics, unfinished tasks, and revision/mock assessments.
  * Enforces breaks and realistic daily study limits—never forcing an impossible or exhausting timetable.
  * Full student editability: create manual tasks, mark tasks complete, reschedule unfinished tasks, log study sessions, and review weekly completion metrics.

---

## 3. Role-Specific Requirements

### 3.1 Student Workspace Features
* **Dashboard**: Current `Department · Regulation · Year · Semester`, current subjects, upcoming official & personal exam dates, today's study tasks, recently accessed resources, topics needing attention, study-plan completion %, and overall learning progress.
* **Account & Access**: Profile management (including regulation/semester updates), payment/entitlement status view, notification center, help/support ticket submission, and account deletion request.

### 3.2 Faculty Workspace Features
* **Account Lifecycle**: Admin-created account OR public faculty request (`faculty_requests`) remaining `pending` until approved by an Administrator.
* **Assigned Scope**: Strictly limited to subjects/offerings assigned via `faculty_assignments` and explicitly authorized student groups.
* **Authoring & Review**:
  * Upload PDFs/notes/papers (into private Supabase Storage) and manage metadata.
  * Create/edit questions, MCQs, important-question sets, answers, explanations, and practice assessments.
  * Submit items to the **Admin Approval Queue** (`pending_review`); view upload/approval status and version history (`content_versions`); submit correction requests on existing published material.
  * **Governance Rule (Decision 7)**: Faculty **cannot** self-publish or approve their own content. Administrator approval is mandatory before any student visibility.
  * View aggregated/authorized progress for assigned subjects/student groups where permitted.

### 3.3 Administrator Workspace Features
* **Controlled Access**: Admin accounts are created only via controlled administrative/bootstrap processes—never public registration.
* **User & Faculty Governance**: Manage student/faculty accounts, suspend/reactivate accounts (with `account_status_history`), approve/reject faculty requests, assign faculty to departments/subjects/offerings.
* **Dynamic Academic CMS**: Create and update institutions, departments, academic programmes, regulations, academic years, semesters, subjects, subject offerings, syllabus units, topics, and **official examination schedules**—all without code changes.
* **Content Publishing Control**: Review, approve, request changes on, reject, or unpublish faculty-submitted resources, question papers, questions, answers, and assessments.
* **Payments, Operations & Compliance**: Reconcile ₹59 payment records and entitlements, view usage/storage/bandwidth reports, manage notifications and `system_settings`, and inspect `audit_logs`.

---

## 4. Public Website & Non-Functional Requirements

### 4.1 Public Website Pages
`Home`, `About`, `Features`, `How It Works`, `Departments`, `Pricing` (₹59 one-time), `Contact / Help`, `Login`, `Student Registration`, `Faculty Request`, `Forgot Password`, `Verify Email`, `Privacy Policy`, `Terms of Use`.

### 4.2 Additional Cross-Cutting Features (PDF Section 16)
* Global search and multi-facet filtering (`department`, `regulation`, `year`, `semester`, `subject`, `resource_type`).
* Consistent pagination on all list endpoints (never dumping thousands of records).
* Loading skeletons, empty states, error boundaries, and destructive-action confirmation dialogs.
* Accessibility (WCAG-compliant contrast on light surfaces, keyboard navigation) and mobile responsiveness.

### 4.3 Configurable Institutional & Policy Items (Never Hardcoded or Invented)
* Actual **CMR Engineering College** department list (e.g., CSE, ECE, CSM, CSD, and others offered by the college), regulations, subjects, units, and topics.
* Official CMR examination calendars.
* Approved academic PDFs and faculty assignments.
* Exact ₹59 entitlement duration (entire B.Tech course vs. lifetime) — controlled via `system_settings` and `access_entitlements.expires_at`.
* Production payment gateway (e.g., Razorpay) and commercial hosting provider prior to real-money launch.
