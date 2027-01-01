"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon } from "@/components/icons/EduSparkIcons";

const SCROLL_THRESHOLD_PX = 80;

export default function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function updateVisibility() {
      const y =
        window.scrollY ||
        window.pageYOffset ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setVisible(y > SCROLL_THRESHOLD_PX);
    }

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  function scrollToTop() {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      className="fixed right-5 bottom-5 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-1 ring-white/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand focus-visible:ring-offset-2 sm:right-6 sm:bottom-6"
    >
      <ArrowUpIcon className="h-5 w-5" />
    </button>
  );
}
