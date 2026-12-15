-- ============================================================================
-- EduSpark Phase 3 — Migration 00500: Assessment and Early-Support (6 tables)
-- ============================================================================
-- Domain 4 of the approved 47-table schema. Scores, attempts and topic
-- mastery are student-private records. No answer-leakage policy is defined
-- in the database; server-side policies must hide is_correct before submit.
-- ============================================================================

CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  topic_id UUID
    REFERENCES public.topics(id) ON DELETE SET NULL ON UPDATE CASCADE,
  title TEXT NOT NULL,
  assessment_type TEXT NOT NULL
    CHECK (assessment_type IN ('topic_practice', 'mock_exam', 'reassessment')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  total_marks NUMERIC(6, 2) NOT NULL CHECK (total_marks >= 0),
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  created_by UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  approved_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT assessments_approved_requires_approver
    CHECK (publication_status <> 'approved' OR approved_by IS NOT NULL)
);

CREATE TABLE public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL
    REFERENCES public.assessments(id) ON DELETE CASCADE ON UPDATE CASCADE,
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  question_order INTEGER NOT NULL CHECK (question_order > 0),
  marks_override NUMERIC(5, 2) CHECK (marks_override IS NULL OR marks_override >= 0),
  UNIQUE (assessment_id, question_id),
  UNIQUE (assessment_id, question_order)
);

CREATE TABLE public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL
    REFERENCES public.assessments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  student_profile_id UUID NOT NULL
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'submitted', 'abandoned')),
  score NUMERIC(6, 2) CHECK (score IS NULL OR score >= 0),
  max_score NUMERIC(6, 2) CHECK (max_score IS NULL OR max_score >= 0),
  accuracy_pct NUMERIC(5, 2) CHECK (accuracy_pct IS NULL OR accuracy_pct BETWEEN 0 AND 100),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  CONSTRAINT assessment_attempts_submitted_after_start
    CHECK (submitted_at IS NULL OR submitted_at >= started_at),
  CONSTRAINT assessment_attempts_submitted_requires_timestamp
    CHECK (status <> 'submitted' OR submitted_at IS NOT NULL)
);

CREATE TABLE public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL
    REFERENCES public.assessment_attempts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  question_id UUID NOT NULL
    REFERENCES public.questions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  selected_option_id UUID
    REFERENCES public.question_options(id) ON DELETE SET NULL ON UPDATE CASCADE,
  text_response TEXT,
  is_correct BOOLEAN,
  marks_awarded NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (marks_awarded >= 0),
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE TABLE public.topic_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_profile_id UUID NOT NULL
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  topic_id UUID NOT NULL
    REFERENCES public.topics(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  total_questions INTEGER NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  accuracy_pct NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (accuracy_pct BETWEEN 0 AND 100),
  previous_accuracy_pct NUMERIC(5, 2)
    CHECK (previous_accuracy_pct IS NULL OR previous_accuracy_pct BETWEEN 0 AND 100),
  repeated_mistake_count INTEGER NOT NULL DEFAULT 0 CHECK (repeated_mistake_count >= 0),
  mastery_status TEXT NOT NULL DEFAULT 'needs_practice'
    CHECK (mastery_status IN ('needs_practice', 'revise_reassess', 'on_track')),
  last_assessed_at TIMESTAMPTZ,
  UNIQUE (student_profile_id, topic_id)
);

CREATE TABLE public.learning_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_profile_id UUID NOT NULL
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  topic_id UUID NOT NULL
    REFERENCES public.topics(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  priority_score NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (priority_score >= 0),
  recommendation_type TEXT NOT NULL
    CHECK (recommendation_type IN ('practice_again', 'review_notes', 'reassess')),
  rationale_text TEXT,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX assessments_subject_offering_status_idx
  ON public.assessments (subject_offering_id, publication_status);
CREATE INDEX assessments_topic_id_idx ON public.assessments (topic_id);
CREATE INDEX assessments_created_by_idx ON public.assessments (created_by);

CREATE INDEX assessment_questions_question_id_idx
  ON public.assessment_questions (question_id);

CREATE INDEX assessment_attempts_student_submitted_at_idx
  ON public.assessment_attempts (student_profile_id, submitted_at DESC);
CREATE INDEX assessment_attempts_assessment_id_idx
  ON public.assessment_attempts (assessment_id);

CREATE INDEX attempt_answers_question_id_idx ON public.attempt_answers (question_id);
CREATE INDEX attempt_answers_selected_option_id_idx
  ON public.attempt_answers (selected_option_id);

CREATE INDEX topic_performance_student_mastery_idx
  ON public.topic_performance (student_profile_id, mastery_status);
CREATE INDEX topic_performance_topic_id_idx ON public.topic_performance (topic_id);

CREATE INDEX learning_recommendations_student_resolved_priority_idx
  ON public.learning_recommendations (student_profile_id, is_resolved, priority_score DESC);
CREATE INDEX learning_recommendations_topic_id_idx
  ON public.learning_recommendations (topic_id);
