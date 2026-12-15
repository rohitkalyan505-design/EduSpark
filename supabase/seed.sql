-- ============================================================================
-- EduSpark seed data
-- ============================================================================
-- Only system reference data is seeded here. No CMR Engineering College
-- institution, department, regulation, subject, exam schedule, question or
-- user data is created. CMR academic data must be supplied by stakeholders.
-- ============================================================================

INSERT INTO public.roles (code, name, description)
VALUES
  ('student', 'Student', 'Accesses published library content, assessments, early-support and study planner.'),
  ('faculty', 'Faculty', 'Authors content for assigned subject offerings and submits it for administrator review.'),
  ('admin', 'Administrator', 'Manages users, academic master data, approvals, payments, settings and audit records.')
ON CONFLICT (code) DO NOTHING;
