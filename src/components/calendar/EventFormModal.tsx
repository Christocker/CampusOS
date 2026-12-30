"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Select, Switch, Textarea } from "@/components/ui/Input";
import { LocalDateInput, LocalTimeInput } from "@/components/ui/LocalDateInput";
import { SheetActions, TimezoneField } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createEventAction, updateEventAction } from "@/features/calendar/actions";
import { cn } from "@/lib/utils";
import type { SubjectOption } from "@/lib/constants";
import type { CalendarEvent } from "@prisma/client";

export function EventFormModal({
  onClose,
  subjects,
  defaultStart,
  event,
}: {
  onClose: () => void;
  subjects: SubjectOption[];
  defaultStart?: Date;
  event?: CalendarEvent;
}) {
  const { state, formAction, pending, sheet, close } = useFormSheet(
    event ? updateEventAction.bind(null, event.id) : createEventAction,
  );
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const start = event ? new Date(event.start) : (defaultStart ?? null);
  const end = event?.end ? new Date(event.end) : null;
  // Times are hidden, not unmounted, so typed values survive toggling.
  const time = cn("min-w-0", allDay && "hidden");

  return (
    <Modal ref={sheet} onClose={onClose} title={event ? "Edit event" : "New event"}>
      <form action={formAction} className="flex flex-col gap-4" autoComplete="off">
        <TimezoneField />
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={event?.title} placeholder="e.g. MIDTERM EXAM" autoCapitalize="characters" maxLength={120} required />
          <FieldError errors={state.fieldErrors?.title} />
        </div>
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <div className="min-w-0">
            <Label htmlFor="type">Type</Label>
            <Select id="type" name="type" defaultValue={event?.type ?? "EVENT"}>
              <option value="EVENT">Event</option>
              <option value="TASK">Task</option>
              <option value="DEADLINE">Deadline</option>
              <option value="EXAM">Exam</option>
            </Select>
          </div>
          <div className="min-w-0">
            <Label htmlFor="subject">Subject</Label>
            <Select id="subject" name="subjectId" defaultValue={event?.subjectId ?? ""}>
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label className="glass flex min-h-[54px] cursor-pointer items-center justify-between px-4 text-[16px] font-medium">
          All day
          <Switch name="allDay" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
        </label>
        <div>
          <Label htmlFor="startDate">Starts</Label>
          <div className={cn("grid gap-3", !allDay && "grid-cols-2")}>
            <LocalDateInput id="startDate" name="startDate" value={start} required />
            <div className={time}>
              <LocalTimeInput name="startTime" value={start} label="Start time" />
            </div>
          </div>
        </div>
        <div>
          <Label htmlFor="endDate">Ends (optional)</Label>
          <div className={cn("grid gap-3", !allDay && "grid-cols-2")}>
            <LocalDateInput id="endDate" name="endDate" value={end} />
            <div className={time}>
              <LocalTimeInput name="endTime" value={end} label="End time" />
            </div>
          </div>
          <p className="mt-1.5 px-1 text-[13px] text-muted">Leave blank for a single date with no end.</p>
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={event?.description ?? ""} placeholder="OPTIONAL" autoCapitalize="characters" maxLength={1000} />
        </div>
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={event ? "Save changes" : "Create event"} />
      </form>
    </Modal>
  );
}
