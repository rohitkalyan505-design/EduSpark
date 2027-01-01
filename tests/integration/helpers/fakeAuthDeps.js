/**
 * In-memory fake Firebase auth + Supabase repository used by integration tests.
 * It mirrors the repository contracts without any network or real credentials.
 */

let counter = 0;
function nextId() {
  counter += 1;
  return `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
}

export function createFakeAuthDeps(seed = {}) {
  const state = {
    profiles: new Map(),
    roles: [
      { id: 1, code: "student" },
      { id: 2, code: "faculty" },
      { id: 3, code: "admin" },
    ],
    userRoles: [],
    studentProfiles: new Map(),
    facultyProfiles: new Map(),
    facultyRequests: new Map(),
    facultyAssignments: new Map(),
    entitlements: new Map(),
    auditLogs: [],
    notifications: [],
  };

  const tokens = new Map();
  const sessions = new Map();
  const revokedUids = new Set();
  const revokedRefreshUids = [];

  function addProfile(profile, roleCode, extra = {}) {
    const row = {
      id: profile.id || nextId("profile"),
      firebase_uid: profile.firebase_uid,
      email: profile.email,
      full_name: profile.full_name || "Test User",
      account_status: profile.account_status || "active",
      email_verified: profile.email_verified ?? true,
      ...profile,
    };
    state.profiles.set(row.id, row);
    const role = state.roles.find((item) => item.code === roleCode);
    if (role) {
      state.userRoles.push({ profile_id: row.id, role_id: role.id, is_active: true });
    }
    if (roleCode === "student" || extra.studentProfile) {
      const student = {
        id: nextId("student"),
        profile_id: row.id,
        institution_id: "11111111-1111-4111-8111-111111111111",
        department_id: "22222222-2222-4222-8222-222222222222",
        academic_program_id: "33333333-3333-4333-8333-333333333333",
        regulation_id: "44444444-4444-4444-8444-444444444444",
        academic_year_id: "55555555-5555-4555-8555-555555555555",
        semester_id: "66666666-6666-4666-8666-666666666666",
        roll_number: null,
        ...extra.studentProfile,
      };
      state.studentProfiles.set(row.id, student);
    }
    if (roleCode === "faculty" || extra.facultyProfile) {
      const faculty = {
        id: nextId("faculty"),
        profile_id: row.id,
        institution_id: "11111111-1111-4111-8111-111111111111",
        primary_department_id: "22222222-2222-4222-8222-222222222222",
        designation: "Assistant Professor",
        approval_status: roleCode === "faculty" ? "approved" : "pending",
        approved_by: null,
        approved_at: null,
        ...extra.facultyProfile,
      };
      state.facultyProfiles.set(row.id, faculty);
    }
    return row;
  }

  function registerToken(token, decoded) {
    tokens.set(token, { ...decoded });
    sessions.set(`session::${token}`, { ...decoded });
  }

  const seedProfiles = seed.profiles || [
    {
      role: "student",
      token: "token-student",
      profile: {
        id: "profile-student",
        firebase_uid: "uid-student",
        email: "student@example.com",
        full_name: "Student One",
      },
    },
    {
      role: "faculty",
      token: "token-faculty",
      profile: {
        id: "profile-faculty",
        firebase_uid: "uid-faculty",
        email: "faculty@example.com",
        full_name: "Faculty One",
      },
    },
    {
      role: "admin",
      token: "token-admin",
      profile: {
        id: "profile-admin",
        firebase_uid: "uid-admin",
        email: "admin@example.com",
        full_name: "Admin One",
      },
    },
    {
      role: "faculty",
      token: "token-pending-faculty",
      profile: {
        id: "profile-pending-faculty",
        firebase_uid: "uid-pending-faculty",
        email: "pending@example.com",
        full_name: "Pending Faculty",
      },
      extra: { facultyProfile: { approval_status: "pending" } },
    },
    {
      role: "faculty",
      token: "token-rejected-faculty",
      profile: {
        id: "profile-rejected-faculty",
        firebase_uid: "uid-rejected-faculty",
        email: "rejected@example.com",
        full_name: "Rejected Faculty",
      },
      extra: { facultyProfile: { approval_status: "rejected" } },
    },
    {
      role: "student",
      token: "token-suspended",
      profile: {
        id: "profile-suspended",
        firebase_uid: "uid-suspended",
        email: "suspended@example.com",
        full_name: "Suspended Student",
        account_status: "suspended",
      },
    },
  ];

  for (const entry of seedProfiles) {
    const profile = addProfile(entry.profile, entry.role, entry.extra);
    registerToken(entry.token, {
      uid: profile.firebase_uid,
      email: profile.email,
      email_verified: profile.email_verified !== false,
    });
  }

  const auth = {
    async verifyIdToken(token) {
      if (token === "token-unverified") {
        return {
          uid: "uid-unverified",
          email: "unverified@example.com",
          email_verified: false,
        };
      }
      if (token === "token-new-user") {
        return {
          uid: "uid-new-user",
          email: "new@example.com",
          email_verified: true,
        };
      }
      const decoded = tokens.get(token);
      if (!decoded) {
        throw Object.assign(new Error("invalid token"), { code: "auth/invalid-id-token" });
      }
      if (revokedUids.has(decoded.uid)) {
        throw Object.assign(new Error("revoked"), { code: "auth/revoked-id-token" });
      }
      return decoded;
    },
    async verifySessionCookie(cookie) {
      const decoded = sessions.get(cookie);
      if (!decoded) {
        throw Object.assign(new Error("invalid cookie"), {
          code: "auth/session-cookie-invalid",
        });
      }
      if (revokedUids.has(decoded.uid)) {
        throw Object.assign(new Error("revoked"), {
          code: "auth/session-cookie-revoked",
        });
      }
      return decoded;
    },
    async createSessionCookie(idToken, options) {
      const decoded = await auth.verifyIdToken(idToken);
      const value = `session::${idToken}`;
      sessions.set(value, decoded);
      auth.lastSessionOptions = options;
      return value;
    },
    async revokeRefreshTokens(uid) {
      revokedRefreshUids.push(uid);
      revokedUids.add(uid);
    },
  };

  const repo = {
    async findProfileByFirebaseUid(uid) {
      for (const profile of state.profiles.values()) {
        if (profile.firebase_uid === uid) return { ...profile };
      }
      return null;
    },
    async findProfileByEmail(email) {
      const normalized = String(email).toLowerCase();
      for (const profile of state.profiles.values()) {
        if (profile.email.toLowerCase() === normalized) return { ...profile };
      }
      return null;
    },
    async findActiveRolesForProfile(profileId) {
      const rows = state.userRoles.filter(
        (row) => row.profile_id === profileId && row.is_active
      );
      return rows
        .map((row) => state.roles.find((role) => role.id === row.role_id))
        .filter(Boolean)
        .map((role) => ({ code: role.code }));
    },
    async findStudentProfile(profileId) {
      const row = state.studentProfiles.get(profileId);
      return row ? { ...row } : null;
    },
    async findFacultyProfile(profileId) {
      const row = state.facultyProfiles.get(profileId);
      return row ? { ...row } : null;
    },
    async findFacultyProfileById(facultyProfileId) {
      for (const row of state.facultyProfiles.values()) {
        if (row.id === facultyProfileId) return { ...row };
      }
      return null;
    },
    async findActiveEntitlement(profileId) {
      return state.entitlements.get(profileId) || null;
    },
    async updateProfileEmailVerified(profileId, verified) {
      const profile = state.profiles.get(profileId);
      if (!profile) return null;
      profile.email_verified = verified;
      return { ...profile };
    },
    async createStudentAccount(input) {
      for (const profile of state.profiles.values()) {
        if (profile.firebase_uid === input.firebaseUid || profile.email === input.email) {
          throw Object.assign(new Error("duplicate"), { category: "conflict" });
        }
      }
      const profile = addProfile(
        {
          firebase_uid: input.firebaseUid,
          email: input.email.toLowerCase(),
          full_name: input.fullName,
          account_status: "active",
          email_verified: true,
        },
        "student"
      );
      const student = {
        id: state.studentProfiles.get(profile.id).id,
        profile_id: profile.id,
        institution_id: input.institutionId,
        department_id: input.departmentId,
        academic_program_id: input.academicProgramId,
        regulation_id: input.regulationId,
        academic_year_id: input.academicYearId,
        semester_id: input.semesterId,
        roll_number: input.rollNumber || null,
        consent_accepted_at: new Date().toISOString(),
      };
      state.studentProfiles.set(profile.id, student);
      return { profile, studentProfile: student };
    },
    async createFacultyRequest(input) {
      const request = {
        id: nextId("request"),
        firebase_uid: input.firebaseUid || null,
        email: input.email.toLowerCase(),
        full_name: input.fullName,
        institution_id: input.institutionId,
        department_id: input.departmentId,
        designation: input.designation || null,
        notes: input.notes || null,
        request_status: "pending",
        reviewed_by: null,
        reviewed_at: null,
        rejection_reason: null,
      };
      state.facultyRequests.set(request.id, request);
      return { ...request };
    },
    async findPendingFacultyRequest(identity) {
      for (const request of state.facultyRequests.values()) {
        if (request.request_status !== "pending") continue;
        if (identity.firebaseUid && request.firebase_uid === identity.firebaseUid) {
          return { ...request };
        }
        if (identity.email && request.email === identity.email.toLowerCase()) {
          return { ...request };
        }
      }
      return null;
    },
    async findLatestFacultyRequest(identity) {
      for (const request of state.facultyRequests.values()) {
        if (identity?.firebaseUid && request.firebase_uid === identity.firebaseUid) {
          return { ...request };
        }
        if (identity?.email && request.email === identity.email.toLowerCase()) {
          return { ...request };
        }
      }
      return null;
    },
    async findFacultyRequestById(id) {
      const request = state.facultyRequests.get(id);
      return request ? { ...request } : null;
    },
    async listFacultyRequests(filters = {}) {
      return [...state.facultyRequests.values()]
        .filter((request) => !filters.status || request.request_status === filters.status)
        .map((request) => ({ ...request }));
    },
    async approveFacultyRequest({ request, actorProfileId }) {
      let profile = null;
      for (const row of state.profiles.values()) {
        if (
          (request.firebase_uid && row.firebase_uid === request.firebase_uid) ||
          row.email.toLowerCase() === request.email.toLowerCase()
        ) {
          profile = row;
          break;
        }
      }
      if (!profile) {
        profile = addProfile(
          {
            firebase_uid: request.firebase_uid,
            email: request.email.toLowerCase(),
            full_name: request.full_name,
            account_status: "active",
            email_verified: false,
          },
          "student"
        );
      }
      const facultyRole = state.roles.find((role) => role.code === "faculty");
      if (
        !state.userRoles.some(
          (row) => row.profile_id === profile.id && row.role_id === facultyRole.id
        )
      ) {
        state.userRoles.push({
          profile_id: profile.id,
          role_id: facultyRole.id,
          is_active: true,
        });
      }
      const faculty = {
        id: state.facultyProfiles.get(profile.id)?.id || nextId("faculty"),
        profile_id: profile.id,
        institution_id: request.institution_id,
        primary_department_id: request.department_id,
        designation: request.designation || null,
        approval_status: "approved",
        approved_by: actorProfileId,
        approved_at: new Date().toISOString(),
      };
      state.facultyProfiles.set(profile.id, faculty);
      const updated = {
        ...state.facultyRequests.get(request.id),
        request_status: "approved",
        reviewed_by: actorProfileId,
        reviewed_at: new Date().toISOString(),
        rejection_reason: null,
      };
      state.facultyRequests.set(request.id, updated);
      state.auditLogs.push({ action: "faculty_request_approved", target_id: request.id });
      state.notifications.push({ recipient_profile_id: profile.id, category: "approval" });
      return { request: { ...updated }, profile: { ...profile } };
    },
    async rejectFacultyRequest({ request, actorProfileId, rejectionReason }) {
      const updated = {
        ...state.facultyRequests.get(request.id),
        request_status: "rejected",
        reviewed_by: actorProfileId,
        reviewed_at: new Date().toISOString(),
        rejection_reason: rejectionReason,
      };
      state.facultyRequests.set(request.id, updated);
      state.auditLogs.push({ action: "faculty_request_rejected", target_id: request.id });
      return { request: { ...updated } };
    },
    async createFacultyAssignment(input) {
      for (const row of state.facultyAssignments.values()) {
        if (
          row.faculty_profile_id === input.facultyProfileId &&
          row.subject_offering_id === input.subjectOfferingId
        ) {
          throw Object.assign(new Error("duplicate assignment"), { category: "conflict" });
        }
      }
      const assignment = {
        id: nextId("assignment"),
        faculty_profile_id: input.facultyProfileId,
        subject_offering_id: input.subjectOfferingId,
        student_group_scope: input.studentGroupScope || null,
        can_view_student_progress: Boolean(input.canViewStudentProgress),
        is_active: true,
        assigned_by: input.actorProfileId,
      };
      state.facultyAssignments.set(assignment.id, assignment);
      state.auditLogs.push({ action: "faculty_assignment_created", target_id: assignment.id });
      return { ...assignment };
    },
    async listFacultyAssignmentsByProfile(facultyProfileId) {
      return [...state.facultyAssignments.values()]
        .filter((row) => row.faculty_profile_id === facultyProfileId)
        .map((row) => ({ ...row }));
    },
    async ensureAdminAccount(input) {
      let profile = null;
      for (const row of state.profiles.values()) {
        if (row.firebase_uid === input.firebaseUid) {
          profile = row;
          break;
        }
      }
      if (!profile) {
        for (const row of state.profiles.values()) {
          if (row.email.toLowerCase() === input.email.toLowerCase()) {
            profile = row;
            break;
          }
        }
        if (profile && profile.firebase_uid !== input.firebaseUid) {
          throw Object.assign(new Error("conflict"), { category: "conflict" });
        }
      }
      let created = false;
      if (!profile) {
        profile = addProfile(
          {
            firebase_uid: input.firebaseUid,
            email: input.email.toLowerCase(),
            full_name: input.fullName,
            account_status: "active",
            email_verified: true,
          },
          "admin"
        );
        created = true;
      } else {
        profile.account_status = "active";
        profile.email_verified = true;
        if (!profile.full_name) profile.full_name = input.fullName;
      }
      const adminRole = state.roles.find((role) => role.code === "admin");
      const existingRole = state.userRoles.find(
        (row) => row.profile_id === profile.id && row.role_id === adminRole.id
      );
      if (!existingRole) {
        state.userRoles.push({
          profile_id: profile.id,
          role_id: adminRole.id,
          is_active: true,
        });
      } else {
        existingRole.is_active = true;
      }
      if (created) {
        state.auditLogs.push({
          action: "admin_account_provisioned",
          target_table: "profiles",
          target_id: profile.id,
        });
      }
      return { profile: { ...profile }, created };
    },
  };

  const academicRepo = {
    async listActiveAcademicStructure() {
      return {
        institutions: [
          { id: "11111111-1111-4111-8111-111111111111", code: "CMREC", name: "CMR Engineering College" },
        ],
        departments: [
          {
            id: "22222222-2222-4222-8222-222222222222",
            institution_id: "11111111-1111-4111-8111-111111111111",
            code: "CSE",
            name: "Computer Science and Engineering",
            display_order: 1,
          },
        ],
        academicPrograms: [
          {
            id: "33333333-3333-4333-8333-333333333333",
            institution_id: "11111111-1111-4111-8111-111111111111",
            code: "BTECH",
            name: "B.Tech",
            duration_years: 4,
          },
        ],
        regulations: seed.withoutRegulations
          ? []
          : [
              {
                id: "44444444-4444-4444-8444-444444444444",
                institution_id: "11111111-1111-4111-8111-111111111111",
                academic_program_id: "33333333-3333-4333-8333-333333333333",
                code: "R22",
                name: "Regulation 2022",
                effective_from_year: 2022,
              },
            ],
        academicYears: [
          {
            id: "55555555-5555-4555-8555-555555555555",
            academic_program_id: "33333333-3333-4333-8333-333333333333",
            year_number: 1,
            label: "1st Year",
          },
        ],
        semesters: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            academic_year_id: "55555555-5555-4555-8555-555555555555",
            semester_number: 1,
            label: "Semester 1",
          },
        ],
      };
    },
  };

  return {
    deps: { auth, repo, academicRepo },
    state,
    tokens,
    sessions,
    revokedRefreshUids,
  };
}

export function jsonRequest(url, { method = "POST", body, token, cookie } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = `eduspark_session=${cookie}`;
  return new Request(`http://localhost${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function readJson(response) {
  return response.json();
}
