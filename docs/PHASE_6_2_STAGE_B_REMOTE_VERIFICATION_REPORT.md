# EduSpark — Phase 6.2 Stage B Remote Verification Report

**Report date:** December 18, 2026  
**Project:** EduSpark  
**Supabase project ref:** `dlyoaphuyclcxddigedj`  
**Branch:** `master`  
**Commit:** `0f5641203a06c71a0b46520b522395fd7b32ff89`  
**Scope:** Read-only verification only. No database writes, no administrator provisioning, no Phase 7 work.

## 1. Executive summary

Remote migration deployment was confirmed successful and the actual production database was inspected read-only through the authenticated Supabase CLI. All eight expected migrations are present in remote history, all 49 expected application tables exist with no missing or unexpected tables, RLS is enabled on all 49 tables, and the intended zero-policy configuration is confirmed. Application roles `anon` and `authenticated` have no privileges on application tables, sequences, or functions; `service_role` retains full intended access. The three seeded roles (`student`, `faculty`, `admin`) exist and are the only production data. All required local checks pass: `npm run db:validate` (10/10), `npm run db:test` (15/15), `npm run test` (18 files, 133/133), `npm run lint` (pass), and `npm run build` (pass, exit 0). No critical unresolved security issue was found in the application schema. Two non-blocking observations are recorded: a Supabase platform lint error in an internal extension function and an advisor warning that `pg_trgm` is installed in `public`, which matches the migration definition.

**Overall status:** PASS with non-blocking observations.

## 2. Deployment confirmation

- Target project ref: `dlyoaphuyclcxddigedj` (EduSpark, production). PASS
- Remote migration history command: `supabase migration list --remote=dlyoaphuyclcxddigedj`. PASS
- All eight migrations applied in filename order. PASS
- `supabase/seed.sql` applied; exactly three roles present. PASS
- No deployment errors reported by user; CLI reported `Finished supabase db push.` PASS
- Database password cleared from PowerShell session by user; not requested or stored here. PASS
- Remote verification performed with `supabase db query --remote=... --read-only` only. PASS

## 3. Migration history verification

| # | Migration version | Remote present | Order correct | Status |
|---|---|---|---|---|
| 1 | `20261215000100` | Yes | Yes | PASS |
| 2 | `20261215000200` | Yes | Yes | PASS |
| 3 | `20261215000300` | Yes | Yes | PASS |
| 4 | `20261215000400` | Yes | Yes | PASS |
| 5 | `20261215000500` | Yes | Yes | PASS |
| 6 | `20261215000600` | Yes | Yes | PASS |
| 7 | `20261215000700` | Yes | Yes | PASS |
| 8 | `20261215000800` | Yes | Yes | PASS |

- Missing migrations: 0. PASS
- Unexpected migrations: 0. PASS
- Duplicate or inconsistent history: none observed. PASS

## 4. Complete 49-table inventory

Remote `public` schema contains exactly 49 tables: 47 domain tables plus 2 support tables. Expected count 49, actual count 49, missing 0, extra 0. PASS

### Identity (8)
- `profiles`
- `roles`
- `user_roles`
- `student_profiles`
- `faculty_profiles`
- `faculty_requests`
- `faculty_assignments`
- `account_status_history`

### Academic (10)
- `institutions`
- `departments`
- `academic_programs`
- `regulations`
- `academic_years`
- `semesters`
- `subjects`
- `subject_offerings`
- `syllabus_units`
- `topics`

### Library (11)
- `resources`
- `resource_files`
- `question_papers`
- `questions`
- `question_options`
- `answers`
- `question_topic_mappings`
- `important_question_sets`
- `bookmarks`
- `content_reviews`
- `content_versions`

### Assessment (6)
- `assessments`
- `assessment_questions`
- `assessment_attempts`
- `attempt_answers`
- `topic_performance`
- `learning_recommendations`

### Planner (6)
- `study_plans`
- `study_plan_items`
- `study_tasks`
- `study_sessions`
- `exam_schedules`
- `planner_preferences`

### Platform (6)
- `notifications`
- `payments`
- `access_entitlements`
- `support_requests`
- `audit_logs`
- `system_settings`

### Support (2)
- `important_question_set_items`
- `resource_access_logs`

## 5. RLS verification

- Tables checked: 49. PASS
- Tables with RLS enabled: 49. PASS
- Tables without RLS: 0. PASS
- Total RLS policies: 0. PASS
- Permissive or unexpected policies: 0. PASS
- No migration weakened the deny-by-default model; `CREATE POLICY` / `ALTER POLICY` are absent from all migrations. PASS

## 6. Database privilege verification

Remote `has_table_privilege` results across all 49 application tables:

