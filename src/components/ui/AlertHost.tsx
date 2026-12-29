"use client";

import { useEffect, useRef, useState } from "react";
import { lockScroll } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

type Request = {
  id: number;
  title: string;
  message?: string;
  /** Label of the confirming button. Leave out for a plain OK alert. */
  confirm?: string;
  destructive?: boolean;
  resolve: (ok: boolean) => void;
};

let nextId = 0;
let show: ((request: Request) => void) | null = null;

/** iOS-style replacement for window.confirm(). */
export function confirmAlert(options: Omit<Request, "id" | "resolve">): Promise<boolean> {
  return new Promise((resolve) => (show ? show({ ...options, id: nextId++, resolve }) : resolve(false)));
}

/** iOS-style replacement for window.alert(). */
export function showError(message: string) {
  show?.({ id: nextId++, title: "That didn’t work", message, resolve: () => {} });
}

export function AlertHost() {
  const [queue, setQueue] = useState<Request[]>([]);
  useEffect(() => {
    show = (r) => setQueue((q) => [...q, r]);
    return () => {
      show = null;
    };
  }, []);
  const current = queue[0];
  if (!current) return null;
  return <AlertDialog request={current} key={current.id} onDone={() => setQueue((q) => q.slice(1))} />;
}

function AlertDialog({ request, onDone }: { request: Request; onDone: () => void }) {
  const el = useRef<HTMLDialogElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const d = el.current;
    if (d && !d.open) d.showModal();
    const unlock = lockScroll();
    return () => {
      unlock();
      d?.close();
    };
  }, []);

  const finish = (ok: boolean) => {
    const d = el.current;
    if (!d || done.current) return;
    done.current = true;
    d.dataset.closing = "";
    request.resolve(ok);
    d.animate({ opacity: 0, transform: "scale(0.96)" }, { duration: 160, easing: "ease-out", fill: "forwards" })
      .finished.catch(() => {})
      .then(onDone);
  };

  const button = "press min-h-[48px] flex-1 rounded-full px-4 text-[17px] font-semibold";
  return (
    <dialog
      ref={el}
      role="alertdialog"
      className="alert"
      aria-labelledby="alert-title"
      aria-describedby="alert-message"
      onCancel={(e) => {
        e.preventDefault();
        finish(false);
      }}
    >
      <div className="px-6 pb-5 pt-6">
        <h2 id="alert-title" className="text-[18px] font-bold leading-snug">
          {request.title}
        </h2>
        {request.message && (
          <p id="alert-message" className="mt-1.5 text-[15px] leading-snug text-muted">
            {request.message}
          </p>
        )}
      </div>
      <div className="flex gap-2.5 px-4 pb-4">
        <button type="button" autoFocus onClick={() => finish(false)} className={cn(button, "bg-ink/[0.08]")}>
          {request.confirm ? "Cancel" : "OK"}
        </button>
        {request.confirm && (
          <button
            type="button"
            onClick={() => finish(true)}
            className={cn(button, request.destructive ? "bg-danger/[0.14] text-danger" : "bg-brand/[0.14] text-tint")}
          >
            {request.confirm}
          </button>
        )}
      </div>
    </dialog>
  );
}
