-- ============================================================================
-- EduSpark Phase 3 — Migration 00200: Academic Master (10 tables)
-- ============================================================================
-- Domain 2 of the approved 47-table schema. No institution, department,
-- regulation, subject or other CMR academic catalog rows are seeded here.
-- ============================================================================

CREATE TABLE public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT institutions_code_not_blank CHECK (length(btrim(code)) > 0),
  CONSTRAINT institutions_name_not_blank CHECK (length(btrim(name)) > 0)
);

CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (institution_id, code)
);

CREATE TABLE public.academic_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  duration_years INTEGER NOT NULL CHECK (duration_years > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (institution_id, code)
);

CREATE TABLE public.regulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  academic_program_id UUID NOT NULL
    REFERENCES public.academic_programs(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  effective_from_year INTEGER NOT NULL CHECK (effective_from_year > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (institution_id, academic_program_id, code)
);

CREATE TABLE public.academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_program_id UUID NOT NULL
    REFERENCES public.academic_programs(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  year_number INTEGER NOT NULL CHECK (year_number BETWEEN 1 AND 4),
  label TEXT NOT NULL,
  UNIQUE (academic_program_id, year_number)
);

CREATE TABLE public.semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL
    REFERENCES public.academic_years(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  semester_number INTEGER NOT NULL CHECK (semester_number BETWEEN 1 AND 8),
  label TEXT NOT NULL,
  UNIQUE (academic_year_id, semester_number)
);

CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  department_id UUID NOT NULL
    REFERENCES public.departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  subject_code TEXT NOT NULL,
  name TEXT NOT NULL,
  credits NUMERIC(4, 1) NOT NULL DEFAULT 0 CHECK (credits >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (institution_id, subject_code)
);

CREATE TABLE public.subject_offerings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID NOT NULL
    REFERENCES public.departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  academic_program_id UUID NOT NULL
    REFERENCES public.academic_programs(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  regulation_id UUID NOT NULL
    REFERENCES public.regulations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  academic_year_id UUID NOT NULL
    REFERENCES public.academic_years(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  semester_id UUID NOT NULL
    REFERENCES public.semesters(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  subject_id UUID NOT NULL
    REFERENCES public.subjects(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  is_elective BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (department_id, regulation_id, semester_id, subject_id)
);

CREATE TABLE public.syllabus_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  unit_number INTEGER NOT NULL CHECK (unit_number > 0),
  title TEXT NOT NULL,
  description TEXT,
  UNIQUE (subject_offering_id, unit_number)
);

CREATE TABLE public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  syllabus_unit_id UUID NOT NULL
    REFERENCES public.syllabus_units(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  topic_order INTEGER NOT NULL CHECK (topic_order > 0),
  title TEXT NOT NULL,
  summary TEXT,
  UNIQUE (syllabus_unit_id, topic_order)
);

-- Indexes for foreign keys and common academic navigation paths.
CREATE INDEX departments_institution_id_idx
  ON public.departments (institution_id);
CREATE INDEX academic_programs_institution_id_idx
  ON public.academic_programs (institution_id);
CREATE INDEX regulations_institution_id_idx
  ON public.regulations (institution_id);
CREATE INDEX regulations_academic_program_id_idx
  ON public.regulations (academic_program_id);
CREATE INDEX academic_years_academic_program_id_idx
  ON public.academic_years (academic_program_id);
CREATE INDEX semesters_academic_year_id_idx
  ON public.semesters (academic_year_id);
CREATE INDEX subjects_department_id_idx
  ON public.subjects (department_id);
CREATE INDEX subject_offerings_department_regulation_semester_idx
  ON public.subject_offerings (department_id, regulation_id, semester_id);
CREATE INDEX subject_offerings_academic_program_id_idx
  ON public.subject_offerings (academic_program_id);
CREATE INDEX subject_offerings_regulation_id_idx
  ON public.subject_offerings (regulation_id);
CREATE INDEX subject_offerings_academic_year_id_idx
  ON public.subject_offerings (academic_year_id);
CREATE INDEX subject_offerings_semester_id_idx
  ON public.subject_offerings (semester_id);
CREATE INDEX subject_offerings_subject_id_idx
  ON public.subject_offerings (subject_id);
CREATE INDEX syllabus_units_subject_offering_id_idx
  ON public.syllabus_units (subject_offering_id);
CREATE INDEX topics_syllabus_unit_id_idx
  ON public.topics (syllabus_unit_id);
