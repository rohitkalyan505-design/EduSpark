import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, "supabase", "migrations");
const SEED_PATH = path.join(ROOT, "supabase", "seed.sql");

const DOMAIN_TABLES = {
  identity: [
    "profiles",
    "roles",
    "user_roles",
    "student_profiles",
    "faculty_profiles",
    "faculty_requests",
    "faculty_assignments",
    "account_status_history",
  ],
  academic: [
    "institutions",
    "departments",
    "academic_programs",
    "regulations",
    "academic_years",
    "semesters",
    "subjects",
    "subject_offerings",
    "syllabus_units",
    "topics",
  ],
  library: [
    "resources",
    "resource_files",
    "question_papers",
    "questions",
    "question_options",
    "answers",
    "question_topic_mappings",
    "important_question_sets",
    "bookmarks",
    "content_reviews",
    "content_versions",
  ],
  assessment: [
    "assessments",
    "assessment_questions",
    "assessment_attempts",
    "attempt_answers",
    "topic_performance",
    "learning_recommendations",
  ],
  planner: [
    "study_plans",
    "study_plan_items",
    "study_tasks",
    "study_sessions",
    "exam_schedules",
    "planner_preferences",
  ],
  platform: [
    "notifications",
    "payments",
    "access_entitlements",
    "support_requests",
    "audit_logs",
    "system_settings",
  ],
};

const SUPPORT_TABLES = [
  "important_question_set_items",
  "resource_access_logs",
];

const ALL_TABLES = [
  ...Object.values(DOMAIN_TABLES).flat(),
  ...SUPPORT_TABLES,
];

function stripSqlComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--.*$/gm, "");
}

const migrationFiles = readdirSync(MIGRATIONS_DIR)
  .filter((name) => name.endsWith(".sql"))
  .sort();

const migrations = migrationFiles.map((name) => {
  const raw = readFileSync(path.join(MIGRATIONS_DIR, name), "utf8");
  return { name, raw, sql: stripSqlComments(raw) };
});

const allSql = migrations.map((m) => m.sql).join("\n");
const seedRaw = readFileSync(SEED_PATH, "utf8");
const seedSql = stripSqlComments(seedRaw);

function parseTableBlocks(sql) {
  const blocks = new Map();
  const pattern = /CREATE TABLE public\.([a-z_]+)\s*\(([\s\S]*?)\n\);/g;
  for (const match of sql.matchAll(pattern)) {
    blocks.set(match[1], match[2]);
  }
  return blocks;
}

const tableBlocks = parseTableBlocks(allSql);

