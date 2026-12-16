# Phase 6.2 Database Deployment Plan

This plan prepares the existing Supabase migrations for a real remote database. It is a review and readiness plan. It does not apply migrations automatically.

## 1. Migration inventory and order

Apply files in this exact filename order:

1. `20261215000100_extensions_and_helpers.sql`
2. `20261215000200_academic_master.sql`
3. `20261215000300_identity_and_access.sql`
4. `20261215000400_examination_library.sql`
5. `20261215000500_assessment_and_early_support.sql`
6. `20261215000600_study_planner.sql`
7. `20261215000700_platform_management.sql`
8. `20261215000800_row_level_security.sql`

After all migrations, apply `supabase/seed.sql`.

## 2. Ordering and dependency checks

- Migration filenames are unique and timestamped.
- Migration files are already in sorted order.
- Each migration creates tables after its foreign-key targets.
- The static test `tests/unit/databaseSchema.test.js` verifies table creation order.
- The RLS migration runs last so all tables exist before RLS and grants are applied.

## 3. Repeatable and guarded operations

- `CREATE EXTENSION IF NOT EXISTS pg_trgm` is repeatable.
- `CREATE OR REPLACE FUNCTION` is repeatable for the two helper functions.
- `CREATE TABLE` is not repeatable on the same database. Use these migrations only on a fresh database or through a controlled migration tool.
- Do not edit an applied migration in a shared environment. Add a new timestamped migration instead.
- RLS statements are not guarded with `IF NOT EXISTS`. They are intended to run once on a fresh database.

## 4. Expected table count

- 47 approved domain tables.
- 2 Phase 3 support tables.
- 49 application tables total.

The static and PGlite tests verify this count.

## 5. RLS readiness

- RLS is enabled on all 49 tables.
- There are zero RLS policies.
- `anon` and `authenticated` have no table privileges.
- `PUBLIC` table, sequence, and function privileges are revoked.
- `service_role` retains server-only access and bypasses RLS.
- Do not add a permissive policy to make a test pass.
- Any future direct browser access needs a separate design and security review.

## 6. Index and constraint readiness

The migrations include mandatory indexes for:

- Identity lookups.
- Academic hierarchy navigation.
- Library search and filtering.
- Assessment and topic performance.
- Study planner queries.
- Notifications.
- Payments and entitlements.
- Audit log queries.
- Trigram search for resource titles and question prompts.

Constraints include:

- Fixed INR 59.00 payment amount.
- Configurable entitlement expiry after start time.
- Approved content requiring approver or reviewer fields.
- Faculty approval requiring reviewer fields.
- Official versus personal exam schedule separation.
- Bookmark exactly-one-target rule.
- Unique academic and content keys.
- Audit log append-only protection.

## 7. Seed requirements

`supabase/seed.sql` inserts only:

- `student`
- `faculty`
- `admin`

It must not insert:

- Institutions.
- Departments.
- Programmes.
- Regulations.
- Years.
- Semesters.
- Subjects.
- Subject offerings.
- Users.
- CMR data.

No academic catalog data is seeded. Administrators enter authorized data through the application.

## 8. Storage readiness

- The `academic-resources` bucket is not created by migrations.
- Create it later as a private bucket.
- Configure Storage policies only after a separate security review.

## 9. Remote application steps

Only after the user creates the Supabase project and configures `.env.local`:

1. Confirm `.env.local` has non-placeholder Supabase values.
2. Confirm the database password is stored securely.
3. Apply the eight migrations in filename order.
4. Apply `supabase/seed.sql`.
5. Verify all 49 tables exist.
6. Verify RLS is enabled on all 49 tables.
7. Verify there are zero policies.
8. Verify `anon` and `authenticated` cannot read application tables.
9. Verify `service_role` can read through the server client.
10. Verify audit log mutation protection.
11. Record the migration status in the implementation report.

## 10. Risks

- Applying migrations to a non-empty database can fail because `CREATE TABLE` is not repeatable.
- Forgetting the seed file leaves the three roles missing.
- Using the wrong region or database password blocks connectivity.
- Exposing the service-role key breaks the security model.
- Adding RLS policies would weaken deny-by-default security.
- Inserting fake CMR data would violate project rules.
- Free-tier inactivity can pause the project.
- Free-tier storage and egress limits can be exceeded by large PDFs.

## 11. Rollback notes

- Take a database backup before applying migrations to any shared or production database.
- If a migration fails, do not edit the applied file. Fix forward with a new migration.
- Keep migration files under version control.
- Rotate Supabase credentials immediately if they are exposed.
- Restore from backup only if a controlled recovery is required.

## 12. Not verified yet

- No remote Supabase project exists.
- No migrations have been applied remotely.
- No remote RLS or grant test has been run.
- No Storage bucket has been created.
- No administrator has been provisioned.
- No live application flow has been tested.
