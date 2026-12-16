# EduSpark – Relational Database Schema & Blueprint Review

**Database Engine:** Supabase PostgreSQL  
**Baseline Model:** 47 Relational Tables (PDF Section 7) + Architectural Review & Resolved Relationships
**Phase 3 Implementation:** 47 approved domain tables + 2 Phase 3 support tables (`resource_access_logs`, `important_question_set_items`) = **49 application tables** in `supabase/migrations/`.

---

## 1. Complete Academic Hierarchy

```text
institutions (CMR Engineering College initially)
  └── departments (CSE, ECE, CSM, CSD, etc. — dynamic)
        └── academic_programs (e.g., B.Tech)
              └── regulations (e.g., college curriculum versions)
                    └── subject_offerings ◀── academic_years (Years 1–4) + semesters (Sem 1–8) + subjects
                          └── syllabus_units
                                └── topics
                                      ├── questions / answers / important_question_sets
                                      ├── resources / resource_files / question_papers
                                      └── assessments / topic_performance / learning_recommendations
```

---

## 2. Schema Review: Duplications, Overlaps & Missing Relationships Resolved

Per the project initialization audit, the 47-table list in `EDU SPARK.pdf` (Sections 7.1–7.6) was reviewed for structural duplication and missing foreign keys **while preserving all 47 entities**:

### 2.1 Structural Clarifications (Preventing Duplication)
1. **`resources` vs. `question_papers` vs. `important_question_sets`**:
   * `resources` is the **canonical catalog header** for every downloadable/viewable study item (`title`, `resource_type`, `source_origin`, `subject_offering_id`, `unit_id`, `topic_id`, `status`, `created_by`).
   * `resource_files` stores the private Supabase Storage object metadata (`resource_id`, `bucket_name`, `storage_path`, `mime_type`, `file_size_bytes`).
   * `question_papers` and `important_question_sets` act as **1:1 / specialized extension tables** referencing `resources.id` (holding exam-specific metadata like `exam_year`, `exam_type`, or curated question collections) rather than duplicating title/subject/approval columns.
2. **`user_roles` vs. `student_profiles` / `faculty_profiles`**:
   * `user_roles` is the **single authoritative RBAC source of truth** (`student`, `faculty`, `admin`).
   * `student_profiles` and `faculty_profiles` store **domain-specific attributes only** (academic placement, roll/employee metadata) and never override `user_roles`.
3. **`study_plans` → `study_plan_items` → `study_tasks` → `study_sessions`**:
   * `study_plans`: Plan header (date range, active flag, target exam window).
   * `study_plan_items`: Subject/topic allocation & priority weights inside a plan.
   * `study_tasks`: Actionable daily checklist items (with due date, status, reschedule count).
   * `study_sessions`: Actual logged time blocks (`started_at`, `ended_at`, `duration_minutes`) linked to a `study_task_id` or `topic_id`.
4. **Academic Years vs. Semesters**:
   * `academic_years` represents B.Tech Year levels (`Year 1`–`Year 4`) within an institution/programme; `semesters` represents `Semester 1`–`Semester 8` linked to `academic_year_id` (`1→1,2`, `2→3,4`, `3→5,6`, `4→7,8`). Calendar cohort/exam years are stored as attributes (e.g., `exam_year` on `question_papers`).

### 2.2 Missing Relationships Fixed in This Specification
1. **`student_profiles.regulation_id` (Decision 9)**: Added mandatory `regulation_id` FK alongside `institution_id`, `department_id`, `academic_program_id`, `academic_year_id`, and `semester_id` so students only see subjects matching their exact regulation.
2. **`exam_schedules` Dual Ownership (Decision 10)**: Added `schedule_source` (`'official_admin'` | `'student_personal'`), nullable `student_profile_id` (required when `student_personal`), and institutional/subject FKs (`institution_id`, `regulation_id`, `semester_id`, `subject_id`) so Administrators manage official college exam dates while students add personal study target dates without polluting official calendars.
3. **`faculty_requests` & `faculty_assignments` Governance**:
   * `faculty_requests` links to `institution_id`, `department_id`, and `reviewed_by` (Admin `profiles.id`).
   * `faculty_assignments` links `faculty_profile_id` to `subject_offering_id` (and `assigned_by` Admin `profiles.id`, plus optional `section_scope` for authorized student groups).
