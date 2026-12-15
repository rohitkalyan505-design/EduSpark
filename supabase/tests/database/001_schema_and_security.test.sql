-- ============================================================================
-- EduSpark Phase 3 — pgTAP database tests for `supabase test db`
-- ============================================================================
-- Run with a local Supabase stack (requires Docker): `supabase test db`.
-- These tests check the applied schema, constraints, indexes, RLS state and
-- privilege posture. They do not replace application-level policy tests.
-- ============================================================================

BEGIN;

SELECT no_plan();

-- 1. Table inventory ---------------------------------------------------------
SELECT is(
  (
    SELECT array_agg(tablename::text ORDER BY tablename)
    FROM pg_tables
    WHERE schemaname = 'public'
  ),
  ARRAY[
    'academic_programs', 'academic_years', 'access_entitlements',
    'account_status_history', 'answers', 'assessment_attempts',
    'assessment_questions', 'assessments', 'attempt_answers', 'audit_logs',
    'bookmarks', 'content_reviews', 'content_versions', 'departments',
    'exam_schedules', 'faculty_assignments', 'faculty_profiles',
    'faculty_requests', 'important_question_set_items',
    'important_question_sets', 'institutions', 'learning_recommendations',
    'notifications', 'payments', 'planner_preferences', 'profiles',
    'question_options', 'question_papers', 'question_topic_mappings',
    'questions', 'regulations', 'resource_access_logs', 'resource_files',
    'resources', 'roles', 'semesters', 'student_profiles',
    'study_plan_items', 'study_plans', 'study_sessions', 'study_tasks',
    'subject_offerings', 'subjects', 'support_requests', 'syllabus_units',
    'system_settings', 'topic_performance', 'topics', 'user_roles'
  ]::text[],
  'All 47 approved tables and 2 Phase 3 support tables exist'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles', 'roles', 'user_roles', 'student_profiles',
        'faculty_profiles', 'faculty_requests', 'faculty_assignments',
        'account_status_history',
        'institutions', 'departments', 'academic_programs', 'regulations',
        'academic_years', 'semesters', 'subjects', 'subject_offerings',
        'syllabus_units', 'topics',
        'resources', 'resource_files', 'question_papers', 'questions',
        'question_options', 'answers', 'question_topic_mappings',
        'important_question_sets', 'bookmarks', 'content_reviews',
        'content_versions',
        'assessments', 'assessment_questions', 'assessment_attempts',
        'attempt_answers', 'topic_performance', 'learning_recommendations',
        'study_plans', 'study_plan_items', 'study_tasks', 'study_sessions',
        'exam_schedules', 'planner_preferences',
        'notifications', 'payments', 'access_entitlements',
        'support_requests', 'audit_logs', 'system_settings'
      )
  ),
  47,
  'The 47 approved domain tables are present'
);

-- 2. Primary keys and foreign keys ------------------------------------------
SELECT is(
  (
    SELECT count(*)::int
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND EXISTS (
        SELECT 1 FROM pg_constraint p
        WHERE p.conrelid = c.oid AND p.contype = 'p'
      )
  ),
  49,
  'Every application table has a primary key'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.student_profiles'::regclass
      AND confrelid = 'public.regulations'::regclass
  ),
  'student_profiles.regulation_id references regulations'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.subject_offerings'::regclass
      AND confrelid = 'public.subjects'::regclass
  ),
  'subject_offerings.subject_id references subjects'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.faculty_assignments'::regclass
      AND confrelid = 'public.subject_offerings'::regclass
  ),
  'faculty_assignments.subject_offering_id references subject_offerings'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.resources'::regclass
      AND confrelid = 'public.subject_offerings'::regclass
  ),
  'resources.subject_offering_id references subject_offerings'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.question_papers'::regclass
      AND confrelid = 'public.resources'::regclass
  ),
  'question_papers.resource_id references resources'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.access_entitlements'::regclass
      AND confrelid = 'public.payments'::regclass
  ),
  'access_entitlements.payment_id references payments'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'public.important_question_set_items'::regclass
      AND confrelid = 'public.questions'::regclass
  ),
  'important_question_set_items.question_id references questions'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM pg_constraint
    WHERE contype = 'f'
      AND connamespace = 'public'::regnamespace
      AND confrelid = to_regclass('auth.users')
  ),
  0,
  'No foreign key references auth.users'
);

