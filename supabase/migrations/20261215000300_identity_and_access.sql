-- ============================================================================
-- EduSpark Phase 3 — Migration 00300: Identity and Access (8 tables)
-- ============================================================================
-- Domain 1 of the approved 47-table schema. Firebase UIDs are stored as
-- external text references. There is no foreign key to auth.users because
-- EduSpark uses Firebase Authentication, not Supabase Auth.
-- ============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (account_status IN ('active', 'pending', 'suspended', 'deleted_requested', 'deleted')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT profiles_firebase_uid_not_blank CHECK (length(btrim(firebase_uid)) > 0)
);

-- Small reference table. The three rows are inserted by supabase/seed.sql.
CREATE TABLE public.roles (
  id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('student', 'faculty', 'admin')),
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  role_id SMALLINT NOT NULL
    REFERENCES public.roles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  assigned_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (profile_id, role_id)
);

CREATE TABLE public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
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
  roll_number TEXT,
  consent_accepted_at TIMESTAMPTZ
);

CREATE TABLE public.faculty_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  primary_department_id UUID NOT NULL
    REFERENCES public.departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  designation TEXT,
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected', 'suspended')),
  approved_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  approved_at TIMESTAMPTZ,
  CONSTRAINT faculty_profiles_approved_requires_reviewer
    CHECK (approval_status <> 'approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);

CREATE TABLE public.faculty_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  institution_id UUID NOT NULL
    REFERENCES public.institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  department_id UUID NOT NULL
    REFERENCES public.departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  designation TEXT,
  notes TEXT,
  request_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (request_status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  CONSTRAINT faculty_requests_reviewed_requires_reviewer
    CHECK (request_status = 'pending' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);

CREATE TABLE public.faculty_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_profile_id UUID NOT NULL
    REFERENCES public.faculty_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  subject_offering_id UUID NOT NULL
    REFERENCES public.subject_offerings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  student_group_scope TEXT,
  can_view_student_progress BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (faculty_profile_id, subject_offering_id)
);

CREATE TABLE public.account_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  previous_status TEXT
    CHECK (previous_status IS NULL OR previous_status IN ('active', 'pending', 'suspended', 'deleted_requested', 'deleted')),
  new_status TEXT NOT NULL
    CHECK (new_status IN ('active', 'pending', 'suspended', 'deleted_requested', 'deleted')),
  reason TEXT,
  changed_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX user_roles_profile_id_is_active_idx
  ON public.user_roles (profile_id, is_active);
CREATE INDEX user_roles_role_id_idx
  ON public.user_roles (role_id);
CREATE INDEX student_profiles_department_regulation_semester_idx
  ON public.student_profiles (department_id, regulation_id, semester_id);
CREATE INDEX student_profiles_institution_id_idx
  ON public.student_profiles (institution_id);
CREATE INDEX student_profiles_academic_program_id_idx
  ON public.student_profiles (academic_program_id);
CREATE INDEX student_profiles_regulation_id_idx
  ON public.student_profiles (regulation_id);
CREATE INDEX student_profiles_academic_year_id_idx
  ON public.student_profiles (academic_year_id);
CREATE INDEX student_profiles_semester_id_idx
  ON public.student_profiles (semester_id);
CREATE INDEX faculty_profiles_institution_id_idx
  ON public.faculty_profiles (institution_id);
CREATE INDEX faculty_profiles_primary_department_id_idx
  ON public.faculty_profiles (primary_department_id);
CREATE INDEX faculty_requests_institution_id_idx
  ON public.faculty_requests (institution_id);
CREATE INDEX faculty_requests_department_id_idx
  ON public.faculty_requests (department_id);
CREATE INDEX faculty_requests_request_status_idx
  ON public.faculty_requests (request_status);
CREATE INDEX faculty_assignments_subject_offering_id_idx
  ON public.faculty_assignments (subject_offering_id);
CREATE INDEX account_status_history_profile_id_created_at_idx
  ON public.account_status_history (profile_id, created_at DESC);

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