describe("Phase 3 database migrations (static checks)", () => {
  it("defines exactly the 47 approved tables grouped in six domains plus 2 Phase 3 support tables", () => {
    expect(DOMAIN_TABLES.identity).toHaveLength(8);
    expect(DOMAIN_TABLES.academic).toHaveLength(10);
    expect(DOMAIN_TABLES.library).toHaveLength(11);
    expect(DOMAIN_TABLES.assessment).toHaveLength(6);
    expect(DOMAIN_TABLES.planner).toHaveLength(6);
    expect(DOMAIN_TABLES.platform).toHaveLength(6);
    expect(Object.values(DOMAIN_TABLES).flat()).toHaveLength(47);
    expect(SUPPORT_TABLES).toHaveLength(2);
    expect(ALL_TABLES).toHaveLength(49);

    expect([...tableBlocks.keys()].sort()).toEqual([...ALL_TABLES].sort());
  });

  it("uses ordered, uniquely timestamped migration filenames with SQL comments", () => {
    expect(migrationFiles.length).toBeGreaterThanOrEqual(8);
    expect(new Set(migrationFiles).size).toBe(migrationFiles.length);
    for (const file of migrationFiles) {
      expect(file).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/);
    }
    expect(migrationFiles).toEqual([...migrationFiles].sort());
    for (const migration of migrations) {
      expect(migration.raw).toMatch(/^-- =+/);
    }
  });

  it("gives every table a primary key and valid declared types", () => {
    for (const table of ALL_TABLES) {
      const block = tableBlocks.get(table);
      expect(block, `${table} table block exists`).toBeTruthy();
      expect(block, `${table} has a primary key`).toContain("PRIMARY KEY");
      expect(block, `${table} uses timestamptz`).not.toMatch(/\bTIMESTAMP\b(?!TZ)/i);
    }
  });

  it("creates tables in dependency order with valid foreign-key targets", () => {
    const created = new Set();
    for (const migration of migrations) {
      const blocks = parseTableBlocks(migration.sql);
      for (const [table, block] of blocks.entries()) {
        const refs = [...block.matchAll(/REFERENCES public\.([a-z_]+)\(/g)].map(
          (m) => m[1]
        );
        for (const ref of refs) {
          expect(
            created.has(ref),
            `${table} FK target ${ref} must exist before ${table}`
          ).toBe(true);
        }
        created.add(table);
      }
    }
    expect(created.size).toBe(ALL_TABLES.length);
  });

  it("implements the key governance, ownership and integrity constraints", () => {
    const block = (name) => tableBlocks.get(name);

    expect(block("profiles")).toMatch(/firebase_uid TEXT NOT NULL UNIQUE/);
    expect(block("profiles")).toMatch(/account_status IN \('active', 'pending', 'suspended', 'deleted_requested', 'deleted'\)/);

    expect(block("student_profiles")).toMatch(
      /regulation_id UUID NOT NULL[\s\S]*REFERENCES public\.regulations\(id\)/
    );

    expect(block("faculty_profiles")).toContain("approval_status");
    expect(block("faculty_requests")).toContain("request_status");
    expect(block("faculty_assignments")).toMatch(
      /UNIQUE \(faculty_profile_id, subject_offering_id\)/
    );

    expect(block("subject_offerings")).toMatch(
      /UNIQUE \(department_id, regulation_id, semester_id, subject_id\)/
    );

    expect(block("exam_schedules")).toContain("schedule_source");
    expect(block("exam_schedules")).toContain("student_profile_id IS NULL");
    expect(block("exam_schedules")).toContain("student_profile_id IS NOT NULL");

    expect(block("content_reviews")).toMatch(
      /entity_type IN \('resource', 'question', 'answer', 'assessment'\)/
    );
    expect(block("content_reviews")).toContain("decision IN ('pending', 'approved', 'changes_requested', 'rejected')");
    expect(block("content_versions")).toMatch(
      /UNIQUE \(entity_type, entity_id, version_number\)/
    );

    expect(block("resources")).toContain("source_origin");
    expect(block("resources")).toContain("official_paper");
    expect(block("resources")).toContain("faculty_provided");
    expect(block("resources")).toContain("independent_practice");
    expect(block("questions")).toContain("source_origin");
    expect(block("questions")).toContain("approved_by");

    expect(block("payments")).toMatch(/amount_inr = 59\.00/);
    expect(block("payments")).toContain("currency = 'INR'");
    expect(block("access_entitlements")).toMatch(/expires_at TIMESTAMPTZ,/);
    expect(block("access_entitlements")).toContain("duration_policy IN ('configurable', 'btech_course', 'lifetime')");
    expect(block("access_entitlements")).toContain("expires_at IS NULL OR expires_at > starts_at");

    expect(block("bookmarks")).toContain(
      "CHECK ((resource_id IS NOT NULL) <> (question_id IS NOT NULL))"
    );

    expect(block("important_question_set_items")).toMatch(
      /UNIQUE \(set_id, question_id\)/
    );
    expect(block("important_question_set_items")).toMatch(
      /UNIQUE \(set_id, position\)/
    );
    expect(block("important_question_set_items")).toContain("position INTEGER NOT NULL CHECK (position > 0)");
  });

  it("does not reference auth.users or any Supabase Auth table for Firebase identities", () => {
    expect(allSql).not.toMatch(/\bauth\./i);
    expect(allSql).not.toMatch(/\bauth\.users\b/i);
    expect(seedSql).not.toMatch(/\bauth\./i);
  });

  it("enables RLS on all tables and creates no policies", () => {
    const rlsMigration = migrations.find((m) =>
      m.name.includes("row_level_security")
    );
    expect(rlsMigration).toBeTruthy();

    for (const table of ALL_TABLES) {
      const matches = rlsMigration.sql.match(
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`, "g")
      );
      expect(matches, `RLS enabled once for ${table}`).toHaveLength(1);
    }

    expect(allSql).not.toMatch(/\bCREATE\s+POLICY\b/i);
    expect(allSql).not.toMatch(/\bALTER\s+POLICY\b/i);
    expect(rlsMigration.sql).toContain(
      "REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;"
    );
    expect(rlsMigration.sql).toContain(
      "REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon"
    );
    expect(rlsMigration.sql).toContain(
      "REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated"
    );
    expect(rlsMigration.sql).toContain(
      "GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role"
    );
  });

  it("creates the mandatory indexes and search indexes", () => {
    const requiredIndexes = [
      "resources_subject_offering_type_status_idx",
      "question_papers_subject_offering_year_type_idx",
      "questions_subject_offering_status_origin_idx",
      "question_topic_mappings_topic_id_question_id_idx",
      "assessment_attempts_student_submitted_at_idx",
      "topic_performance_student_mastery_idx",
      "study_tasks_plan_date_status_idx",
      "exam_schedules_source_date_idx",
      "notifications_recipient_read_created_idx",
      "payments_profile_status_idx",
      "access_entitlements_profile_status_idx",
      "audit_logs_created_at_action_idx",
      "resources_title_trgm_idx",
      "questions_prompt_text_trgm_idx",
      "resource_access_logs_profile_created_at_idx",
      "bookmarks_profile_resource_unique_idx",
    ];
    for (const indexName of requiredIndexes) {
      expect(allSql, `index ${indexName} exists`).toContain(indexName);
    }
  });

  it("defines only justified functions and triggers", () => {
    expect(allSql).toContain("CREATE OR REPLACE FUNCTION public.set_updated_at()");
    expect(allSql).toContain(
      "CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()"
    );
    expect(allSql).not.toMatch(/SECURITY\s+DEFINER/i);

    for (const triggerName of [
      "profiles_set_updated_at",
      "planner_preferences_set_updated_at",
      "access_entitlements_set_updated_at",
      "system_settings_set_updated_at",
      "audit_logs_prevent_update_delete",
    ]) {
      expect(allSql).toContain(triggerName);
    }
  });

  it("seeds only the three system roles and no fake CMR academic data", () => {
    const inserts = [...seedSql.matchAll(/INSERT INTO public\.([a-z_]+)/g)].map(
      (m) => m[1]
    );
    expect(inserts).toEqual(["roles"]);
    expect(seedSql).not.toContain("institutions");
    expect(seedSql).not.toContain("subjects");
    expect(seedSql).not.toContain("CMR");
    expect(allSql).not.toMatch(/INSERT INTO public\.(?!roles)/);
    expect(allSql).not.toMatch(/CMR Engineering College/i);
  });
});
