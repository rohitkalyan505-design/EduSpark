"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutFirebaseClient } from "@/lib/firebase/client";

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
        "rounded-lg border border-border-subtle bg-background px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
      }
    >
      {busy ? "Signing out..." : "Logout"}
    </button>
  );
}
