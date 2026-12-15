-- ============================================================================
-- EduSpark Phase 3 — Migration 00400: Examination Library
-- ============================================================================
-- Contains the 11 approved Examination Library tables plus two Phase 3
-- support tables:
--   * important_question_set_items — ordered, FK-backed question membership.
--   * resource_access_logs — high-volume student view/download history.
-- Provenance (source_origin) and approval state are preserved on all content.
-- ============================================================================

CREATE TABLE public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  syllabus_unit_id UUID
    REFERENCES public.syllabus_units(id) ON DELETE SET NULL ON UPDATE CASCADE,
  topic_id UUID
    REFERENCES public.topics(id) ON DELETE SET NULL ON UPDATE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL
    CHECK (resource_type IN ('question_paper', 'notes', 'important_questions', 'answer_key', 'diagram')),
  source_origin TEXT NOT NULL
    CHECK (source_origin IN ('official_paper', 'faculty_provided', 'independent_practice')),
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  created_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  approved_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT resources_approved_requires_approver
    CHECK (publication_status <> 'approved' OR (approved_by IS NOT NULL AND published_at IS NOT NULL))
);

CREATE TABLE public.resource_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL
    REFERENCES public.resources(id) ON DELETE CASCADE ON UPDATE CASCADE,
  bucket_name TEXT NOT NULL DEFAULT 'academic-resources',
  storage_path TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  checksum_sha256 TEXT,
  uploaded_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.question_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL UNIQUE
    REFERENCES public.resources(id) ON DELETE CASCADE ON UPDATE CASCADE,
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  exam_year INTEGER NOT NULL CHECK (exam_year BETWEEN 1900 AND 2200),
  exam_month INTEGER CHECK (exam_month BETWEEN 1 AND 12),
  exam_type TEXT NOT NULL DEFAULT 'unknown'
    CHECK (exam_type IN ('mid_1', 'mid_2', 'semester_end', 'supplementary', 'unknown')),
  paper_code TEXT
);

CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  syllabus_unit_id UUID
    REFERENCES public.syllabus_units(id) ON DELETE SET NULL ON UPDATE CASCADE,
  question_paper_id UUID
    REFERENCES public.question_papers(id) ON DELETE SET NULL ON UPDATE CASCADE,
  question_type TEXT NOT NULL
    CHECK (question_type IN ('mcq', 'short_answer', 'long_answer', 'numerical')),
  source_origin TEXT NOT NULL
    CHECK (source_origin IN ('official_paper', 'faculty_provided', 'independent_practice')),
  difficulty_level TEXT
    CHECK (difficulty_level IS NULL OR difficulty_level IN ('easy', 'medium', 'hard')),
  prompt_text TEXT NOT NULL,
  marks NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (marks >= 0),
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  created_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  approved_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT questions_approved_requires_approver
    CHECK (publication_status <> 'approved' OR approved_by IS NOT NULL)
);

CREATE TABLE public.question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  option_label TEXT NOT NULL CHECK (option_label IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  UNIQUE (question_id, option_label)
);

CREATE TABLE public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  answer_text TEXT NOT NULL,
  step_by_step_explanation TEXT,
  supporting_resource_id UUID
    REFERENCES public.resources(id) ON DELETE SET NULL ON UPDATE CASCADE,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  created_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  reviewed_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT answers_approved_requires_reviewer
    CHECK (publication_status <> 'approved' OR reviewed_by IS NOT NULL)
);

CREATE TABLE public.question_topic_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  topic_id UUID NOT NULL
    REFERENCES public.topics(id) ON DELETE CASCADE ON UPDATE CASCADE,
  weight NUMERIC(5, 2) NOT NULL DEFAULT 1.00 CHECK (weight > 0),
  UNIQUE (question_id, topic_id)
);

CREATE TABLE public.important_question_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL UNIQUE
    REFERENCES public.resources(id) ON DELETE CASCADE ON UPDATE CASCADE,
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  syllabus_unit_id UUID
    REFERENCES public.syllabus_units(id) ON DELETE SET NULL ON UPDATE CASCADE,
  classification TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.important_question_set_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  set_id UUID NOT NULL
    REFERENCES public.important_question_sets(id) ON DELETE CASCADE ON UPDATE CASCADE,
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (set_id, question_id),
  UNIQUE (set_id, position)
);

