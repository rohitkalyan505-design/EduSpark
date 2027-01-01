import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { findProfileByEmail, findActiveRolesForProfile } from "@/server/repositories/userRepository";
import {
  createAcademicEntityService,
  listAcademicEntitiesService,
} from "@/server/services/academicAdminService";

const DEPARTMENTS = [
  { code: "CSE", name: "Computer Science and Engineering", displayOrder: 1 },
  { code: "ECE", name: "Electronics and Communication Engineering", displayOrder: 2 },
  { code: "CSM", name: "Computer Science and Engineering (AI & ML)", displayOrder: 3 },
  { code: "CSD", name: "Computer Science and Engineering (Data Science)", displayOrder: 4 },
];

const YEARS = [
  { yearNumber: 1, label: "1st Year", semesters: [1, 2] },
  { yearNumber: 2, label: "2nd Year", semesters: [3, 4] },
  { yearNumber: 3, label: "3rd Year", semesters: [5, 6] },
  { yearNumber: 4, label: "4th Year", semesters: [7, 8] },
];

async function getAdminContext(db) {
  const email = process.env.EDUSPARK_ADMIN_EMAIL || "rohitkalyan505@gmail.com";
  const profile = await findProfileByEmail(email, db);
  if (!profile || profile.account_status !== "active" || !profile.email_verified) {
    throw new Error(`Active verified admin profile not found for ${email}`);
  }
  const roles = await findActiveRolesForProfile(profile.id, db);
  if (!roles.some((r) => r.code === "admin")) {
    throw new Error(`Profile ${profile.id} does not hold the active admin role`);
  }
  return {
    uid: profile.firebase_uid,
    email: profile.email,
    emailVerified: true,
    profile,
    role: "admin",
  };
}

async function listAll(context, entity, filters = {}) {
  const result = await listAcademicEntitiesService({
    context,
    entity,
    query: { page: 1, pageSize: 100, filters },
  });
  return result.items || [];
}

async function main() {
  const db = getSupabaseAdminClient();
  const context = await getAdminContext(db);

  // 1. Institution: CMR Engineering College
  const institutions = await listAll(context, "institution");
  let institution = institutions.find(
    (row) => row.code === "CMREC" || row.name === "CMR Engineering College"
  );
  if (!institution) {
    const res = await createAcademicEntityService({
      context,
      entity: "institution",
      input: { code: "CMREC", name: "CMR Engineering College", isActive: true },
    });
    institution = res.item;
    console.log("Created institution:", institution.code, institution.name);
  } else {
    console.log("Existing institution:", institution.code, institution.name);
  }

  // 2. Known Departments: CSE, ECE, CSM, CSD
  const existingDepts = await listAll(context, "department", { institutionId: institution.id });
  for (const dept of DEPARTMENTS) {
    const found = existingDepts.find((row) => row.code === dept.code);
    if (!found) {
      const res = await createAcademicEntityService({
        context,
        entity: "department",
        input: {
          institutionId: institution.id,
          code: dept.code,
          name: dept.name,
          displayOrder: dept.displayOrder,
          isActive: true,
        },
      });
      console.log("Created department:", res.item.code, res.item.name);
    } else {
      console.log("Existing department:", found.code, found.name);
    }
  }

  // 3. Academic Programme: B.Tech
  const existingPrograms = await listAll(context, "academicProgram", {
    institutionId: institution.id,
  });
  let program = existingPrograms.find((row) => row.code === "BTECH");
  if (!program) {
    const res = await createAcademicEntityService({
      context,
      entity: "academicProgram",
      input: {
        institutionId: institution.id,
        code: "BTECH",
        name: "B.Tech",
        durationYears: 4,
        isActive: true,
      },
    });
    program = res.item;
    console.log("Created academic programme:", program.code, program.name);
  } else {
    console.log("Existing academic programme:", program.code, program.name);
  }

  // 4. B.Tech Years (1-4) and Semesters (1-8)
  const existingYears = await listAll(context, "academicYear", {
    academicProgramId: program.id,
  });
  for (const y of YEARS) {
    let yearRow = existingYears.find((row) => row.yearNumber === y.yearNumber);
    if (!yearRow) {
      const res = await createAcademicEntityService({
        context,
        entity: "academicYear",
        input: {
          academicProgramId: program.id,
          yearNumber: y.yearNumber,
          label: y.label,
        },
      });
      yearRow = res.item;
      console.log("Created academic year:", yearRow.label);
    } else {
      console.log("Existing academic year:", yearRow.label);
    }

    const existingSems = await listAll(context, "semester", { academicYearId: yearRow.id });
    for (const semNum of y.semesters) {
      const foundSem = existingSems.find((row) => row.semesterNumber === semNum);
      if (!foundSem) {
        const res = await createAcademicEntityService({
          context,
          entity: "semester",
          input: {
            academicYearId: yearRow.id,
            semesterNumber: semNum,
            label: `Semester ${semNum}`,
          },
        });
        console.log("Created semester:", res.item.label);
      } else {
        console.log("Existing semester:", foundSem.label);
      }
    }
  }

  console.log("Minimum legitimate CMR base academic catalog verified.");
}

main().catch((err) => {
  console.error("Failed to configure CMR base catalog:", err?.message || err);
  process.exit(1);
});
