-- ============================================================================
-- EduSpark — Migration 01000: Expand Academic Resource Categories & Metadata
-- ============================================================================
-- Additive migration preserving all 49 tables and existing rows.
-- Adds the additional requested academic resource categories and optional
-- academic-year / source-reference metadata columns on public.resources.
-- ============================================================================

ALTER TABLE public.resources
  DROP CONSTRAINT IF EXISTS resources_resource_type_check;

ALTER TABLE public.resources
  ADD CONSTRAINT resources_resource_type_check
  CHECK (
    resource_type IN (
      'question_paper',
      'important_questions',
      'short_answer_questions',
      'long_answer_questions',
      'notes',
      'unit_study_material',
      'syllabus',
      'answer_key',
      'assignment',
      'reference_material',
      'diagram',
      'other'
    )
  );

ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS academic_year_label TEXT,
  ADD COLUMN IF NOT EXISTS source_reference TEXT;