| Role | SELECT | INSERT | UPDATE | DELETE | TRUNCATE | REFERENCES | TRIGGER |
|---|---|---|---|---|---|---|---|
| `anon` | 0 tables | 0 | 0 | 0 | 0 | 0 | 0 |
| `authenticated` | 0 tables | 0 | 0 | 0 | 0 | 0 | 0 |
| `service_role` | 49 tables | 49 | 49 | 49 | 49 | 49 | 49 |

- `anon` application-table privileges: none. PASS
- `authenticated` application-table privileges: none. PASS
- `service_role` application-table privileges: full intended backend access. PASS
- `PUBLIC` application-table ACL entries: 0. PASS
- Sequences in `public`: 1; `anon` and `authenticated` have 0 usage/select; `service_role` has usage. PASS
- `PUBLIC` sequence ACL entries: 0. PASS
- Application functions in `public`: `set_updated_at`, `prevent_audit_log_mutation`. PASS
- `EXECUTE` on those functions: `anon` false, `authenticated` false, `service_role` true. PASS
- Function ACLs grant `EXECUTE` only to `postgres` and `service_role`, not `PUBLIC`. PASS
- Sequence and function privileges are consistent with the intended architecture. PASS

## 7. Indexes, constraints and foreign-key verification

Remote counts:
- Primary keys: 49 (one per table). PASS
- Foreign keys: 113. PASS
- Unique constraints: 31. PASS
- Check constraints: 95. PASS
- Indexes (including PK/unique indexes): 177. PASS
- Triggers: 5 (4 `set_updated_at` triggers + 1 audit-log protection trigger). PASS

Required named indexes verified present (16/16): PASS
- `resources_subject_offering_type_status_idx`
- `question_papers_subject_offering_year_type_idx`
- `questions_subject_offering_status_origin_idx`
- `question_topic_mappings_topic_id_question_id_idx`
- `assessment_attempts_student_submitted_at_idx`
- `topic_performance_student_mastery_idx`
- `study_tasks_plan_date_status_idx`
- `exam_schedules_source_date_idx`
- `notifications_recipient_read_created_idx`
- `payments_profile_status_idx`
- `access_entitlements_profile_status_idx`
- `audit_logs_created_at_action_idx`
- `resources_title_trgm_idx`
- `questions_prompt_text_trgm_idx`
- `resource_access_logs_profile_created_at_idx`
- `bookmarks_profile_resource_unique_idx`

Extensions installed:
- `pg_trgm` 1.6 (explicitly created by migration). PASS
- `pgcrypto` 1.3, `uuid-ossp` 1.1 (Supabase defaults). PASS
- `plpgsql` 1.0, `pg_stat_statements` 1.11, `supabase_vault` 0.3.2 (platform defaults). PASS

## 8. Functions and trigger verification

Application functions verified:
- `public.set_updated_at()` — owner `postgres`, execute granted to `postgres` and `service_role` only. PASS
- `public.prevent_audit_log_mutation()` — owner `postgres`, execute granted to `postgres` and `service_role` only. PASS
- Neither function is `SECURITY DEFINER`. PASS

Triggers verified:
- `profiles_set_updated_at` on `profiles`. PASS
- `planner_preferences_set_updated_at` on `planner_preferences`. PASS
- `access_entitlements_set_updated_at` on `access_entitlements`. PASS
- `system_settings_set_updated_at` on `system_settings`. PASS
- `audit_logs_prevent_update_delete` on `audit_logs`. PASS

## 9. Audit-log security verification

- `audit_logs` table exists with RLS enabled and zero policies. PASS
- `audit_logs_prevent_update_delete` trigger exists (BEFORE UPDATE OR DELETE). PASS
- `prevent_audit_log_mutation()` raises `audit_logs is append-only; ... is not allowed`. PASS
- Function is not `SECURITY DEFINER`. PASS
- Execute privilege restricted to `postgres` and `service_role`; `anon` and `authenticated` cannot execute. PASS
- No unintended privilege allows ordinary application roles to modify protected audit records. PASS
- Audit definitions match migration files. PASS
- No audit records inserted, updated, or deleted during verification. PASS

## 10. Seeded role verification

- `roles` row count: 3. PASS
- `student` — present, name `Student`. PASS
- `faculty` — present, name `Faculty`. PASS
- `admin` — present, name `Administrator`. PASS
- Duplicate role records: none (unique `code`). PASS
- Identifiers and names match application code and migration seed. PASS
- No administrator user, Firebase account, student, faculty, or academic master data created. PASS
- All other 48 tables contain 0 rows. PASS

## 11. Database integrity verification

- Foreign-key consistency: no orphaned production data (only seeded roles exist). PASS
- Required unique constraints present (31). PASS
- Required reference relationships present (113 foreign keys). PASS
- No missing required schema objects. PASS
- No unexpected production data. PASS
- Migration consistency confirmed (8/8 applied in order). PASS
- No production records modified during verification. PASS

