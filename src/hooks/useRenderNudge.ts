"use client";

import { useEffect, useState } from "react";

/**
 * Works around a React bug (seen with Next 15.5): when a server action or
 * navigation response arrives, React can miss the signal that its data is
 * ready, leaving a form on "saving" forever although the save succeeded. Any
 * ordinary state update makes React retry, so do one shortly after each
 * response finishes. It is driven by finished requests, so it is free when idle.
 */
export function useRenderNudge() {
  const [, nudge] = useState(0);

  useEffect(() => {
    if (typeof PerformanceObserver === "undefined") return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const observer = new PerformanceObserver((list) => {
      const relevant = list
        .getEntriesByType("resource")
        .some((e) => (e as PerformanceResourceTiming).initiatorType === "fetch" && !e.name.includes("/api/"));
      if (!relevant) return;
      timers.forEach(clearTimeout);
      // The later ones cover slow phones that are still reading the response.
      timers = [30, 200, 1000].map((ms) => setTimeout(() => nudge((n) => n + 1), ms));
    });
    observer.observe({ type: "resource" });
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);
}
