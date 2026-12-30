"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

const POLL_MS = 5000;
/** Phones check less often, to save battery and mobile data. */
const PHONE_POLL_MS = 15_000;

/**
 * Refreshes the page when anyone changes data. While the tab is visible it
 * asks the server for a small change counter and only re-renders when that
 * counter moves.
 */
export function useRealtimeRefresh() {
  const router = useRouter();
  const [, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    let checking = false;
    let lastVersion: string | null = null;

    const check = async () => {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const res = await fetch("/api/changes", { cache: "no-store" });
        // A signed-out request is redirected to the login page.
        if (!res.ok || res.redirected) return;
        const { version } = (await res.json()) as { version: string };
        if (cancelled) return;
        if (lastVersion !== null && version !== lastVersion) {
          startTransition(() => router.refresh());
        }
        lastVersion = version;
      } catch {
        // Live updates are a nice-to-have; never break the page if they fail.
      } finally {
        checking = false;
      }
    };

    void check();
    const timer = setInterval(check, window.matchMedia("(pointer: coarse)").matches ? PHONE_POLL_MS : POLL_MS);
    document.addEventListener("visibilitychange", check);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, startTransition]);
}