4. **Admin-Mandatory Approval Links (`content_reviews` & `content_versions`) (Decision 7)**:
   * Explicitly links `submitted_by` (faculty) and `reviewed_by` (must hold `admin` role) with `review_status` (`pending_review`, `approved`, `changes_requested`, `rejected`) and enforces `submitted_by <> reviewed_by` where independent review applies.
5. **Payment-to-Entitlement Separation (`payments` & `access_entitlements`) (Decisions 11 & 12)**:
   * `access_entitlements` references `profile_id` and nullable `payment_id` (supporting verified ₹59 payments or explicit audited admin overrides), plus `is_simulated` flag (for demo clarity) and nullable `expires_at` driven by `system_settings` until duration policy is finalized.
6. **Student Recently Viewed & Download History**:
   * Section 16 requires *Recently viewed materials* and *Download history*. Phase 3 resolved this with a dedicated `resource_access_logs` support table (DEC-023), indexed by `(profile_id, created_at DESC)` and `(resource_id, created_at DESC)`. High-volume access events are kept out of `audit_logs`.

---

## 3. Complete 47-Table Entity Catalog

### 3.1 Identity & Access Tables (8 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `profiles` | `id` (UUID PK), `firebase_uid` (UNIQUE NOT NULL), `email` (UNIQUE NOT NULL), `full_name`, `account_status` (`active`, `pending`, `suspended`, `deleted_requested`, `deleted`), `email_verified`, `created_at`, `updated_at` | `CHECK (account_status IN (...))` |
| `roles` | `id` (SMALLINT/UUID PK), `code` (`student`, `faculty`, `admin` UNIQUE), `name`, `description` | Immutable seed roles |
| `user_roles` | `id` (UUID PK), `profile_id`, `role_id`, `assigned_by`, `is_active`, `assigned_at` | FK `profile_id → profiles.id`, `role_id → roles.id`, `assigned_by → profiles.id`; `UNIQUE (profile_id, role_id)` |
| `student_profiles` | `id` (UUID PK), `profile_id` (UNIQUE), `institution_id`, `department_id`, `academic_program_id`, **`regulation_id`**, `academic_year_id`, `semester_id`, `roll_number` (optional/nullable), `consent_accepted_at` | FKs to `profiles`, `institutions`, `departments`, `academic_programs`, `regulations`, `academic_years`, `semesters` |
| `faculty_profiles` | `id` (UUID PK), `profile_id` (UNIQUE), `institution_id`, `primary_department_id`, `designation`, `approval_status` (`pending`, `approved`, `rejected`, `suspended`), `approved_by`, `approved_at` | FKs to `profiles`, `institutions`, `departments`, `approved_by → profiles.id` |
| `faculty_requests` | `id` (UUID PK), `firebase_uid`, `email`, `full_name`, `institution_id`, `department_id`, `designation`, `notes`, `request_status` (`pending`, `approved`, `rejected`), `reviewed_by`, `reviewed_at`, `rejection_reason` | FKs to `institutions`, `departments`, `reviewed_by → profiles.id` |
| `faculty_assignments` | `id` (UUID PK), `faculty_profile_id`, `subject_offering_id`, `student_group_scope`, `can_view_student_progress` (BOOL), `is_active`, `assigned_by`, `assigned_at` | FKs to `faculty_profiles`, `subject_offerings`, `assigned_by → profiles.id`; `UNIQUE (faculty_profile_id, subject_offering_id)` |
| `account_status_history` | `id` (UUID PK), `profile_id`, `previous_status`, `new_status`, `reason`, `changed_by`, `created_at` | FKs to `profiles.id`, `changed_by → profiles.id` |

