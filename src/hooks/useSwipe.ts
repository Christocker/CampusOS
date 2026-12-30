"use client";

import { useRef, type TouchEvent } from "react";

const DISTANCE = 50;
/** Swipes from the very edge belong to the phone's own "back" gesture. */
const EDGE = 24;

/** Calls `onSwipe(1)` for a swipe to the left (next) and `onSwipe(-1)` for the right. */
export function useSwipe(onSwipe: (direction: 1 | -1) => void) {
  const from = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0]!;
      const usable = e.touches.length === 1 && t.clientX > EDGE && t.clientX < window.innerWidth - EDGE;
      from.current = usable ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      const start = from.current;
      const t = e.changedTouches[0];
      from.current = null;
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      if (Math.abs(dx) > DISTANCE && Math.abs(dx) > 1.5 * Math.abs(t.clientY - start.y)) onSwipe(dx < 0 ? 1 : -1);
    },
  };
}
