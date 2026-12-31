"use client";

import { useState } from "react";
import { ItemFormModal } from "@/components/forms";
import { Icon } from "@/components/ui/Icon";
import { EVENT_TYPE, type SubjectOption } from "@/lib/constants";
import { cn, formatDeadline } from "@/lib/utils";
import type { EventRow } from "@/lib/items";

/** An exam or event in a list of tasks. Tapping it opens it for editing. */
export function EventCard({ event, past, subjects }: { event: EventRow; past: boolean; subjects: SubjectOption[] }) {
  const [open, setOpen] = useState(false);
  const { label, color: typeColor } = EVENT_TYPE[event.type];
  // Match the subject, as tasks do; the type color is for events without one.
  const color = event.subject?.color ?? typeColor;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press-row flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex size-[26px] shrink-0 items-center justify-center" style={{ color }}>
          <Icon name="calendar" className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("line-clamp-2 text-[16px] font-medium leading-snug [overflow-wrap:anywhere]", past && "text-muted")}>{event.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            {event.subject && (
              <>
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: event.subject.color }} />
                <span className="truncate">{event.subject.name}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {/* Server and browser may format dates differently. */}
            <span className="shrink-0" suppressHydrationWarning>
              {formatDeadline(event.start)}
            </span>
          </span>
        </span>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold" style={{ backgroundColor: `${color}26` }}>
          {label}
        </span>
      </button>
      {open && <ItemFormModal onClose={() => setOpen(false)} subjects={subjects} event={event} />}
    </>
  );
}