### 3.2 Academic Master Tables (10 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `institutions` | `id` (UUID PK), `code` (UNIQUE, e.g., CMR Engineering College code), `name`, `is_active`, `created_at` | Initial row: CMR Engineering College (via Admin/seed configuration) |
| `departments` | `id` (UUID PK), `institution_id`, `code`, `name`, `is_active`, `display_order` | FK `institution_id → institutions.id`; `UNIQUE (institution_id, code)` |
| `academic_programs` | `id` (UUID PK), `institution_id`, `code` (`BTECH`), `name`, `duration_years` (`4`), `is_active` | FK `institution_id → institutions.id`; `UNIQUE (institution_id, code)` |
| `regulations` | `id` (UUID PK), `institution_id`, `academic_program_id`, `code`, `name`, `effective_from_year`, `is_active` | FKs to `institutions`, `academic_programs`; `UNIQUE (institution_id, academic_program_id, code)` |
| `academic_years` | `id` (UUID PK), `academic_program_id`, `year_number` (`1..4`), `label` | FK `academic_program_id → academic_programs.id`; `UNIQUE (academic_program_id, year_number)` |
| `semesters` | `id` (UUID PK), `academic_year_id`, `semester_number` (`1..8`), `label` | FK `academic_year_id → academic_years.id`; `UNIQUE (academic_year_id, semester_number)` |
| `subjects` | `id` (UUID PK), `institution_id`, `department_id` (owning/primary dept), `subject_code`, `name`, `credits`, `is_active` | FKs to `institutions`, `departments`; `UNIQUE (institution_id, subject_code)` |
| `subject_offerings` | `id` (UUID PK), `department_id`, `academic_program_id`, `regulation_id`, `academic_year_id`, `semester_id`, `subject_id`, `is_elective`, `is_active` | FKs to all 6 master tables; `UNIQUE (department_id, regulation_id, semester_id, subject_id)` |
| `syllabus_units` | `id` (UUID PK), `subject_offering_id`, `unit_number`, `title`, `description` | FK `subject_offering_id → subject_offerings.id`; `UNIQUE (subject_offering_id, unit_number)` |
| `topics` | `id` (UUID PK), `syllabus_unit_id`, `topic_order`, `title`, `summary` | FK `syllabus_unit_id → syllabus_units.id` |

### 3.3 Examination Library Tables (11 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `resources` | `id` (UUID PK), `subject_offering_id`, `syllabus_unit_id` (nullable), `topic_id` (nullable), `title`, `description`, `resource_type` (`question_paper`, `notes`, `important_questions`, `answer_key`, `diagram`), `source_origin` (`official_paper`, `faculty_provided`, `independent_practice`), `publication_status` (`draft`, `pending_review`, `approved`, `rejected`, `archived`), `created_by`, `approved_by`, `published_at` | FKs to `subject_offerings`, `syllabus_units`, `topics`, `created_by → profiles.id`, `approved_by → profiles.id` |
| `resource_files` | `id` (UUID PK), `resource_id`, `bucket_name`, `storage_path` (UNIQUE), `original_filename`, `mime_type`, `file_size_bytes`, `checksum_sha256`, `uploaded_by`, `created_at` | FKs to `resources.id`, `uploaded_by → profiles.id` |
| `question_papers` | `id` (UUID PK), `resource_id` (UNIQUE), `subject_offering_id`, `exam_year`, `exam_month`, `exam_type` (`mid_1`, `mid_2`, `semester_end`, `supplementary`, `unknown`), `paper_code` | FKs to `resources.id`, `subject_offerings.id` |
| `questions` | `id` (UUID PK), `subject_offering_id`, `syllabus_unit_id` (nullable), `question_paper_id` (nullable), `question_type` (`mcq`, `short_answer`, `long_answer`, `numerical`), `source_origin` (`official_paper`, `faculty_provided`, `independent_practice`), `difficulty_level`, `prompt_text`, `marks`, `publication_status`, `created_by`, `approved_by` | FKs to `subject_offerings`, `syllabus_units`, `question_papers`, `profiles` |
| `question_options` | `id` (UUID PK), `question_id`, `option_label` (`A`–`D`), `option_text`, `is_correct` (BOOL, never leaked to students pre-submit), `display_order` | FK `question_id → questions.id` (`ON DELETE CASCADE`) |
| `answers` | `id` (UUID PK), `question_id`, `answer_text`, `step_by_step_explanation`, `supporting_resource_id` (nullable diagram/PDF), `publication_status`, `created_by`, `reviewed_by` | FKs to `questions`, `resources`, `profiles` |
| `question_topic_mappings` | `id` (UUID PK), `question_id`, `topic_id`, `weight` | FKs to `questions`, `topics`; `UNIQUE (question_id, topic_id)` |
| `important_question_sets` | `id` (UUID PK), `resource_id` (UNIQUE), `subject_offering_id`, `syllabus_unit_id` (nullable), `classification`, ordered members via `important_question_set_items` | FKs to `resources`, `subject_offerings`, `syllabus_units`; `important_question_set_items` has `UNIQUE (set_id, position)` and `UNIQUE (set_id, question_id)` |
| `bookmarks` | `id` (UUID PK), `profile_id`, `resource_id` (nullable), `question_id` (nullable), `created_at` | FKs to `profiles`, `resources`, `questions`; `CHECK ((resource_id IS NOT NULL) <> (question_id IS NOT NULL))` |
| `content_reviews` | `id` (UUID PK), `entity_type` (`resource`, `question`, `answer`, `assessment`), `entity_id`, `submitted_by`, `reviewer_id`, `decision` (`pending`, `approved`, `changes_requested`, `rejected`), `comments`, `reviewed_at` | FKs `submitted_by → profiles.id`, `reviewer_id → profiles.id` (Admin enforced in service policy) |
| `content_versions` | `id` (UUID PK), `entity_type`, `entity_id`, `version_number`, `snapshot_payload` (JSONB), `change_summary`, `created_by`, `created_at` | FK `created_by → profiles.id`; `UNIQUE (entity_type, entity_id, version_number)` |