CREATE TABLE public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  resource_id UUID
    REFERENCES public.resources(id) ON DELETE CASCADE ON UPDATE CASCADE,
  question_id UUID
    REFERENCES public.questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT bookmarks_exactly_one_target
    CHECK ((resource_id IS NOT NULL) <> (question_id IS NOT NULL))
);

CREATE TABLE public.content_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL
    CHECK (entity_type IN ('resource', 'question', 'answer', 'assessment')),
  entity_id UUID NOT NULL,
  submitted_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  reviewer_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  decision TEXT NOT NULL DEFAULT 'pending'
    CHECK (decision IN ('pending', 'approved', 'changes_requested', 'rejected')),
  comments TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.content_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL
    CHECK (entity_type IN ('resource', 'question', 'answer', 'assessment')),
  entity_id UUID NOT NULL,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  snapshot_payload JSONB NOT NULL,
  change_summary TEXT,
  created_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entity_type, entity_id, version_number)
);

CREATE TABLE public.resource_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  resource_id UUID NOT NULL
    REFERENCES public.resources(id) ON DELETE CASCADE ON UPDATE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('view', 'download')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for provenance, moderation, search and student activity.
CREATE INDEX resources_subject_offering_type_status_idx
  ON public.resources (subject_offering_id, resource_type, publication_status);
CREATE INDEX resources_syllabus_unit_id_idx ON public.resources (syllabus_unit_id);
CREATE INDEX resources_topic_id_idx ON public.resources (topic_id);
CREATE INDEX resources_created_by_idx ON public.resources (created_by);
CREATE INDEX resources_approved_by_idx ON public.resources (approved_by);
CREATE INDEX resources_title_trgm_idx
  ON public.resources USING GIN (title gin_trgm_ops);

CREATE INDEX resource_files_resource_id_idx ON public.resource_files (resource_id);
CREATE INDEX resource_files_uploaded_by_idx ON public.resource_files (uploaded_by);

CREATE INDEX question_papers_subject_offering_year_type_idx
  ON public.question_papers (subject_offering_id, exam_year, exam_type);

CREATE INDEX questions_subject_offering_status_origin_idx
  ON public.questions (subject_offering_id, publication_status, source_origin);
CREATE INDEX questions_syllabus_unit_id_idx ON public.questions (syllabus_unit_id);
CREATE INDEX questions_question_paper_id_idx ON public.questions (question_paper_id);
CREATE INDEX questions_created_by_idx ON public.questions (created_by);
CREATE INDEX questions_approved_by_idx ON public.questions (approved_by);
CREATE INDEX questions_prompt_text_trgm_idx
  ON public.questions USING GIN (prompt_text gin_trgm_ops);

CREATE INDEX answers_question_id_idx ON public.answers (question_id);
CREATE INDEX answers_supporting_resource_id_idx ON public.answers (supporting_resource_id);
CREATE INDEX answers_created_by_idx ON public.answers (created_by);

CREATE INDEX question_topic_mappings_topic_id_question_id_idx
  ON public.question_topic_mappings (topic_id, question_id);

CREATE INDEX important_question_sets_subject_offering_id_idx
  ON public.important_question_sets (subject_offering_id);
CREATE INDEX important_question_sets_syllabus_unit_id_idx
  ON public.important_question_sets (syllabus_unit_id);
CREATE INDEX important_question_set_items_question_id_idx
  ON public.important_question_set_items (question_id);

CREATE UNIQUE INDEX bookmarks_profile_resource_unique_idx
  ON public.bookmarks (profile_id, resource_id)
  WHERE resource_id IS NOT NULL;
CREATE UNIQUE INDEX bookmarks_profile_question_unique_idx
  ON public.bookmarks (profile_id, question_id)
  WHERE question_id IS NOT NULL;
CREATE INDEX bookmarks_profile_created_at_idx
  ON public.bookmarks (profile_id, created_at DESC);

CREATE INDEX content_reviews_entity_idx
  ON public.content_reviews (entity_type, entity_id);
CREATE INDEX content_reviews_reviewer_decision_idx
  ON public.content_reviews (reviewer_id, decision);
CREATE INDEX content_reviews_submitted_by_idx
  ON public.content_reviews (submitted_by);

CREATE INDEX content_versions_created_by_idx
  ON public.content_versions (created_by);

CREATE INDEX resource_access_logs_profile_created_at_idx
  ON public.resource_access_logs (profile_id, created_at DESC);
CREATE INDEX resource_access_logs_resource_created_at_idx
  ON public.resource_access_logs (resource_id, created_at DESC);
