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
        regulation_id: input.regulationId || null,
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
 * Finds the most recent faculty request (pending or rejected) by Firebase UID or email.
 * @param {{ firebaseUid?: string | null, email?: string | null }} identity
 * @param {any} [client]
 */
export async function findLatestFacultyRequest(identity, client) {
  const db = getClient(client);
  if (identity?.firebaseUid) {
    const { data, error } = await db
      .from("faculty_requests")
      .select("*")
      .eq("firebase_uid", identity.firebaseUid)
      .order("reviewed_at", { ascending: false, nullsFirst: true })
      .limit(1)
      .maybeSingle();
    const row = unwrap({ data, error });
    if (row) return row;
  }
  if (identity?.email) {
    const { data, error } = await db
      .from("faculty_requests")
      .select("*")
      .eq("email", identity.email.toLowerCase())
      .order("reviewed_at", { ascending: false, nullsFirst: true })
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
  let relinkedUid = false;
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
  } else if (
    input.relinkFirebaseUid === true &&
    request.firebase_uid &&
    profile.firebase_uid !== request.firebase_uid
  ) {
    const { data: relinked, error: relinkError } = await db
      .from("profiles")
      .update({ firebase_uid: request.firebase_uid })
      .eq("id", profile.id)
      .select("*")
      .single();
    if (relinkError) throw mapRepositoryError(relinkError);
    profile = relinked;
    relinkedUid = true;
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
    metadata: { profileId: profile.id, facultyRoleGranted: true, relinkedUid },
  });

  await db.from("notifications").insert({
    recipient_profile_id: profile.id,
    category: "approval",
    title: "Faculty access approved",
    message:
      "Your faculty access request has been approved for your department. You can now open the faculty workspace and upload academic resources for subjects in your department.",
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

/**
 * Lists all faculty profiles with their profile metadata and assignments for admin review.
 * @param {any} [client]
 */
export async function listAllFacultyProfilesWithAssignments(client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("faculty_profiles")
    .select(
      "*, profiles:profile_id ( id, firebase_uid, email, full_name, account_status ), faculty_assignments ( id, subject_offering_id, student_group_scope, can_view_student_progress, is_active, assigned_at )"
    )
    .order("approved_at", { ascending: false, nullsFirst: false });
  return unwrap({ data, error }) || [];
}

/**
 * Updates an existing faculty assignment (active toggle, group scope, or progress flag).
 * @param {{ assignmentId: string, isActive?: boolean, studentGroupScope?: string | null, canViewStudentProgress?: boolean, actorProfileId: string }} input
 * @param {any} [client]
 */
export async function updateFacultyAssignment(input, client) {
  const db = getClient(client);
  const changes = {};
  if (typeof input.isActive === "boolean") changes.is_active = input.isActive;
  if (input.studentGroupScope !== undefined) {
    changes.student_group_scope = input.studentGroupScope || null;
  }
  if (typeof input.canViewStudentProgress === "boolean") {
    changes.can_view_student_progress = input.canViewStudentProgress;
  }
  const { data, error } = await db
    .from("faculty_assignments")
    .update(changes)
    .eq("id", input.assignmentId)
    .select("*")
    .single();
  const assignment = unwrap({ data, error });

  await db.from("audit_logs").insert({
    actor_profile_id: input.actorProfileId,
    actor_role: "admin",
    action: "faculty_assignment_updated",
    target_table: "faculty_assignments",
    target_id: assignment.id,
    metadata: changes,
  });

  return assignment;
}

/**
 * Idempotently provisions an administrator profile and assigns the seeded
 * `admin` role. Used only by the trusted server-side bootstrap script.
 * Never exposed as a public route. Prevents duplicate profiles and roles.
 * @param {{
 *   firebaseUid: string,
 *   email: string,
 *   fullName: string,
 * }} input
 * @param {any} [client]
 * @returns {Promise<{ profile: any, created: boolean }>}
 */
export async function ensureAdminAccount(input, client) {
  const db = getClient(client);

  let profile = await findProfileByFirebaseUid(input.firebaseUid, db);
  let created = false;

  if (!profile) {
    profile = await findProfileByEmail(input.email, db);
    if (profile && profile.firebase_uid !== input.firebaseUid) {
      throw new RepositoryError(
        "conflict",
        "This email is already linked to a different Firebase identity."
      );
    }
  }

  if (!profile) {
    const { data, error } = await db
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
    if (error) throw mapRepositoryError(error);
    profile = data;
    created = true;
  } else {
    const updates = {};
    if (profile.account_status !== "active") updates.account_status = "active";
    if (profile.email_verified !== true) updates.email_verified = true;
    if (!profile.full_name && input.fullName) updates.full_name = input.fullName;
    if (Object.keys(updates).length > 0) {
      const { data, error } = await db
        .from("profiles")
        .update(updates)
        .eq("id", profile.id)
        .select("*")
        .maybeSingle();
      if (error) throw mapRepositoryError(error);
      profile = data || { ...profile, ...updates };
    }
  }

  const roleId = await getRoleIdByCode("admin", db);
  const { error: roleError } = await db.from("user_roles").upsert(
    {
      profile_id: profile.id,
      role_id: roleId,
      assigned_by: null,
      is_active: true,
    },
    { onConflict: "profile_id,role_id" }
  );
  if (roleError) throw mapRepositoryError(roleError);

  if (created) {
    await db.from("account_status_history").insert({
      profile_id: profile.id,
      previous_status: null,
      new_status: "active",
      reason: "Initial administrator provisioning (Phase 6.3)",
      changed_by: null,
    });
    await db.from("audit_logs").insert({
      actor_profile_id: profile.id,
      actor_role: "admin",
      action: "admin_account_provisioned",
      target_table: "profiles",
      target_id: profile.id,
      metadata: {
        firebaseUid: input.firebaseUid,
        email: input.email.toLowerCase(),
      },
    });
  }

  return { profile, created };
}

/**
 * Lists notifications for a profile, newest first.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function listNotificationsByProfile(profileId, client) {
  const { data, error } = await getClient(client)
    .from("notifications")
    .select("*")
    .eq("recipient_profile_id", profileId)
    .order("created_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

/**
 * Marks one notification as read.
 * @param {string} notificationId
 * @param {string} profileId
 * @param {any} [client]
 */
export async function markNotificationRead(notificationId, profileId, client) {
  const { data, error } = await getClient(client)
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_profile_id", profileId)
    .select("*")
    .maybeSingle();
  return unwrap({ data, error });
}

/**
 * Marks all notifications for a profile as read.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function markAllNotificationsRead(profileId, client) {
  const { error } = await getClient(client)
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_profile_id", profileId)
    .is("read_at", null);
  if (error) throw mapRepositoryError(error);
}

/**
 * Lists bookmarks for a profile with joined resource/question info.
 * @param {string} profileId
 * @param {any} [client]
 */
export async function listBookmarksByProfile(profileId, client) {
  const { data, error } = await getClient(client)
    .from("bookmarks")
    .select("*, resources ( id, title, resource_type ), questions ( id, prompt_text )")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

/**
 * Creates a bookmark for a resource or question.
 * @param {{ profileId: string, resourceId?: string | null, questionId?: string | null }} input
 * @param {any} [client]
 */
export async function createBookmark(input, client) {
  const { data, error } = await getClient(client)
    .from("bookmarks")
    .insert({
      profile_id: input.profileId,
      resource_id: input.resourceId || null,
      question_id: input.questionId || null,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

/**
 * Removes a bookmark owned by a profile.
 * @param {string} bookmarkId
 * @param {string} profileId
 * @param {any} [client]
 */
export async function deleteBookmark(bookmarkId, profileId, client) {
  const { error } = await getClient(client)
    .from("bookmarks")
    .delete()
    .eq("id", bookmarkId)
    .eq("profile_id", profileId);
  if (error) throw mapRepositoryError(error);
}

/**
 * Lists topic performance rows for a student profile.
 * @param {string} studentProfileId
 * @param {any} [client]
 */
export async function listTopicPerformanceByStudent(studentProfileId, client) {
  const { data, error } = await getClient(client)
    .from("topic_performance")
    .select("*, topics ( id, title, syllabus_unit_id )")
    .eq("student_profile_id", studentProfileId)
    .order("accuracy_pct", { ascending: true });
  return unwrap({ data, error }) || [];
}

/**
 * Lists learning recommendations for a student profile.
 * @param {string} studentProfileId
 * @param {any} [client]
 */
export async function listLearningRecommendationsByStudent(studentProfileId, client) {
  const { data, error } = await getClient(client)
    .from("learning_recommendations")
    .select("*, topics ( id, title )")
    .eq("student_profile_id", studentProfileId)
    .eq("is_resolved", false)
    .order("priority_score", { ascending: false });
  return unwrap({ data, error }) || [];
}

/**
 * Lists study plans for a student profile.
 * @param {string} studentProfileId
 * @param {any} [client]
 */
export async function listStudyPlansByStudent(studentProfileId, client) {
  const { data, error } = await getClient(client)
    .from("study_plans")
    .select("*")
    .eq("student_profile_id", studentProfileId)
    .order("created_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

/**
 * Lists study tasks for a plan.
 * @param {string} studyPlanId
 * @param {any} [client]
 */
export async function listStudyTasksByPlan(studyPlanId, client) {
  const { data, error } = await getClient(client)
    .from("study_tasks")
    .select("*")
    .eq("study_plan_id", studyPlanId)
    .order("scheduled_date", { ascending: true });
  return unwrap({ data, error }) || [];
}

export async function createNotification(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("notifications")
    .insert({
      recipient_profile_id: input.recipientProfileId,
      category: input.category || "system",
      title: input.title,
      message: input.message,
      action_url: input.actionUrl || null,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