### 3.4 Assessment & Early-Support Tables (6 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `assessments` | `id` (UUID PK), `subject_offering_id`, `topic_id` (nullable), `title`, `assessment_type` (`topic_practice`, `mock_exam`, `reassessment`), `duration_minutes`, `total_marks`, `publication_status`, `created_by`, `approved_by` | FKs to `subject_offerings`, `topics`, `profiles` |
| `assessment_questions` | `id` (UUID PK), `assessment_id`, `question_id`, `question_order`, `marks_override` | FKs to `assessments`, `questions`; `UNIQUE (assessment_id, question_id)` |
| `assessment_attempts` | `id` (UUID PK), `assessment_id`, `student_profile_id`, `status` (`in_progress`, `submitted`, `abandoned`), `score`, `max_score`, `accuracy_pct`, `started_at`, `submitted_at` | FKs to `assessments`, `student_profiles` |
| `attempt_answers` | `id` (UUID PK), `attempt_id`, `question_id`, `selected_option_id` (nullable), `text_response` (nullable), `is_correct`, `marks_awarded`, `answered_at` | FKs to `assessment_attempts`, `questions`, `question_options`; `UNIQUE (attempt_id, question_id)` |
| `topic_performance` | `id` (UUID PK), `student_profile_id`, `topic_id`, `attempts_count`, `correct_count`, `total_questions`, `accuracy_pct`, `previous_accuracy_pct`, `repeated_mistake_count`, `mastery_status` (`needs_practice`, `revise_reassess`, `on_track`), `last_assessed_at` | FKs to `student_profiles`, `topics`; `UNIQUE (student_profile_id, topic_id)` |
| `learning_recommendations` | `id` (UUID PK), `student_profile_id`, `topic_id`, `priority_score`, `recommendation_type` (`practice_again`, `review_notes`, `reassess`), `rationale_text`, `is_resolved`, `generated_at` | FKs to `student_profiles`, `topics` |

