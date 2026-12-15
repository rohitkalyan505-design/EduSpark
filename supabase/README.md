# EduSpark Supabase Database Folder

This folder contains the Phase 3 PostgreSQL foundation for EduSpark.

## Layout

```text
supabase/
├── config.toml
├── seed.sql
├── migrations/
│   ├── 20261215000100_extensions_and_helpers.sql
│   ├── 20261215000200_academic_master.sql
│   ├── 20261215000300_identity_and_access.sql
│   ├── 20261215000400_examination_library.sql
│   ├── 20261215000500_assessment_and_early_support.sql
│   ├── 20261215000600_study_planner.sql
│   ├── 20261215000700_platform_management.sql
│   └── 20261215000800_row_level_security.sql
└── tests/
    └── database/
        └── 001_schema_and_security.test.sql
```

## Table Inventory

* 47 approved domain tables: Identity & Access (8), Academic Master (10), Examination Library (11), Assessment & Early-Support (6), Study Planner (6), Platform Management (6).
* 2 Phase 3 support tables: `important_question_set_items` and `resource_access_logs`.
* Total: 49 application tables.
* `seed.sql` inserts only the three system roles (`student`, `faculty`, `admin`). It inserts no CMR institution, department, regulation, subject, exam schedule, user, or question data.

## Migration Order

Apply the migration files in filename order on a fresh database. Each migration is documented at the top of the file. Do not edit an applied migration in a shared environment; add a new timestamped migration instead.

## Security Model

* RLS is enabled on all 49 tables.
* There are **zero RLS policies**. This is strict deny-by-default for `anon` and `authenticated`.
* Table, sequence and function privileges are revoked from `PUBLIC`, `anon`, and `authenticated`.
* `service_role` keeps server-only access and bypasses RLS. It is never an authorization system by itself.
* Firebase Authentication is the identity provider. `profiles.firebase_uid` and `faculty_requests.firebase_uid` are text references; no foreign key points to `auth.users`.
* No permissive browser policy should be added to make tests pass. Any direct browser access needs a separate design and security review.
* Do not commit real `.env.local` values or `SUPABASE_SERVICE_ROLE_KEY`.

## Local Workflow

### Without Docker (executed on this host)

```bash
npm run db:validate   # static migration/schema checks
npm run db:test       # apply migrations to in-memory PGlite and test RLS/constraints
```

`@electric-sql/pglite` is a dev-only real PostgreSQL engine compiled to WebAssembly. It validates SQL migrations, checks, triggers and RLS behavior without a database server.

### With Supabase CLI and Docker (not available on this host)

```bash
supabase start
supabase db reset
supabase test db
```

`supabase test db` runs the pgTAP file in `supabase/tests/database/`. These commands were **not run** in Phase 3 because Supabase CLI and Docker were not installed. No remote Supabase project was created or connected.

## Known Limitations

* No remote or production database is configured.
* Supabase Storage buckets are not created by these migrations.
* The Next.js server policies and repositories are not implemented yet (Phases 4–5 onward).
* Cross-table academic rules that need several parent rows (for example, department/programme/institution consistency) are left to the server layer.
