import { getFirebaseAdminAuth } from "@/server/firebase/admin";
import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { ensureAdminAccount } from "@/server/repositories/userRepository";

function getArg(name) {
  const idx = process.argv.indexOf(name);
  return idx >= 0 ? process.argv[idx + 1] : null;
}

const email = getArg("--email");
const fullName = getArg("--name") || "Administrator";

if (!email) {
  console.error("Usage: node scripts/provision-admin.mjs --email <admin@example.com> [--name \"Full Name\"]");
  process.exit(1);
}

async function main() {
  const auth = getFirebaseAdminAuth();
  const db = getSupabaseAdminClient();

  // Look up the Firebase user by email.
  let firebaseUser;
  try {
    firebaseUser = await auth.getUserByEmail(email);
  } catch (e) {
    console.error("Firebase user not found for email. Create the user in Firebase Console first.");
    console.error("Error:", e?.code || e?.message);
    process.exit(1);
  }

  if (!firebaseUser.emailVerified) {
    console.error("The Firebase user's email is not verified. Complete email verification first.");
    process.exit(1);
  }
  if (firebaseUser.disabled) {
    console.error("The Firebase user is disabled.");
    process.exit(1);
  }

  const uid = firebaseUser.uid;
  console.log("Firebase user found. uid=" + uid + " verified=" + firebaseUser.emailVerified);

  // Count existing admins before.
  const { data: adminRole } = await db.from("roles").select("id").eq("code", "admin").maybeSingle();
  const { data: existingAdmins } = await db
    .from("user_roles")
    .select("profile_id")
    .eq("role_id", adminRole.id)
    .eq("is_active", true);
  const beforeCount = Array.isArray(existingAdmins) ? existingAdmins.length : 0;
  console.log("Existing active admin profiles before: " + beforeCount);

  const { profile, created } = await ensureAdminAccount(
    { firebaseUid: uid, email: firebaseUser.email, fullName },
    db
  );

  console.log("Profile id=" + profile.id + " created=" + created);
  console.log("account_status=" + profile.account_status + " email_verified=" + profile.email_verified);

  // Count after.
  const { data: afterAdmins } = await db
    .from("user_roles")
    .select("profile_id")
    .eq("role_id", adminRole.id)
    .eq("is_active", true);
  const afterCount = Array.isArray(afterAdmins) ? afterAdmins.length : 0;
  console.log("Existing active admin profiles after: " + afterCount);

  // Verify role resolves.
  const { data: roleRows } = await db
    .from("user_roles")
    .select("roles(code)")
    .eq("profile_id", profile.id)
    .eq("is_active", true);
  const codes = (roleRows || []).map((r) => (Array.isArray(r.roles) ? r.roles[0]?.code : r.roles?.code));
  console.log("Roles for profile: " + JSON.stringify(codes));
  if (!codes.includes("admin")) {
    console.error("Admin role was not assigned.");
    process.exit(1);
  }

  console.log("Provisioning complete.");
}

main().catch((e) => {
  console.error("Provisioning failed:", e?.code || e?.message || e);
  process.exit(1);
});