### 3.5 Study Planner Tables (6 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `study_plans` | `id` (UUID PK), `student_profile_id`, `title`, `start_date`, `end_date`, `generation_mode` (`rule_based`, `manual`), `status` (`active`, `completed`, `archived`), `created_at` | FK `student_profile_id → student_profiles.id` |
| `study_plan_items` | `id` (UUID PK), `study_plan_id`, `subject_offering_id`, `topic_id` (nullable), `priority_rank`, `target_minutes` | FKs to `study_plans`, `subject_offerings`, `topics` |
| `study_tasks` | `id` (UUID PK), `study_plan_id`, `study_plan_item_id` (nullable), `topic_id` (nullable), `title`, `task_type` (`study`, `revision`, `practice`, `mock`, `break`), `scheduled_date`, `planned_minutes`, `status` (`pending`, `completed`, `rescheduled`, `skipped`), `reschedule_count` | FKs to `study_plans`, `study_plan_items`, `topics` |
| `study_sessions` | `id` (UUID PK), `student_profile_id`, `study_task_id` (nullable), `topic_id` (nullable), `started_at`, `ended_at`, `actual_minutes`, `notes` | FKs to `student_profiles`, `study_tasks`, `topics` |
| `exam_schedules` | `id` (UUID PK), `schedule_source` (`official_admin`, `student_personal`), `institution_id`, `regulation_id` (nullable), `semester_id` (nullable), `subject_offering_id` (nullable), `student_profile_id` (nullable), `exam_title`, `exam_date`, `exam_type`, `created_by` | `CHECK ((schedule_source = 'official_admin' AND student_profile_id IS NULL) OR (schedule_source = 'student_personal' AND student_profile_id IS NOT NULL))` |
| `planner_preferences` | `id` (UUID PK), `student_profile_id` (UNIQUE), `daily_study_hours_limit`, `preferred_break_minutes`, `max_sessions_per_day`, `weekly_target_hours`, `preferred_days_mask`, `updated_at` | FK `student_profile_id → student_profiles.id` |

### 3.6 Platform Management Tables (6 Tables)
| Table | Primary Key & Key Columns | Foreign Keys & Constraints |
| :--- | :--- | :--- |
| `notifications` | `id` (UUID PK), `recipient_profile_id`, `category` (`approval`, `study_reminder`, `exam_update`, `payment`, `system`), `title`, `message`, `action_url`, `is_read`, `read_at`, `created_at` | FK `recipient_profile_id → profiles.id` |
| `payments` | `id` (UUID PK), `profile_id`, `amount_inr` (`59.00`), `currency` (`INR`), `provider` (`simulated_demo`, `razorpay`, etc.), `provider_order_id`, `provider_payment_id`, `transaction_status` (`initiated`, `verified`, `failed`, `refunded`), `verification_payload` (JSONB), `is_simulated` (BOOL), `refund_status`, `paid_at`, `created_at` | FK `profile_id → profiles.id`; `UNIQUE (provider, provider_payment_id)` |
| `access_entitlements` | `id` (UUID PK), `profile_id`, `payment_id` (nullable), `entitlement_status` (`active`, `revoked`, `expired`), `duration_policy` (`configurable`, `btech_course`, `lifetime`), `starts_at`, `expires_at` (nullable), `granted_by`, `updated_at` | FKs to `profiles.id`, `payments.id`, `granted_by → profiles.id` |
| `support_requests` | `id` (UUID PK), `profile_id` (nullable for public contact), `contact_email`, `category` (`content_report`, `account_deletion`, `payment`, `bug`, `general`), `related_entity_type`, `related_entity_id`, `subject`, `description`, `status` (`open`, `in_review`, `resolved`, `closed`), `resolved_by` | FKs to `profiles.id`, `resolved_by → profiles.id` |
| `audit_logs` | `id` (UUID PK), `actor_profile_id` (nullable), `actor_role`, `action`, `target_table`, `target_id`, `metadata` (JSONB), `ip_hash`, `created_at` | FK `actor_profile_id → profiles.id` (append-only) |
| `system_settings` | `key` (TEXT PK), `value` (JSONB), `description`, `updated_by`, `updated_at` | FK `updated_by → profiles.id` (stores `entitlement_duration_policy`, `payment_mode`, upload limits, retention rules) |

---

## 4. Mandatory Index Strategy

To prevent full-table scans as records scale across 4 B.Tech years and all departments:
* **Identity**: `profiles(firebase_uid)`, `user_roles(profile_id, is_active)`, `student_profiles(department_id, regulation_id, semester_id)`, `faculty_assignments(faculty_profile_id, subject_offering_id)`.
* **Academic Master**: `subject_offerings(department_id, regulation_id, semester_id)`, `syllabus_units(subject_offering_id, unit_number)`, `topics(syllabus_unit_id)`.
* **Library & Search**: `resources(subject_offering_id, resource_type, publication_status)`, `question_papers(subject_offering_id, exam_year, exam_type)`, `questions(subject_offering_id, publication_status, source_origin)`, `question_topic_mappings(topic_id, question_id)`, GIN trigram/full-text indexes on `resources.title` and `questions.prompt_text`.
* **Student Activity**: `assessment_attempts(student_profile_id, submitted_at DESC)`, `topic_performance(student_profile_id, mastery_status)`, `study_tasks(study_plan_id, scheduled_date, status)`, `exam_schedules(schedule_source, exam_date)`, `notifications(recipient_profile_id, is_read, created_at DESC)`.
* **Platform & Payments**: `payments(profile_id, transaction_status)`, `access_entitlements(profile_id, entitlement_status)`, `audit_logs(created_at DESC, action)`.

