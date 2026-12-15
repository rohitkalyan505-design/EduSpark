-- ============================================================================
-- EduSpark Phase 3 — Migration 00600: Study Planner (6 tables)
-- ============================================================================
-- Domain 5 of the approved 47-table schema. Official college examination
-- dates (schedule_source = 'official_admin') and personal student dates
-- (schedule_source = 'student_personal') stay in one table with strict
-- ownership separation enforced by a CHECK constraint.
-- ============================================================================

CREATE TABLE public.study_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_profile_id UUID NOT NULL
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  title TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  generation_mode TEXT NOT NULL DEFAULT 'rule_based'
    CHECK (generation_mode IN ('rule_based', 'manual')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT study_plans_dates_ordered CHECK (end_date >= start_date)
);

CREATE TABLE public.study_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id UUID NOT NULL
    REFERENCES public.study_plans(id) ON DELETE CASCADE ON UPDATE CASCADE,
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  topic_id UUID
    REFERENCES public.topics(id) ON DELETE SET NULL ON UPDATE CASCADE,
  priority_rank INTEGER NOT NULL CHECK (priority_rank > 0),
  target_minutes INTEGER NOT NULL CHECK (target_minutes > 0)
);

CREATE TABLE public.study_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id UUID NOT NULL
    REFERENCES public.study_plans(id) ON DELETE CASCADE ON UPDATE CASCADE,
  study_plan_item_id UUID
    REFERENCES public.study_plan_items(id) ON DELETE SET NULL ON UPDATE CASCADE,
  topic_id UUID
    REFERENCES public.topics(id) ON DELETE SET NULL ON UPDATE CASCADE,
  title TEXT NOT NULL,
  task_type TEXT NOT NULL
    CHECK (task_type IN ('study', 'revision', 'practice', 'mock', 'break')),
  scheduled_date DATE NOT NULL,
  planned_minutes INTEGER NOT NULL CHECK (planned_minutes > 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'rescheduled', 'skipped')),
  reschedule_count INTEGER NOT NULL DEFAULT 0 CHECK (reschedule_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_profile_id UUID NOT NULL
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  study_task_id UUID
    REFERENCES public.study_tasks(id) ON DELETE SET NULL ON UPDATE CASCADE,
  topic_id UUID
    REFERENCES public.topics(id) ON DELETE SET NULL ON UPDATE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  actual_minutes INTEGER CHECK (actual_minutes IS NULL OR actual_minutes >= 0),
  notes TEXT,
  CONSTRAINT study_sessions_ended_after_start
    CHECK (ended_at IS NULL OR ended_at >= started_at)
);

CREATE TABLE public.exam_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_source TEXT NOT NULL
    CHECK (schedule_source IN ('official_admin', 'student_personal')),
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  regulation_id UUID
    REFERENCES public.regulations(id) ON DELETE SET NULL ON UPDATE CASCADE,
  semester_id UUID
    REFERENCES public.semesters(id) ON DELETE SET NULL ON UPDATE CASCADE,
  subject_offering_id UUID
    REFERENCES public.subject_offerings(id) ON DELETE SET NULL ON UPDATE CASCADE,
  student_profile_id UUID
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  exam_title TEXT NOT NULL,
  exam_date DATE NOT NULL,
  exam_type TEXT,
  created_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT exam_schedules_source_ownership CHECK (
    (schedule_source = 'official_admin' AND student_profile_id IS NULL)
    OR (schedule_source = 'student_personal' AND student_profile_id IS NOT NULL)
  )
);

CREATE TABLE public.planner_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_profile_id UUID NOT NULL UNIQUE
    REFERENCES public.student_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  daily_study_hours_limit NUMERIC(4, 1) NOT NULL
    CHECK (daily_study_hours_limit > 0 AND daily_study_hours_limit <= 24),
  preferred_break_minutes INTEGER NOT NULL CHECK (preferred_break_minutes >= 0),
  max_sessions_per_day INTEGER NOT NULL
    CHECK (max_sessions_per_day > 0 AND max_sessions_per_day <= 24),
  weekly_target_hours NUMERIC(5, 1) NOT NULL CHECK (weekly_target_hours >= 0),
  preferred_days_mask SMALLINT NOT NULL CHECK (preferred_days_mask BETWEEN 0 AND 127),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX study_plans_student_status_idx
  ON public.study_plans (student_profile_id, status);
CREATE INDEX study_plan_items_study_plan_id_idx
  ON public.study_plan_items (study_plan_id);
CREATE INDEX study_plan_items_subject_offering_id_idx
  ON public.study_plan_items (subject_offering_id);
CREATE INDEX study_plan_items_topic_id_idx
  ON public.study_plan_items (topic_id);
CREATE INDEX study_tasks_plan_date_status_idx
  ON public.study_tasks (study_plan_id, scheduled_date, status);
CREATE INDEX study_tasks_study_plan_item_id_idx
  ON public.study_tasks (study_plan_item_id);
CREATE INDEX study_tasks_topic_id_idx ON public.study_tasks (topic_id);
CREATE INDEX study_sessions_student_started_at_idx
  ON public.study_sessions (student_profile_id, started_at DESC);
CREATE INDEX study_sessions_study_task_id_idx
  ON public.study_sessions (study_task_id);
CREATE INDEX study_sessions_topic_id_idx ON public.study_sessions (topic_id);
CREATE INDEX exam_schedules_source_date_idx
  ON public.exam_schedules (schedule_source, exam_date);
CREATE INDEX exam_schedules_institution_id_idx
  ON public.exam_schedules (institution_id);
CREATE INDEX exam_schedules_regulation_id_idx
  ON public.exam_schedules (regulation_id);
CREATE INDEX exam_schedules_semester_id_idx
  ON public.exam_schedules (semester_id);
CREATE INDEX exam_schedules_subject_offering_id_idx
  ON public.exam_schedules (subject_offering_id);
CREATE INDEX exam_schedules_student_profile_date_idx
  ON public.exam_schedules (student_profile_id, exam_date);

DROP TRIGGER IF EXISTS planner_preferences_set_updated_at ON public.planner_preferences;
CREATE TRIGGER planner_preferences_set_updated_at
  BEFORE UPDATE ON public.planner_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