## 12. Local automated test results

| Command | Result | Details |
|---|---|---|
| `npm run db:validate` | PASS | 1 test file, 10 tests passed, 0 failed |
| `npm run db:test` | PASS | 1 test file, 15 tests passed, 0 failed |
| `npm run test` | PASS | 18 test files, 133 tests passed, 0 failed |
| `npm run lint` | PASS | no lint errors |
| `npm run build` | PASS | exit 0; 63 routes compiled |

## 13. Build and lint results

- Lint: PASS (no errors). PASS
- Build: PASS (exit code 0). PASS
- Route count: 63 routes. PASS
- No application code was modified to make tests pass. PASS

## 14. Environment and secret security audit

- `.env.local` remains Git-ignored (`.env*` with `!.env.example` exception). PASS
- Only `.env.example` is tracked; no real `.env.local`. PASS
- No secrets present in tracked files; only placeholder values in `.env.example`, `docs/ENVIRONMENT_SETUP.md`, and `docs/DEPLOYMENT_GUIDE.md`. PASS
- No Firebase Admin private key, Supabase service-role key, or credential files tracked. PASS
- Firebase Admin private key remains server-side. PASS
- Supabase service-role key remains server-side. PASS
- Client components do not import privileged server-side database clients; `adminClient` is used only under `src/server/`. PASS
- No accidental changes weakened authentication or authorization. PASS

## 15. Git status

- Current branch: `master`. PASS
- Current commit: `0f5641203a06c71a0b46520b522395fd7b32ff89` (`chore: prepare EduSpark Firebase and Supabase infrastructure setup`). PASS
- Modified tracked file: `supabase/config.toml` (intentional earlier change: `[inbucket]` renamed to `[local_smtp]`, `enabled = false` preserved). PASS
- Untracked: `supabase/.temp/` (confirmed generated CLI metadata only: `linked-project.json`, `cli-latest`; not part of intended source changes). Confirmed generated; safe to delete or gitignore; left untouched.
- No commit was created automatically. PASS
- No user changes were discarded. PASS

## 16. Issues, limitations and recommendations

1. `supabase db lint --remote` reports one error in Supabase's platform-managed function `extensions.apply_pg_net_grants` (owner `supabase_admin`): `function extensions.grant_pg_net_api_access(name, regprocedure[]) does not exist`. The function exits early when `pg_net` is not installed, so it does not execute at runtime; the finding is a static linter result in platform code. `pg_net` is not installed in this project. This is not an application migration or schema issue. Status: confirmed Supabase-managed infrastructure; no action taken. Recommendation: ignore unless Supabase support advises otherwise.
2. `supabase db advisors --remote` warns `pg_trgm` is installed in the `public` schema. This matches migration `20261215000100_extensions_and_helpers.sql` (`CREATE EXTENSION IF NOT EXISTS pg_trgm;` with no schema clause) and the two GIN indexes `resources_title_trgm_idx` and `questions_prompt_text_trgm_idx` (`gin_trgm_ops`). `postgres` has `search_path=public, extensions`; `service_role` has no search_path override. Application code does not call trigram operators directly. Moving it later would require `ALTER EXTENSION pg_trgm SET SCHEMA extensions`, schema-qualified operator classes in any future index rebuild, and a search_path update for `service_role`; existing indexes would keep working because they store operator OIDs. Status: PASS (matches migration). Recommendation: acceptable now; consider a future hardening migration only if Supabase advises or a security review requires it. Do not change now.
3. Untracked `supabase/.temp/` contains only generated CLI metadata (`linked-project.json`, `cli-latest`); no credentials or source files. It is safe to delete or add to `.gitignore`, but it was left untouched to avoid discarding environment state. Recommendation: add `supabase/.temp/` to `.gitignore` or delete after verification.
4. Remote verification used the authenticated Supabase CLI in read-only mode. No database password, access token, or service-role key was requested, printed, or stored. PASS
5. Administrator provisioning and Phase 7 were not started and remain pending explicit user approval. BLOCKED (by policy, not by failure)

## 17. Final Phase 6.2 Stage B status

All completion criteria are met:
- All eight migrations confirmed in remote migration history. PASS
- All 49 expected tables present. PASS
- RLS enabled on all 49 tables. PASS
- Intended zero-policy configuration confirmed. PASS
- Privileges match the intended secure architecture. PASS
- Expected database objects present. PASS
- Audit-log protections confirmed. PASS
- All three seeded roles exist. PASS
- All required local checks pass. PASS
- No unresolved critical security issue remains. PASS

**Phase 6.2 Stage B is complete.** Verification is finished. Waiting for explicit user approval before any administrator provisioning or Phase 7 work begins.
