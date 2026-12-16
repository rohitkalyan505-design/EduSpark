# Supabase Setup Guide for EduSpark

This guide prepares a new Supabase project for EduSpark. It does not create the project for you. Follow the steps in the Supabase Dashboard.

Official dashboard: https://supabase.com/dashboard

## 1. Create an account

1. Open the Supabase Dashboard.
2. Sign up or sign in with the account that should own EduSpark.
3. Use an account that you control and can keep for the project lifetime.

## 2. Create a new project

1. Click **New project**.
2. Choose your organization.
3. Enter the project name `EduSpark`.
4. Enter a strong database password.
5. Save the database password in a secure password manager.
6. Choose the nearest suitable region. Prefer Mumbai if it is available.
7. Use the free plan for the first setup.
8. Click **Create new project**.
9. Wait for provisioning to finish.

Do not enable paid plans or billing upgrades without approval.

## 3. Locate the project URL

1. Open **Project Settings > Data API** or **API**.
2. Copy the project URL.
3. Map it to `NEXT_PUBLIC_SUPABASE_URL`.

Example shape only:

`https://your-project-ref.supabase.co`

## 4. Locate the anonymous key

1. Open **Project Settings > API Keys**.
2. Copy the publishable or anonymous key.
3. Map it to `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

This key is intended for public client use, but EduSpark currently uses server-only database access. Do not assume browser table access is allowed.

## 5. Locate the service-role or secret key

1. Open **Project Settings > API Keys**.
2. Reveal the service-role or secret key.
3. Copy it securely.
4. Map it to `SUPABASE_SERVICE_ROLE_KEY`.

This key bypasses RLS. Keep it server-only.

## 6. Public versus private credentials

### Public values

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

These may be visible to browser code. They do not grant table writes by themselves.

### Private values

- `SUPABASE_SERVICE_ROLE_KEY`
- Database password

These must stay server-only or in secure storage. Never commit them.

## 7. Do not use Supabase Auth for EduSpark

EduSpark uses Firebase Authentication as the identity provider. Supabase Auth is not used by the application.

- Do not connect EduSpark login to Supabase Auth.
- Do not create Supabase Auth users for EduSpark roles.
- Do not use Supabase Auth tokens for authorization.
- Leave Supabase Auth unused unless a documented architectural change is approved.

## 8. Storage bucket

The application documents a private bucket named `academic-resources`.

- Do not make this bucket public.
- Configure Storage policies only after a separate security review.
- Phase 3 migrations do not create Storage buckets.

## 9. Free-tier notes

- Supabase Free plan has database, storage, and egress limits.
- Free projects can pause after inactivity.
- Supabase Free plan may have fewer backup options than paid plans.
- Review Supabase current pricing and limits before a pilot.
- Do not enable paid plans without approval.

## 10. Stage B checklist

After you create the Supabase project, be ready to provide locally, without sharing secrets in chat:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- The database password, stored securely and not shared

The application validates missing or placeholder values and returns a safe configuration error. It does not print secret values.
