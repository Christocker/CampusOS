"use client";

import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { useRenderNudge } from "@/hooks/useRenderNudge";

/** Renders nothing itself, so its updates never re-render the page. */
export function RealtimeProvider() {
  useRealtimeRefresh();
  useRenderNudge();
  return null;
}
