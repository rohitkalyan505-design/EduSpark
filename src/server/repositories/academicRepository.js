import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { RepositoryError } from "@/server/errors";

function unwrap({ data, error }) {
  if (error) {
    if (error.code === "23505") throw new RepositoryError("conflict");
    if (error.code === "23503") throw new RepositoryError("foreign_key");
    throw new RepositoryError("unknown");
  }
  return data;
}

/**
 * Returns active academic master rows used by registration and faculty
 * request forms. CMR catalog rows are managed by administrators and are not
 * seeded by migrations.
 * @param {any} [client]
 */
export async function listActiveAcademicStructure(client) {
  const db = client || getSupabaseAdminClient();
  const [institutions, departments, academicPrograms, regulations, academicYears, semesters] =
    await Promise.all([
      db.from("institutions").select("id, code, name").eq("is_active", true).order("name"),
      db
        .from("departments")
        .select("id, institution_id, code, name, display_order")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      db
        .from("academic_programs")
        .select("id, institution_id, code, name, duration_years")
        .eq("is_active", true)
        .order("name"),
      db
        .from("regulations")
        .select("id, institution_id, academic_program_id, code, name, effective_from_year")
        .eq("is_active", true)
        .order("effective_from_year", { ascending: false }),
      db
        .from("academic_years")
        .select("id, academic_program_id, year_number, label")
        .order("year_number", { ascending: true }),
      db
        .from("semesters")
        .select("id, academic_year_id, semester_number, label")
        .order("semester_number", { ascending: true }),
    ]);

  return {
    institutions: unwrap(institutions) || [],
    departments: unwrap(departments) || [],
    academicPrograms: unwrap(academicPrograms) || [],
    regulations: unwrap(regulations) || [],
    academicYears: unwrap(academicYears) || [],
    semesters: unwrap(semesters) || [],
  };
}

/**
 * Returns subject offering summary rows for the supplied ids. Used by the
 * faculty dashboard to display only assigned offerings, with catalog labels.
 * @param {string[]} offeringIds
 * @param {any} [client]
 */
export async function listSubjectOfferingSummariesByIds(offeringIds, client) {
  const ids = [...new Set((offeringIds || []).filter(Boolean))];
  if (ids.length === 0) return [];
  const db = client || getSupabaseAdminClient();
  const { data, error } = await db
    .from("subject_offerings")
    .select(
      "id, is_active, subjects ( subject_code, name ), departments ( code, name ), academic_programs ( code, name ), regulations ( code, name ), academic_years ( year_number, label ), semesters ( semester_number, label )"
    )
    .in("id", ids);
  return unwrap({ data, error }) || [];
}