---

## 5. Resolved Phase 3 Schema Decisions

1. **`important_question_sets` membership (DEC-024)**: Resolved with an explicit join table `important_question_set_items` (`id`, `set_id`, `question_id`, `position`, `created_at`). `position` is greater than 0; `UNIQUE (set_id, position)` keeps the order deterministic; `UNIQUE (set_id, question_id)` prevents duplicate membership.
2. **Recently viewed & download history (DEC-023)**: Resolved with a dedicated `resource_access_logs` table (`id`, `profile_id`, `resource_id`, `action_type` in `view`/`download`, `created_at`). It is indexed for student history queries and is separate from administrative/security `audit_logs`.
3. **Content review naming (DEC-022)**: `content_reviews.decision` uses `pending`, `approved`, `changes_requested`, `rejected`, and the reviewer FK is `reviewer_id`. This resolves the earlier narrative mismatch with `review_status`.

---

## 6. Phase 3 Migration Implementation (Verified)

### 6.1 Migration Sequence

| Migration file | Scope |
| :--- | :--- |
| `20261215000100_extensions_and_helpers.sql` | `pg_trgm` extension; `set_updated_at()` and `prevent_audit_log_mutation()` functions |
| `20261215000200_academic_master.sql` | 10 Academic Master tables |
| `20261215000300_identity_and_access.sql` | 8 Identity & Access tables |
| `20261215000400_examination_library.sql` | 11 approved Examination Library tables + `important_question_set_items` + `resource_access_logs` |
| `20261215000500_assessment_and_early_support.sql` | 6 Assessment & Early-Support tables |
| `20261215000600_study_planner.sql` | 6 Study Planner tables |
| `20261215000700_platform_management.sql` | 6 Platform Management tables |
| `20261215000800_row_level_security.sql` | RLS on all 49 tables, privilege revokes, `service_role` grants |

`supabase/seed.sql` inserts only the three system roles (`student`, `faculty`, `admin`). No institution, department, regulation, subject, exam schedule, question, or user row is seeded.

### 6.2 Table Inventory

* **Approved domain tables:** 47 (8 Identity & Access, 10 Academic Master, 11 Examination Library, 6 Assessment & Early-Support, 6 Study Planner, 6 Platform Management).
* **Phase 3 support tables:** 2 (`important_question_set_items`, `resource_access_logs`).
* **Total application tables:** 49. Every table has a primary key and RLS enabled.

### 6.3 Constraints, Delete Behavior and Indexing

* UUID primary keys use `gen_random_uuid()`; `roles.id` is a small `SMALLINT` identity key. All timestamps use `TIMESTAMPTZ`; calendar dates use `DATE`.
* Foreign keys are explicit. Academic master tables use `ON DELETE RESTRICT` to avoid silent cascade deletion. Owned records such as `student_profiles`, `resource_files`, `question_options`, assessment attempts, study plans and personal exam schedules cascade from their owning record. Optional references such as `approved_by`, `reviewed_by`, `supporting_resource_id` and optional topic links use `ON DELETE SET NULL`.
* Key unique rules include `subject_offerings (department_id, regulation_id, semester_id, subject_id)`, `question_papers (resource_id)`, `important_question_sets (resource_id)`, `content_versions (entity_type, entity_id, version_number)`, `assessment_questions (assessment_id, question_id)`, `attempt_answers (attempt_id, question_id)`, and `topic_performance (student_profile_id, topic_id)`. `bookmarks` uses partial unique indexes per target type.
* Key CHECK rules include account statuses, exam schedule ownership, bookmark exactly-one-target, fixed INR 59.00 payment price, `expires_at > starts_at`, approved content requiring an approver/reviewer (and `published_at` for resources), faculty approval requiring reviewer fields, and positive question-set position.
* Mandatory query paths, workflow columns and foreign keys are indexed. `pg_trgm` GIN indexes cover `resources.title` and `questions.prompt_text`. Full index names are in the migration files and checked by the static tests.

