"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminAutoRefresh({ intervalMs = 15000 }) {
  const router = useRouter();
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      setLastUpdated(new Date());
    };

    const timer = window.setInterval(refresh, intervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onFocus = () => refresh();

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [router, intervalMs]);

  return (
    <span className="text-xs text-slate-500" aria-live="polite">
      Auto-refreshing{lastUpdated ? ` · Last updated ${lastUpdated.toLocaleTimeString()}` : ""}
    </span>
  );
}