-- 3. Unique constraints and indexes ----------------------------------------
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'u'
      AND conrelid = 'public.subject_offerings'::regclass
      AND pg_get_constraintdef(oid) LIKE
        '%(department_id, regulation_id, semester_id, subject_id)%'
  ),
  'subject_offerings unique placement constraint exists'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'u'
      AND conrelid = 'public.question_papers'::regclass
      AND pg_get_constraintdef(oid) LIKE '%(resource_id)%'
  ),
  'question_papers.resource_id is unique'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM pg_constraint
    WHERE contype = 'u'
      AND conrelid = 'public.important_question_set_items'::regclass
      AND (
        pg_get_constraintdef(oid) LIKE '%(set_id, question_id)%'
        OR pg_get_constraintdef(oid) LIKE '%(set_id, position)%'
      )
  ),
  2,
  'important_question_set_items enforces unique question and unique position per set'
);

SELECT ok(
  to_regclass('public.resources_title_trgm_idx') IS NOT NULL,
  'resources trigram search index exists'
);

SELECT ok(
  to_regclass('public.questions_prompt_text_trgm_idx') IS NOT NULL,
  'questions trigram search index exists'
);

SELECT ok(
  to_regclass('public.exam_schedules_source_date_idx') IS NOT NULL,
  'exam_schedules source/date index exists'
);

SELECT ok(
  to_regclass('public.resource_access_logs_profile_created_at_idx') IS NOT NULL,
  'resource access history index exists'
);

SELECT ok(
  to_regclass('public.audit_logs_created_at_action_idx') IS NOT NULL,
  'audit log index exists'
);

-- 4. RLS and privileges ----------------------------------------------------
SELECT is(
  (
    SELECT count(*)::int
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity = TRUE
  ),
  49,
  'Row Level Security is enabled on all 49 application tables'
);

SELECT is(
  (SELECT count(*)::int FROM pg_policies WHERE schemaname = 'public'),
  0,
  'No permissive or other policies exist in the public schema'
);

SELECT ok(
  NOT has_table_privilege('anon', 'public.profiles', 'SELECT'),
  'anon has no SELECT privilege on profiles'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.profiles', 'SELECT'),
  'authenticated has no SELECT privilege on profiles'
);

SELECT ok(
  has_table_privilege('service_role', 'public.profiles', 'SELECT'),
  'service_role keeps server-side table access'
);

-- 5. Firebase UID and workflow structures ----------------------------------
SELECT is(
  (
    SELECT data_type::text
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'firebase_uid'
  ),
  'text',
  'profiles.firebase_uid is stored as external text identity'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'faculty_requests'
      AND column_name IN ('firebase_uid', 'request_status', 'reviewed_by')
  ),
  3,
  'Faculty request approval structure exists'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'content_reviews'
      AND column_name IN (
        'entity_type', 'entity_id', 'submitted_by', 'reviewer_id', 'decision'
      )
  ),
  5,
  'Content review and approval structure exists'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'c'
      AND conrelid = 'public.exam_schedules'::regclass
      AND pg_get_constraintdef(oid) LIKE '%schedule_source%'
      AND pg_get_constraintdef(oid) LIKE '%student_personal%'
  ),
  'exam_schedules separates official and personal ownership with a CHECK constraint'
);

SELECT is(
  (
    SELECT is_nullable::text
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'access_entitlements'
      AND column_name = 'expires_at'
  ),
  'YES',
  'access_entitlements.expires_at is nullable for configurable duration'
);

SELECT is(
  (
    SELECT data_type::text
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'access_entitlements'
      AND column_name = 'expires_at'
  ),
  'timestamp with time zone',
  'access_entitlements.expires_at uses timestamptz'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'c'
      AND conrelid = 'public.payments'::regclass
      AND pg_get_constraintdef(oid) LIKE '%amount_inr%59.00%'
  ),
  'payments enforces the fixed INR 59.00 price'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'important_question_set_items'
      AND column_name IN ('set_id', 'question_id', 'position')
  ),
  3,
  'Ordered important-question join columns exist'
);

-- 6. Triggers --------------------------------------------------------------
SELECT is(
  (
    SELECT count(*)::int
    FROM pg_trigger
    WHERE NOT tgisinternal
      AND tgname IN (
        'profiles_set_updated_at',
        'planner_preferences_set_updated_at',
        'access_entitlements_set_updated_at',
        'system_settings_set_updated_at',
        'audit_logs_prevent_update_delete'
      )
  ),
  5,
  'Expected updated_at and audit immutability triggers exist'
);

SELECT * FROM finish();

ROLLBACK;
