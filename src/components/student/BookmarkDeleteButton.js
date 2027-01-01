"use client";

import { useState } from "react";

export default function BookmarkDeleteButton({ bookmarkId, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/bookmarks/${bookmarkId}`, { method: "DELETE", credentials: "same-origin" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not remove bookmark.");
      window.location.reload();
    } catch (err) {
      setError(err.message || "Could not remove bookmark.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end">
      <button type="button" disabled={busy} onClick={remove} className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-60">
        {busy ? "Removing..." : "Remove"}
      </button>
      {error ? <span className="text-xs text-red-700">{error}</span> : null}
    </div>
  );
}

