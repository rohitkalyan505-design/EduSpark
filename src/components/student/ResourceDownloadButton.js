"use client";

import { useState } from "react";

export default function ResourceDownloadButton({ resourceId, label = "Open file" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/content/resources/${resourceId}/signed-url`, { credentials: "same-origin" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not open file.");
      window.open(payload.data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err.message || "Could not open file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start">
      <button type="button" disabled={busy} onClick={open} className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:border-accent/40 disabled:opacity-60">
        {busy ? "Opening..." : label}
      </button>
      {error ? <span className="mt-1 text-xs text-red-700">{error}</span> : null}
    </div>
  );
}

