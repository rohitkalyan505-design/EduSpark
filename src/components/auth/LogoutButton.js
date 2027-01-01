"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutFirebaseClient } from "@/lib/firebase/client";
import { clearHeaderSessionCache } from "@/lib/auth/sessionHeaderCache";
import { LogOutIcon } from "@/components/icons/EduSparkIcons";

export default function LogoutButton({ className }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // The server cookie clear is preferred; the redirect still happens.
    }
    clearHeaderSessionCache();
    await signOutFirebaseClient();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className={
        className ||
        "inline-flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-indigo-brand/30 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand disabled:opacity-60"
      }
    >
      <LogOutIcon className="h-4 w-4" />
      <span>{busy ? "Signing out..." : "Logout"}</span>
    </button>
  );
}
