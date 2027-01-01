-- ============================================================================
-- EduSpark Additive Migration 00900: Allow nullable student regulation_id
-- ============================================================================
-- Allows students to complete academic onboarding when official college
-- regulations have not yet been configured by an administrator, while still
-- enforcing the foreign-key reference to public.regulations(id) whenever a
-- regulation is selected.
-- ============================================================================

ALTER TABLE public.student_profiles
  ALTER COLUMN regulation_id DROP NOT NULL;
