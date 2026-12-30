"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { showError } from "@/components/ui/AlertHost";
import { cn, formatDeadline } from "@/lib/utils";
import { toggleTaskCompleteAction } from "@/features/tasks/actions";
import { PRIORITY } from "@/lib/constants";
import type { Task, Subject } from "@prisma/client";

/** One row in a task list. Put several inside a `glass rows` container. */
export function TaskCard({
  task,
  completed: serverCompleted,
}: {
  task: Task & { subject?: Subject | null };
  completed: boolean;
}) {
  const [, start] = useTransition();
  const router = useRouter();

  // Optimistic override flips instantly; cleared once the server value agrees.
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const completed = optimistic ?? serverCompleted;
  useEffect(() => {
    if (optimistic !== null && optimistic === serverCompleted) setOptimistic(null);
  }, [optimistic, serverCompleted]);

  const toggle = () => {
    setOptimistic(!completed);
    start(async () => {
      const res = await toggleTaskCompleteAction(task.id);
      if (res?.error) {
        setOptimistic(null); // revert to server truth
        showError(res.error);
        return;
      }
      router.refresh();
    });
  };

  const priority = PRIORITY[task.priority];

  return (
    <div className="press-row relative flex items-center">
      <button
        type="button"
        onClick={toggle}
        aria-label={`${completed ? "Mark incomplete" : "Mark complete"}: ${task.title}`}
        aria-pressed={completed}
        className="flex min-h-[64px] shrink-0 items-center pl-4 pr-3"
      >
        <svg viewBox="0 0 26 26" className="size-[26px]" fill="none" aria-hidden="true">
          <circle
            cx="13"
            cy="13"
            r="11.75"
            className={cn(
              "transition-[fill,stroke] duration-200",
              completed ? "fill-[#00854A] stroke-[#00854A]" : "stroke-ink/30",
            )}
            strokeWidth="1.8"
          />
          <path d="m8 13.4 3.5 3.5 6.6-7.2" className="tick" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <Link href={`/tasks/${task.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-4">
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "line-clamp-2 text-[16px] font-medium leading-snug [overflow-wrap:anywhere] transition-colors duration-200",
              completed && "text-muted line-through decoration-muted/60",
            )}
          >
            {task.title}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            {task.subject && (
              <>
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: task.subject.color }} />
                <span className="truncate">{task.subject.name}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {/* Server and browser may format dates differently. */}
            <span className="shrink-0" suppressHydrationWarning>
              {formatDeadline(task.deadline)}
            </span>
          </span>
        </span>
        <span
          className={cn("shrink-0 text-[16px] font-bold tracking-tight", priority.className, completed && "opacity-40")}
          role="img"
          aria-label={`${priority.label} priority`}
          title={`${priority.label} priority`}
        >
          {priority.mark}
        </span>
      </Link>
    </div>
  );
}
