"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/Icon";

export type SheetHandle = { close: () => void };

// Reference-count open sheets so closing the top one of a stack doesn't
// re-enable background scrolling early.
let openCount = 0;
export function lockScroll() {
  if (++openCount === 1) document.documentElement.style.overflow = "hidden";
  return () => {
    if (--openCount === 0) document.documentElement.style.overflow = "";
  };
}

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const isPhone = () => window.matchMedia("(max-width: 639px)").matches;

/**
 * Bottom sheet on phones, centred panel on larger screens. Mount it to open.
 * Built on <dialog>, which gives focus trapping, Escape and the top layer for
 * free. Dragging writes to the element directly, so React never re-renders
 * during a gesture. `ref.close()` plays the exit before calling `onClose`.
 */
export const Modal = forwardRef<
  SheetHandle,
  { onClose: () => void; title: string; description?: string; children: ReactNode }
>(function Modal({ onClose, title, description, children }, ref) {
  const el = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const close = useCallback(() => {
    const d = el.current;
    if (!d || closing.current) return;
    closing.current = true;
    d.dataset.closing = "";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const to = isPhone()
      ? { transform: "translate3d(0, 100%, 0)" }
      : { transform: "scale(0.96)", opacity: 0 };
    const exit = d.animate(to, { duration: reduce ? 1 : 240, easing: EASE, fill: "forwards" });
    // Browsers may pause animations in the background; never wait on one forever.
    void Promise.race([exit.finished.catch(() => {}), new Promise((r) => setTimeout(r, 400))]).then(() =>
      onCloseRef.current(),
    );
  }, []);

  useImperativeHandle(ref, () => ({ close }), [close]);

  useEffect(() => {
    const d = el.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const unlock = lockScroll();
    return () => {
      unlock();
      d.close();
    };
  }, []);

  // Drag the header down to dismiss.
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!isPhone() || closing.current || (e.target as Element).closest("button")) return;
    drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    el.current!.style.transition = "none";
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const raw = e.clientY - drag.current.y;
    // Pulling up is allowed a little, with resistance.
    drag.current.dy = raw > 0 ? raw : -Math.sqrt(-raw);
    el.current!.style.transform = `translate3d(0, ${Math.max(0, drag.current.dy)}px, 0)`;
  };
  const onPointerUp = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    const speed = g.dy / Math.max(1, e.timeStamp - g.t);
    if (g.dy > 120 || (g.dy > 24 && speed > 0.5)) return close();
    const d = el.current!;
    d.style.transition = `transform 0.4s ${EASE}`;
    d.style.transform = "";
  };

  return (
    <dialog
      ref={el}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <header
        className="relative shrink-0 cursor-grab touch-none select-none px-5 pb-3 pt-6 sm:cursor-default"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/20 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            {/* First focus target, so phones don't open the keyboard. */}
            <h2 tabIndex={-1} autoFocus className="text-[22px] font-bold tracking-tight">
              {title}
            </h2>
            {description && <p className="text-[15px] text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-ink/[0.08] text-muted"
          >
            <Icon name="x" className="size-[18px]" strokeWidth={2.8} />
          </button>
        </div>
      </header>
      <div className="sheet-body px-5 pt-1">
        {/* Padding sits inside, so a pinned Save bar can reach the very bottom. */}
        <div className="pb-[calc(24px+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </dialog>
  );
});
