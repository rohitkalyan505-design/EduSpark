import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, "supabase", "migrations");
const SEED_PATH = path.join(ROOT, "supabase", "seed.sql");

const expectedTables = [
  "institutions", "departments", "academic_programs", "regulations",
  "academic_years", "semesters", "subjects", "subject_offerings",
  "syllabus_units", "topics",
  "profiles", "roles", "user_roles", "student_profiles", "faculty_profiles",
  "faculty_requests", "faculty_assignments", "account_status_history",
  "resources", "resource_files", "question_papers", "questions",
  "question_options", "answers", "question_topic_mappings",
  "important_question_sets", "important_question_set_items", "bookmarks",
  "content_reviews", "content_versions", "resource_access_logs",
  "assessments", "assessment_questions", "assessment_attempts",
  "attempt_answers", "topic_performance", "learning_recommendations",
  "study_plans", "study_plan_items", "study_tasks", "study_sessions",
  "exam_schedules", "planner_preferences",
  "notifications", "payments", "access_entitlements", "support_requests",
  "audit_logs", "system_settings",
];

let db;
const ids = {};

async function one(sql, params = []) {
  const result = await db.query(sql, params);
  return result.rows[0];
}

beforeAll(async () => {
  db = new PGlite({ extensions: { pg_trgm } });

  // Simulate the roles that exist in Supabase before migrations run.
  await db.exec(`
    CREATE ROLE anon NOLOGIN;
    CREATE ROLE authenticated NOLOGIN;
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
  `);

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql);
  }

  await db.exec(readFileSync(SEED_PATH, "utf8"));

  ids.institution = (await one(
    `INSERT INTO public.institutions (code, name) VALUES ('test-inst', 'Test Institute') RETURNING id`
  )).id;
  ids.department = (await one(
    `INSERT INTO public.departments (institution_id, code, name) VALUES ($1, 'CSE', 'Computer Science') RETURNING id`,
    [ids.institution]
  )).id;
  ids.program = (await one(
    `INSERT INTO public.academic_programs (institution_id, code, name, duration_years) VALUES ($1, 'BTECH', 'B.Tech', 4) RETURNING id`,
    [ids.institution]
  )).id;
  ids.regulation = (await one(
    `INSERT INTO public.regulations (institution_id, academic_program_id, code, name, effective_from_year) VALUES ($1, $2, 'R24', 'Regulation 2024', 2024) RETURNING id`,
    [ids.institution, ids.program]
  )).id;
  ids.year = (await one(
    `INSERT INTO public.academic_years (academic_program_id, year_number, label) VALUES ($1, 1, 'Year 1') RETURNING id`,
    [ids.program]
  )).id;
  ids.semester = (await one(
    `INSERT INTO public.semesters (academic_year_id, semester_number, label) VALUES ($1, 1, 'Semester 1') RETURNING id`,
    [ids.year]
  )).id;
  ids.subject = (await one(
    `INSERT INTO public.subjects (institution_id, department_id, subject_code, name, credits) VALUES ($1, $2, 'CS101', 'Programming', 4) RETURNING id`,
    [ids.institution, ids.department]
  )).id;
  ids.offering = (await one(
    `INSERT INTO public.subject_offerings (department_id, academic_program_id, regulation_id, academic_year_id, semester_id, subject_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [ids.department, ids.program, ids.regulation, ids.year, ids.semester, ids.subject]
  )).id;

  ids.adminProfile = (await one(
    `INSERT INTO public.profiles (firebase_uid, email, full_name, account_status, email_verified) VALUES ('firebase-admin-test', 'admin@example.test', 'Test Admin', 'active', TRUE) RETURNING id`
  )).id;
  ids.facultyProfile = (await one(
    `INSERT INTO public.profiles (firebase_uid, email, full_name, account_status, email_verified) VALUES ('firebase-faculty-test', 'faculty@example.test', 'Test Faculty', 'active', TRUE) RETURNING id`
  )).id;
  ids.studentProfileUser = (await one(
    `INSERT INTO public.profiles (firebase_uid, email, full_name, account_status, email_verified) VALUES ('firebase-student-test', 'student@example.test', 'Test Student', 'active', TRUE) RETURNING id`
  )).id;

  ids.faculty = (await one(
    `INSERT INTO public.faculty_profiles (profile_id, institution_id, primary_department_id, designation, approval_status, approved_by, approved_at) VALUES ($1, $2, $3, 'Assistant Professor', 'approved', $4, now()) RETURNING id`,
    [ids.facultyProfile, ids.institution, ids.department, ids.adminProfile]
  )).id;
  ids.student = (await one(
    `INSERT INTO public.student_profiles (profile_id, institution_id, department_id, academic_program_id, regulation_id, academic_year_id, semester_id, roll_number) VALUES ($1, $2, $3, $4, $5, $6, $7, 'TEST-001') RETURNING id`,
    [ids.studentProfileUser, ids.institution, ids.department, ids.program, ids.regulation, ids.year, ids.semester]
  )).id;
  ids.studentRole = (await one(`SELECT id FROM public.roles WHERE code = 'student'`)).id;
  await db.query(
    `INSERT INTO public.user_roles (profile_id, role_id, assigned_by) VALUES ($1, $2, $3)`,
    [ids.studentProfileUser, ids.studentRole, ids.adminProfile]
  );
  ids.resource = (await one(
    `INSERT INTO public.resources (subject_offering_id, title, resource_type, source_origin, publication_status, created_by) VALUES ($1, 'Test Question Paper', 'question_paper', 'official_paper', 'draft', $2) RETURNING id`,
    [ids.offering, ids.facultyProfile]
  )).id;
  ids.importantSetResource = (await one(
    `INSERT INTO public.resources (subject_offering_id, title, resource_type, source_origin, publication_status, created_by) VALUES ($1, 'Test Important Set', 'important_questions', 'faculty_provided', 'draft', $2) RETURNING id`,
    [ids.offering, ids.facultyProfile]
  )).id;
  ids.question = (await one(
    `INSERT INTO public.questions (subject_offering_id, question_type, source_origin, prompt_text, marks, publication_status, created_by) VALUES ($1, 'short_answer', 'faculty_provided', 'Explain a test concept.', 5, 'draft', $2) RETURNING id`,
    [ids.offering, ids.facultyProfile]
  )).id;
  ids.question2 = (await one(
    `INSERT INTO public.questions (subject_offering_id, question_type, source_origin, prompt_text, marks, publication_status, created_by) VALUES ($1, 'mcq', 'independent_practice', 'Pick the correct option.', 1, 'draft', $2) RETURNING id`,
    [ids.offering, ids.facultyProfile]
  )).id;
  ids.questionSet = (await one(
    `INSERT INTO public.important_question_sets (resource_id, subject_offering_id, classification) VALUES ($1, $2, 'short_answer') RETURNING id`,
    [ids.importantSetResource, ids.offering]
  )).id;
}, 60000);

afterAll(async () => {
  if (db) await db.close();
});

describe("Phase 3 database migrations against embedded PostgreSQL (PGlite)", () => {
  it("creates all 47 approved tables plus the 2 Phase 3 support tables", async () => {
    const result = await db.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );
    const actual = result.rows.map((row) => row.tablename).sort();
    expect(actual).toEqual([...expectedTables].sort());
  });

  it("gives every application table a primary key and at least one index", async () => {
    const result = await db.query(`
      SELECT c.relname AS table_name,
             EXISTS (
               SELECT 1 FROM pg_constraint p
               WHERE p.conrelid = c.oid AND p.contype = 'p'
             ) AS has_pk,
             (SELECT count(*)::int FROM pg_index i WHERE i.indrelid = c.oid) AS index_count
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
    `);
    expect(result.rows).toHaveLength(expectedTables.length);
    for (const row of result.rows) {
      expect(row.has_pk, `${row.table_name} has primary key`).toBe(true);
      expect(row.index_count, `${row.table_name} has an index`).toBeGreaterThan(0);
    }
  });

  it("enables RLS on every table and creates no policies", async () => {
    const rls = await db.query(`
      SELECT c.relname, c.relrowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
    `);
    for (const row of rls.rows) {
      expect(row.relrowsecurity, `${row.relname} RLS`).toBe(true);
    }
    const policies = await one(
      `SELECT count(*)::int AS count FROM pg_policies WHERE schemaname = 'public'`
    );
    expect(policies.count).toBe(0);
  });

  it("does not reference auth.users and stores Firebase UIDs as text", async () => {
    const authFk = await one(`
      SELECT count(*)::int AS count
      FROM pg_constraint
      WHERE confrelid = to_regclass('auth.users')
    `);
    expect(authFk.count).toBe(0);

    const column = await one(`
      SELECT data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'firebase_uid'
    `);
    expect(column).toEqual({ data_type: "text", is_nullable: "NO" });

    const unique = await one(`
      SELECT count(*)::int AS count
      FROM pg_constraint
      WHERE conrelid = 'public.profiles'::regclass
        AND contype = 'u'
        AND pg_get_constraintdef(oid) LIKE '%firebase_uid%'
    `);
    expect(unique.count).toBe(1);
  });

  it("seeds only the three roles and no academic or CMR data", async () => {
    const roles = await one(`SELECT count(*)::int AS count FROM public.roles`);
    expect(roles.count).toBe(3);

    const seedSql = readFileSync(SEED_PATH, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/--.*$/gm, "");
    expect(seedSql).not.toMatch(/INSERT INTO public\.(?!roles)/);
    expect(seedSql).not.toContain("CMR");
  });

  it("keeps Firebase UID independent of Supabase Auth and approval links intact", async () => {
    const facultyPrompt = await one(`
      SELECT count(*)::int AS count
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'faculty_requests'
        AND column_name IN ('firebase_uid', 'request_status', 'reviewed_by')
    `);
    expect(facultyPrompt.count).toBe(3);

    const contentReview = await one(`
      SELECT count(*)::int AS count
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'content_reviews'
        AND column_name IN ('entity_type', 'entity_id', 'submitted_by', 'reviewer_id', 'decision')
    `);
    expect(contentReview.count).toBe(5);
  });

  it("requires reviewer fields when a faculty request is not pending", async () => {
    await expect(
      db.query(
        `INSERT INTO public.faculty_requests (email, full_name, institution_id, department_id, request_status) VALUES ('req@example.test', 'Requester', $1, $2, 'approved')`,
        [ids.institution, ids.department]
      )
    ).rejects.toThrow();

    const valid = await one(
      `INSERT INTO public.faculty_requests (email, full_name, institution_id, department_id, request_status, reviewed_by, reviewed_at) VALUES ('req2@example.test', 'Requester', $1, $2, 'approved', $3, now()) RETURNING request_status`,
      [ids.institution, ids.department, ids.adminProfile]
    );
    expect(valid.request_status).toBe("approved");
  });

  it("allows nullable regulation_id when unconfigured while enforcing foreign-key validity", async () => {
    await expect(
      db.query(
        `INSERT INTO public.profiles (firebase_uid, email, full_name) VALUES ('fb-no-reg', 'noreg@example.test', 'No Reg')`
      )
    ).resolves.toBeTruthy();
    const noRegProfile = await one(
      `SELECT id FROM public.profiles WHERE firebase_uid = 'fb-no-reg'`
    );

    const inserted = await one(
      `INSERT INTO public.student_profiles (profile_id, institution_id, department_id, academic_program_id, academic_year_id, semester_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING regulation_id`,
      [noRegProfile.id, ids.institution, ids.department, ids.program, ids.year, ids.semester]
    );
    expect(inserted.regulation_id).toBeNull();

    await expect(
      db.query(
        `UPDATE public.student_profiles SET regulation_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' WHERE profile_id = $1`,
        [noRegProfile.id]
      )
    ).rejects.toThrow();
  });

  it("separates official and personal exam schedules with a CHECK constraint", async () => {
    await expect(
      db.query(
        `INSERT INTO public.exam_schedules (schedule_source, institution_id, student_profile_id, exam_title, exam_date) VALUES ('student_personal', $1, $2, 'Personal', '2026-12-20')`,
        [ids.institution, ids.student]
      )
    ).resolves.toBeTruthy();

    await expect(
      db.query(
        `INSERT INTO public.exam_schedules (schedule_source, institution_id, student_profile_id, exam_title, exam_date) VALUES ('student_personal', $1, NULL, 'Invalid Personal', '2026-12-20')`,
        [ids.institution]
      )
    ).rejects.toThrow();

    await expect(
      db.query(
        `INSERT INTO public.exam_schedules (schedule_source, institution_id, student_profile_id, exam_title, exam_date) VALUES ('official_admin', $1, $2, 'Invalid Official', '2026-12-20')`,
        [ids.institution, ids.student]
      )
    ).rejects.toThrow();

    const official = await one(
      `INSERT INTO public.exam_schedules (schedule_source, institution_id, regulation_id, semester_id, subject_offering_id, exam_title, exam_date, created_by) VALUES ('official_admin', $1, $2, $3, $4, 'Official Exam', '2026-12-21', $5) RETURNING schedule_source`,
      [ids.institution, ids.regulation, ids.semester, ids.offering, ids.adminProfile]
    );
    expect(official.schedule_source).toBe("official_admin");
  });

  it("enforces resource approval state consistency", async () => {
    await expect(
      db.query(
        `INSERT INTO public.resources (subject_offering_id, title, resource_type, source_origin, publication_status, created_by) VALUES ($1, 'Invalid Approved', 'notes', 'faculty_provided', 'approved', $2)`,
        [ids.offering, ids.facultyProfile]
      )
    ).rejects.toThrow();

    const approved = await one(
      `INSERT INTO public.resources (subject_offering_id, title, resource_type, source_origin, publication_status, created_by, approved_by, published_at) VALUES ($1, 'Valid Approved', 'notes', 'official_paper', 'approved', $2, $3, now()) RETURNING publication_status`,
      [ids.offering, ids.facultyProfile, ids.adminProfile]
    );
    expect(approved.publication_status).toBe("approved");
  });

  it("enforces bookmark exactly-one-target rule", async () => {
    await expect(
      db.query(
        `INSERT INTO public.bookmarks (profile_id) VALUES ($1)`,
        [ids.studentProfileUser]
      )
    ).rejects.toThrow();
    await expect(
      db.query(
        `INSERT INTO public.bookmarks (profile_id, resource_id, question_id) VALUES ($1, $2, $3)`,
        [ids.studentProfileUser, ids.resource, ids.question]
      )
    ).rejects.toThrow();

    const valid = await one(
      `INSERT INTO public.bookmarks (profile_id, resource_id) VALUES ($1, $2) RETURNING id`,
      [ids.studentProfileUser, ids.resource]
    );
    expect(valid.id).toBeTruthy();
  });

  it("orders important question set items and blocks duplicate positions/questions", async () => {
    await db.query(
      `INSERT INTO public.important_question_set_items (set_id, question_id, position) VALUES ($1, $2, 1), ($1, $3, 2)`,
      [ids.questionSet, ids.question, ids.question2]
    );
    const ordered = await db.query(
      `SELECT question_id, position FROM public.important_question_set_items WHERE set_id = $1 ORDER BY position`,
      [ids.questionSet]
    );
    expect(ordered.rows.map((row) => row.position)).toEqual([1, 2]);

    await expect(
      db.query(
        `INSERT INTO public.important_question_set_items (set_id, question_id, position) VALUES ($1, $2, 1)`,
        [ids.questionSet, ids.question]
      )
    ).rejects.toThrow();
  });

  it("enforces fixed INR 59.00 pricing and configurable entitlement expiry", async () => {
    await expect(
      db.query(
        `INSERT INTO public.payments (profile_id, amount_inr, currency, provider, transaction_status) VALUES ($1, 50.00, 'INR', 'simulated_demo', 'initiated')`,
        [ids.studentProfileUser]
      )
    ).rejects.toThrow();

    await expect(
      db.query(
        `INSERT INTO public.payments (profile_id, amount_inr, currency, provider, transaction_status) VALUES ($1, 59.00, 'INR', 'simulated_demo', 'verified')`,
        [ids.studentProfileUser]
      )
    ).rejects.toThrow();

    ids.payment = (await one(
      `INSERT INTO public.payments (profile_id, amount_inr, currency, provider, provider_payment_id, transaction_status, is_simulated, paid_at) VALUES ($1, 59.00, 'INR', 'simulated_demo', 'pay-test-1', 'verified', TRUE, now()) RETURNING id`,
      [ids.studentProfileUser]
    )).id;

    await expect(
      db.query(
        `INSERT INTO public.access_entitlements (profile_id, payment_id, starts_at, expires_at) VALUES ($1, $2, now(), now() - interval '1 day')`,
        [ids.studentProfileUser, ids.payment]
      )
    ).rejects.toThrow();

    const entitlement = await one(
      `INSERT INTO public.access_entitlements (profile_id, payment_id, duration_policy, expires_at) VALUES ($1, $2, 'configurable', NULL) RETURNING entitlement_status, expires_at`,
      [ids.studentProfileUser, ids.payment]
    );
    expect(entitlement).toEqual({ entitlement_status: "active", expires_at: null });
  });

  it("keeps audit_logs append-only and maintains updated_at", async () => {
    const log = await one(
      `INSERT INTO public.audit_logs (actor_role, action, target_table) VALUES ('system', 'test.action', 'profiles') RETURNING id`
    );
    await expect(
      db.query(`UPDATE public.audit_logs SET action = 'changed' WHERE id = $1`, [log.id])
    ).rejects.toThrow(/append-only/);
    await expect(
      db.query(`DELETE FROM public.audit_logs WHERE id = $1`, [log.id])
    ).rejects.toThrow(/append-only/);

    await db.query(
      `UPDATE public.profiles SET updated_at = '2000-01-01T00:00:00Z' WHERE id = $1`,
      [ids.studentProfileUser]
    );
    const updated = await one(
      `UPDATE public.profiles SET full_name = 'Updated Student' WHERE id = $1 RETURNING updated_at`,
      [ids.studentProfileUser]
    );
    expect(new Date(updated.updated_at).getUTCFullYear()).toBeGreaterThan(2000);
  });

  it("denies direct anon/authenticated access and proves RLS blocks rows even with table grants", async () => {
    const privileges = await db.query(`
      SELECT
        has_table_privilege('anon', 'public.profiles', 'SELECT') AS anon_select,
        has_table_privilege('authenticated', 'public.profiles', 'SELECT') AS auth_select,
        has_table_privilege('service_role', 'public.profiles', 'SELECT') AS service_select
    `);
    expect(privileges.rows[0]).toEqual({
      anon_select: false,
      auth_select: false,
      service_select: true,
    });

    try {
      await db.exec(`SET ROLE anon`);
      await expect(
        db.query(`SELECT count(*) FROM public.profiles`)
      ).rejects.toThrow();
    } finally {
      await db.exec(`RESET ROLE`);
    }

    // Probe role has table grants but is not the owner and has no policy.
    await db.exec(`
      CREATE ROLE eduspark_rls_probe NOLOGIN;
      GRANT USAGE ON SCHEMA public TO eduspark_rls_probe;
      GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA public TO eduspark_rls_probe;
    `);

    await db.exec(`SET ROLE eduspark_rls_probe`);
    try {
      for (const table of ["profiles", "roles", "institutions", "resources", "exam_schedules", "payments"]) {
        const result = await db.query(`SELECT count(*)::int AS count FROM public.${table}`);
        expect(result.rows[0].count, `${table} hidden by RLS`).toBe(0);
      }
      await expect(
        db.query(
          `INSERT INTO public.institutions (code, name) VALUES ('rls-denied', 'Denied')`
        )
      ).rejects.toThrow();
    } finally {
      await db.exec(`RESET ROLE`);
    }

    // service_role bypasses RLS as designed for server-only access.
    await db.exec(`SET ROLE service_role`);
    try {
      const result = await db.query(`SELECT count(*)::int AS count FROM public.profiles`);
      expect(result.rows[0].count).toBeGreaterThan(0);
    } finally {
      await db.exec(`RESET ROLE`);
    }
  });
});