### 6.4 Database Security Model

* **RLS:** enabled on all 49 tables with **zero policies** (strict deny-by-default). `anon` and `authenticated` cannot read or write tables directly.
* **Grants:** `ALL` on public tables, sequences and functions is revoked from `PUBLIC`, `anon`, and `authenticated`. `service_role` keeps server-only access and bypasses RLS. The server layer must still verify Firebase tokens and enforce authorization.
* **Firebase identity:** `profiles.firebase_uid` and `faculty_requests.firebase_uid` are text references. No table has a foreign key to `auth.users`, and Supabase Auth is not used as the application identity provider.
* **Functions and triggers:** both functions are `SECURITY INVOKER`; no `SECURITY DEFINER` function exists. `updated_at` triggers exist on `profiles`, `planner_preferences`, `access_entitlements`, and `system_settings`. `audit_logs` blocks `UPDATE` and `DELETE`.

### 6.5 Local Validation Status

* **Executed:** static migration checks (`npm run db:validate`, 10 tests) and real PostgreSQL migration/constraint/RLS tests through `@electric-sql/pglite` (`npm run db:test`, 15 tests).
* **Not executed:** Supabase CLI local stack (`supabase db reset`, `supabase test db`) because Supabase CLI and Docker are not installed on this host. pgTAP definitions are present in `supabase/tests/database/001_schema_and_security.test.sql`.
* **Not connected:** no remote Supabase project, no production credentials, no Storage bucket provisioning in Phase 3.

### 6.6 Known Limitations

* Cross-table academic consistency (for example, a department belonging to the same institution as a subject, or semester 1/2 mapping to Year 1) is left to server-side validation; it is not enforced by database triggers.
* RLS policy design for direct browser access is intentionally not implemented. Any future direct Supabase access needs a separately designed and tested Firebase-to-Supabase trust bridge.
* Supabase Storage buckets, signed URLs, and application repositories belong to later phases.
* Transactional seed reference settings (for example, `entitlement_duration_policy` and `payment_mode`) are intentionally not inserted until Phase 14 decisions are finalized.

### 6.7 Phase 5 Academic Catalog Notes (No Migration Changes)

Phase 5 inspected and used the existing ten academic master tables without modifying Phase 3 migrations, seed data, constraints or RLS:

* **Actual hierarchy:** `institutions` → `departments` (by `institution_id`); `academic_programs` belongs to an institution; `regulations` references both institution and `academic_program_id`; `academic_years` belongs to a programme; `semesters` belongs to an academic year; `subjects` references institution and owning department; `subject_offerings` joins department, programme, regulation, academic year, semester and subject; `syllabus_units` belongs to an offering; `topics` belongs to a syllabus unit. This is not a strict tree because subject offerings combine several independent references.
* **Status support in the schema:** `is_active` exists on `institutions`, `departments`, `academic_programs`, `regulations`, `subjects` and `subject_offerings`. `academic_years`, `semesters`, `syllabus_units` and `topics` have no status column, so Phase 5 does not expose activation for them.
* **Fields not present:** `subjects` has no description column; no academic master table has `updated_at`; only `institutions` has `created_at`. Phase 5 did not invent these columns.
* **Application-enforced invariants:** PostgreSQL enforces row FKs, unique keys and basic checks (`year_number` 1–4, `semester_number` 1–8, positive ordering/credits, non-blank institution code/name). Cross-table rules are enforced server-side: same-institution relationships, regulation belonging to its programme, year number within programme duration, semester number matching its year (Year 1 → 1–2, Year 2 → 3–4, Year 3 → 5–6, Year 4 → 7–8), and compatible offering combinations. Updates revalidate merged values.
* **Audit logging:** Phase 5 appends records to the existing `audit_logs` table; the append-only trigger remains active. No transactional SQL function was added. Each catalog mutation writes one entity row and then one audit row; a separate migration would be needed if a future phase requires a single database transaction across both writes.
* **Residual limitation:** academic master tables still use `ON DELETE RESTRICT`; Phase 5 intentionally provides no delete endpoint, so referenced hierarchy records cannot be silently removed.
