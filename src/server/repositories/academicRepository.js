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

/**
 * Returns the academic catalog used by student-facing browsing: active subject
 * offerings with their subject, department, programme, regulation, year and
 * semester, plus syllabus units and topics.
 * @param {any} [client]
 */
export async function listAcademicCatalog(client) {
  const db = client || getSupabaseAdminClient();
  const { data: offerings, error: offeringsError } = await db
    .from("subject_offerings")
    .select(
      "id, is_active, is_elective, department_id, academic_program_id, regulation_id, academic_year_id, semester_id, subject_id, subjects ( id, subject_code, name ), departments ( id, institution_id, code, name ), academic_programs ( id, code, name ), regulations ( id, code, name ), academic_years ( id, year_number, label ), semesters ( id, semester_number, label )"
    )
    .eq("is_active", true)
    .order("id");
  const offeringRows = unwrap({ data: offerings, error: offeringsError }) || [];
  if (offeringRows.length === 0) {
    return { offerings: [], unitsByOffering: {}, topicsByUnit: {} };
  }

  const offeringIds = offeringRows.map((row) => row.id);
  const { data: units, error: unitsError } = await db
    .from("syllabus_units")
    .select("id, subject_offering_id, unit_number, title, description")
    .in("subject_offering_id", offeringIds)
    .order("unit_number", { ascending: true });
  const unitRows = unwrap({ data: units, error: unitsError }) || [];

  const unitIds = unitRows.map((row) => row.id);
  let topicRows = [];
  if (unitIds.length > 0) {
    const { data: topics, error: topicsError } = await db
      .from("topics")
      .select("id, syllabus_unit_id, topic_order, title, summary")
      .in("syllabus_unit_id", unitIds)
      .order("topic_order", { ascending: true });
    topicRows = unwrap({ data: topics, error: topicsError }) || [];
  }

  const unitsByOffering = {};
  for (const unit of unitRows) {
    if (!unitsByOffering[unit.subject_offering_id]) unitsByOffering[unit.subject_offering_id] = [];
    unitsByOffering[unit.subject_offering_id].push(unit);
  }
  const topicsByUnit = {};
  for (const topic of topicRows) {
    if (!topicsByUnit[topic.syllabus_unit_id]) topicsByUnit[topic.syllabus_unit_id] = [];
    topicsByUnit[topic.syllabus_unit_id].push(topic);
  }

  return { offerings: offeringRows, unitsByOffering, topicsByUnit };
}

