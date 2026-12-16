import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { RepositoryError } from "@/server/errors";

/**
 * Maps a Supabase/PostgREST error into a RepositoryError with a safe category.
 * @param {any} error
 * @returns {RepositoryError}
 */
function mapRepositoryError(error) {
  const code = error?.code;
  if (code === "23505") return new RepositoryError("conflict", "Unique constraint failed");
  if (code === "23503") return new RepositoryError("foreign_key", "Referenced row is missing");
  if (code === "22P02") return new RepositoryError("invalid", "Invalid input syntax");
  return new RepositoryError("unknown", "Database operation failed");
}

function unwrap(result) {
  if (result.error) throw mapRepositoryError(result.error);
  return result.data;
}

function getClient(client) {
  return client || getSupabaseAdminClient();
}

/**
 * Finds a profile by Firebase UID.
 * @param {string} firebaseUid
 * @param {any} [client]
 */
export async function findProfileByFirebaseUid(firebaseUid, client) {
  const { data, error } = await getClient(client)
    .from("profiles")
    .select("*")
    .eq("firebase_uid", firebaseUid)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Finds a profile by email address (case-insensitive storage assumption).
 * @param {string} email
 * @param {any} [client]
 */
export async function findProfileByEmail(email, client) {
  const { data, error } = await getClient(client)
    .from("profiles")
    .select("*")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Finds a profile by profile id.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function findProfileById(profileId, client) {
  const { data, error } = await getClient(client)
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Returns active role rows for a profile, including the role code.
 * @param {string} profileId
 * @param {any} [client]
 * @returns {Promise<Array<{ code: string }>>}
 */
export async function findActiveRolesForProfile(profileId, client) {
  const { data, error } = await getClient(client)
    .from("user_roles")
    .select("role_id, is_active, roles ( code )")
    .eq("profile_id", profileId)
    .eq("is_active", true);
  const rows = unwrap({ data, error }) || [];
  return rows
    .map((row) => ({
      code: Array.isArray(row.roles) ? row.roles[0]?.code : row.roles?.code,
    }))
    .filter((row) => Boolean(row.code));
}

/**
 * Resolves a role id from the roles reference table.
 * @param {string} roleCode
 * @param {any} [client]
 * @returns {Promise<number>}
 */
export async function getRoleIdByCode(roleCode, client) {
  const { data, error } = await getClient(client)
    .from("roles")
    .select("id")
    .eq("code", roleCode)
    .maybeSingle();
  const row = unwrap({ data, error });
  if (!row) throw new RepositoryError("not_found", "Role not found");
  return row.id;
}

/**
 * Finds a student profile row.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function findStudentProfile(profileId, client) {
  const { data, error } = await getClient(client)
    .from("student_profiles")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Finds a faculty profile row.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function findFacultyProfile(profileId, client) {
  const { data, error } = await getClient(client)
    .from("faculty_profiles")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Finds a faculty profile row by its own id.
 * @param {string} facultyProfileId
 * @param {any} [client]
 */
export async function findFacultyProfileById(facultyProfileId, client) {
  const { data, error } = await getClient(client)
    .from("faculty_profiles")
    .select("*")
    .eq("id", facultyProfileId)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Finds the active access entitlement for a student profile.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function findActiveEntitlement(profileId, client) {
  const { data, error } = await getClient(client)
    .from("access_entitlements")
    .select("*")
    .eq("profile_id", profileId)
    .eq("entitlement_status", "active")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Marks a profile's email as verified.
 * @param {string} profileId
 * @param {boolean} verified
 * @param {any} [client]
 */
export async function updateProfileEmailVerified(profileId, verified, client) {
  const { data, error } = await getClient(client)
    .from("profiles")
    .update({ email_verified: verified })
    .eq("id", profileId)
    .select("*")
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Creates a student account atomically as far as possible: profile, student
 * role, and academic profile. Cleans up the new profile if a child insert fails.
 * @param {{
 *   firebaseUid: string,
 *   email: string,
 *   fullName: string,
 *   institutionId: string,
 *   departmentId: string,
 *   academicProgramId: string,
 *   regulationId: string,
 *   academicYearId: string,
 *   semesterId: string,
 *   rollNumber?: string | null,
 * }} input
 * @param {any} [client]
 */
export async function createStudentAccount(input, client) {
  const db = getClient(client);
  const now = new Date().toISOString();

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .insert({
      firebase_uid: input.firebaseUid,
      email: input.email.toLowerCase(),
      full_name: input.fullName,
      account_status: "active",
      email_verified: true,
    })
    .select("*")
    .single();
  if (profileError) throw mapRepositoryError(profileError);

  try {
    const roleId = await getRoleIdByCode("student", db);
    const { error: roleError } = await db.from("user_roles").insert({
      profile_id: profile.id,
      role_id: roleId,
      is_active: true,
    });
    if (roleError) throw mapRepositoryError(roleError);

    const { data: studentProfile, error: studentError } = await db
      .from("student_profiles")
      .insert({
        profile_id: profile.id,
        institution_id: input.institutionId,
        department_id: input.departmentId,
        academic_program_id: input.academicProgramId,
        regulation_id: input.regulationId,
        academic_year_id: input.academicYearId,
        semester_id: input.semesterId,
        roll_number: input.rollNumber || null,
        consent_accepted_at: now,
      })
      .select("*")
      .single();
    if (studentError) throw mapRepositoryError(studentError);

    return { profile, studentProfile };
  } catch (error) {
    // Best-effort compensation; profile cascade removes role rows.
    try {
      await db.from("profiles").delete().eq("id", profile.id);
    } catch {
      // Ignore cleanup failure; the original error is more important.
    }
    throw error;
  }
}

/**
 * Inserts a pending faculty access request.
 * @param {{
 *   firebaseUid: string | null,
 *   email: string,
 *   fullName: string,
 *   institutionId: string,
 *   departmentId: string,
 *   designation?: string | null,
 *   notes?: string | null,
 * }} input
 * @param {any} [client]
 */
export async function createFacultyRequest(input, client) {
  const { data, error } = await getClient(client)
    .from("faculty_requests")
    .insert({
      firebase_uid: input.firebaseUid || null,
      email: input.email.toLowerCase(),
      full_name: input.fullName,
      institution_id: input.institutionId,
      department_id: input.departmentId,
      designation: input.designation || null,
      notes: input.notes || null,
      request_status: "pending",
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

/**
 * Finds an existing pending faculty request by Firebase UID or email.
 * @param {{ firebaseUid?: string | null, email?: string | null }} identity
 * @param {any} [client]
 */
export async function findPendingFacultyRequest(identity, client) {
  const db = getClient(client);
  if (identity.firebaseUid) {
    const { data, error } = await db
      .from("faculty_requests")
      .select("*")
      .eq("firebase_uid", identity.firebaseUid)
      .eq("request_status", "pending")
      .limit(1)
      .maybeSingle();
    if (!unwrap({ data, error })) {
      // Fall through to email lookup.
    } else {
      return data;
    }
  }
  if (identity.email) {
    const { data, error } = await db
      .from("faculty_requests")
      .select("*")
      .eq("email", identity.email.toLowerCase())
      .eq("request_status", "pending")
      .limit(1)
      .maybeSingle();
    return unwrap({ data, error });
  }
  return null;
}

/**
 * Finds a faculty request by id.
 * @param {string} requestId
 * @param {any} [client]
 */
export async function findFacultyRequestById(requestId, client) {
  const { data, error } = await getClient(client)
    .from("faculty_requests")
    .select("*")
    .eq("id", requestId)
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Lists faculty requests, optionally filtered by status.
 * @param {{ status?: string }} [filters]
 * @param {any} [client]
 */
export async function listFacultyRequests(filters = {}, client) {
  let query = getClient(client)
    .from("faculty_requests")
    .select("*")
    .order("reviewed_at", { ascending: true, nullsFirst: true });
  if (filters.status) query = query.eq("request_status", filters.status);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

/**
 * Approves a faculty request: ensures profile, assigns faculty role,
 * upserts approved faculty_profile, updates request, and writes audit/notification.
 * @param {{ request: any, actorProfileId: string }} input
 * @param {any} [client]
 */
export async function approveFacultyRequest(input, client) {
  const db = getClient(client);
  const { request, actorProfileId } = input;
  const now = new Date().toISOString();

  let profile = request.firebase_uid
    ? await findProfileByFirebaseUid(request.firebase_uid, db)
    : null;
  if (!profile) {
    profile = await findProfileByEmail(request.email, db);
  }
  if (!profile) {
    if (!request.firebase_uid) {
      throw new RepositoryError("not_found", "Faculty request has no linked account");
    }
    const { data: created, error: createError } = await db
      .from("profiles")
      .insert({
        firebase_uid: request.firebase_uid,
        email: request.email.toLowerCase(),
        full_name: request.full_name,
        account_status: "active",
        email_verified: false,
      })
      .select("*")
      .single();
    if (createError) throw mapRepositoryError(createError);
    profile = created;
  } else if (profile.account_status !== "active") {
    throw new RepositoryError("conflict", "Account is not active");
  }

  const roleId = await getRoleIdByCode("faculty", db);
  const { error: roleError } = await db.from("user_roles").upsert(
    {
      profile_id: profile.id,
      role_id: roleId,
      assigned_by: actorProfileId,
      is_active: true,
    },
    { onConflict: "profile_id,role_id" }
  );
  if (roleError) throw mapRepositoryError(roleError);

  const { error: facultyProfileError } = await db.from("faculty_profiles").upsert(
    {
      profile_id: profile.id,
      institution_id: request.institution_id,
      primary_department_id: request.department_id,
      designation: request.designation || null,
      approval_status: "approved",
      approved_by: actorProfileId,
      approved_at: now,
    },
    { onConflict: "profile_id" }
  );
  if (facultyProfileError) throw mapRepositoryError(facultyProfileError);

  const { data: updatedRequest, error: requestError } = await db
    .from("faculty_requests")
    .update({
      request_status: "approved",
      reviewed_by: actorProfileId,
      reviewed_at: now,
      rejection_reason: null,
    })
    .eq("id", request.id)
    .select("*")
    .single();
  if (requestError) throw mapRepositoryError(requestError);

  await db.from("audit_logs").insert({
    actor_profile_id: actorProfileId,
    actor_role: "admin",
    action: "faculty_request_approved",
    target_table: "faculty_requests",
    target_id: request.id,
    metadata: { profileId: profile.id, facultyRoleGranted: true },
  });

  await db.from("notifications").insert({
    recipient_profile_id: profile.id,
    category: "approval",
    title: "Faculty access approved",
    message: "Your faculty access request was approved. You can now open the faculty dashboard.",
    action_url: "/faculty/dashboard",
  });

  return { request: updatedRequest, profile };
}

/**
 * Rejects a faculty request and records the audit trail.
 * @param {{ request: any, actorProfileId: string, rejectionReason: string }} input
 * @param {any} [client]
 */
export async function rejectFacultyRequest(input, client) {
  const db = getClient(client);
  const { request, actorProfileId, rejectionReason } = input;
  const now = new Date().toISOString();

  const { data: updatedRequest, error: requestError } = await db
    .from("faculty_requests")
    .update({
      request_status: "rejected",
      reviewed_by: actorProfileId,
      reviewed_at: now,
      rejection_reason: rejectionReason,
    })
    .eq("id", request.id)
    .select("*")
    .single();
  if (requestError) throw mapRepositoryError(requestError);

  await db.from("audit_logs").insert({
    actor_profile_id: actorProfileId,
    actor_role: "admin",
    action: "faculty_request_rejected",
    target_table: "faculty_requests",
    target_id: request.id,
    metadata: { rejectionReason },
  });

  let profile = request.firebase_uid
    ? await findProfileByFirebaseUid(request.firebase_uid, db)
    : null;
  if (!profile) profile = await findProfileByEmail(request.email, db);
  if (profile) {
    await db.from("notifications").insert({
      recipient_profile_id: profile.id,
      category: "approval",
      title: "Faculty access request update",
      message: "Your faculty access request was not approved.",
      action_url: "/faculty-status",
    });
  }

  return { request: updatedRequest };
}

/**
 * Creates a faculty assignment for a subject offering.
 * @param {{ facultyProfileId: string, subjectOfferingId: string, studentGroupScope?: string | null, canViewStudentProgress?: boolean, actorProfileId: string }} input
 * @param {any} [client]
 */
export async function createFacultyAssignment(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("faculty_assignments")
    .insert({
      faculty_profile_id: input.facultyProfileId,
      subject_offering_id: input.subjectOfferingId,
      student_group_scope: input.studentGroupScope || null,
      can_view_student_progress: Boolean(input.canViewStudentProgress),
      is_active: true,
      assigned_by: input.actorProfileId,
    })
    .select("*")
    .single();
  const assignment = unwrap({ data, error });

  await db.from("audit_logs").insert({
    actor_profile_id: input.actorProfileId,
    actor_role: "admin",
    action: "faculty_assignment_created",
    target_table: "faculty_assignments",
    target_id: assignment.id,
    metadata: {
      facultyProfileId: input.facultyProfileId,
      subjectOfferingId: input.subjectOfferingId,
    },
  });

  return assignment;
}

/**
 * Lists assignments for a faculty profile.
 * @param {string} facultyProfileId
 * @param {any} [client]
 */
export async function listFacultyAssignmentsByProfile(facultyProfileId, client) {
  const { data, error } = await getClient(client)
    .from("faculty_assignments")
    .select("*")
    .eq("faculty_profile_id", facultyProfileId)
    .order("assigned_at", { ascending: false });
  return unwrap({ data, error }) || [];
}
