"use client";

import { useCallback, useEffect, useState } from "react";

export default function AdminSettingsPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/v1/admin/settings", { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not load settings.");
      setItems(payload.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => { await Promise.resolve(); load(); })();
  }, [load]);

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      void load();
    };
    const timer = window.setInterval(poll, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onFocus = () => void load();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    let parsedValue = value;
    try {
      parsedValue = JSON.parse(value);
    } catch {
      // Keep as string when not valid JSON.
    }
    try {
      const response = await fetch("/api/v1/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ key, value: parsedValue, description: description || undefined }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error?.message || "Could not save setting.");
      setMessage(`Saved setting ${key}.`);
      setKey("");
      setValue("");
      setDescription("");
      await load();
    } catch (err) {
      setError(err.message || "Could not save setting.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div> : null}
      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div> : null}

      <form onSubmit={submit} className="space-y-3 rounded-xl border border-border-subtle bg-background p-5">
        <h2 className="text-base font-bold text-primary">Add or update a setting</h2>
        <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="Setting key" className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm" />
        <textarea value={value} onChange={(e) => setValue(e.target.value)} placeholder='Value (JSON or text)' className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm" rows={3} />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="w-full rounded-lg border border-border-subtle px-3 py-2 text-sm" />
        <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? "Saving..." : "Save setting"}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-600">Loading settings...</p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-4 text-sm text-slate-600">No platform settings configured.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.key} className="rounded-xl border border-border-subtle bg-background p-4 text-sm">
              <p className="font-semibold text-primary">{item.key}</p>
              <pre className="mt-2 overflow-x-auto rounded bg-surface p-2 text-xs text-slate-700">{JSON.stringify(item.value, null, 2)}</pre>
              {item.description ? <p className="mt-2 text-slate-600">{item.description}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

