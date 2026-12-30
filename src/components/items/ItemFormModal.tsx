"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { Button } from "@/components/ui/Button";
import { FieldError, FormError, Input, Label, Select, Textarea } from "@/components/ui/Input";
import { LocalDateInput, LocalTimeInput } from "@/components/ui/LocalDateInput";
import { Segmented } from "@/components/ui/Segmented";
import { SheetActions, TimezoneField } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { deleteEventAction } from "@/features/calendar/actions";
import { createItemAction, updateEventItemAction, updateTaskItemAction } from "@/features/items/actions";
import type { SubjectOption } from "@/lib/constants";
import type { EventRow } from "@/lib/items";
import type { Task } from "@prisma/client";

export type ItemKind = "task" | "exam" | "event";

const KINDS = [
  { value: "task", label: "Task" },
  { value: "exam", label: "Exam" },
  { value: "event", label: "Event" },
] as const;

const TEXT: Record<ItemKind, { example: string; date: string; who: string }> = {
  task: { example: "e.g. LAB REPORT", date: "Deadline (optional)", who: "Everyone in the subject will see it." },
  exam: { example: "e.g. MIDTERM EXAM", date: "Exam date", who: "With a subject, everyone in it can see and change this. Without one, only you can." },
  event: { example: "e.g. INTRAMURALS", date: "Date", who: "With a subject, everyone in it can see and change this. Without one, only you can." },
};

/** Adds or edits a task, exam or event. Switching category keeps what was typed. */
export function ItemFormModal({
  onClose,
  subjects,
  defaultKind = "task",
  defaultDate,
  task,
  event,
}: {
  onClose: () => void;
  subjects: SubjectOption[];
  defaultKind?: ItemKind;
  defaultDate?: Date;
  task?: Task & { subject?: SubjectOption | null };
  event?: EventRow;
}) {
  const [kind, setKind] = useState<ItemKind>(event ? (event.type === "EXAM" ? "exam" : "event") : task ? "task" : defaultKind);
  const { state, formAction, pending, sheet, close } = useFormSheet(
    event ? updateEventItemAction.bind(null, event.id) : task ? updateTaskItemAction.bind(null, task.id) : createItemAction,
  );
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const existing = task ?? event;
  // Its subject may be one this person has since unenrolled from. Without it in
  // the list, saving would quietly take the item out of the subject.
  const current = existing?.subject;
  const options = current && !subjects.some((s) => s.id === current.id) ? [current, ...subjects] : subjects;
  const isTask = kind === "task";
  const text = TEXT[kind];
  const at = task?.deadline ?? event?.start ?? null;

  const remove = async () => {
    if (!event) return;
    const ok = await confirmAlert({ title: `Delete this ${kind}?`, message: event.subjectId ? "It will disappear for everyone in the subject. This can’t be undone." : "This can’t be undone.", confirm: "Delete", destructive: true });
    if (!ok) return;
    setDeleting(true);
    const res = await deleteEventAction(event.id).catch(() => ({ error: "No connection. Please try again." }));
    setDeleting(false);
    if (res.error) return showError(res.error);
    router.refresh();
    close();
  };

  return (
    <Modal ref={sheet} onClose={onClose} title={existing ? `Edit ${kind}` : `New ${kind}`}>
      <form action={formAction} className="flex flex-col gap-4" autoComplete="off">
        <TimezoneField />
        <input type="hidden" name="kind" value={kind} />
        {!task && (
          <div>
            <Segmented label="Category" options={event ? KINDS.slice(1) : KINDS} value={kind} onChange={setKind} />
            <p className="mt-1.5 px-1 text-[13px] text-muted">{text.who}</p>
          </div>
        )}
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={existing?.title} placeholder={text.example} autoCapitalize="characters" maxLength={120} required />
          <FieldError errors={state.fieldErrors?.title} />
        </div>
        <div>
          <Label htmlFor="subject">{isTask ? "Subject" : "Subject (optional)"}</Label>
          <Select id="subject" name="subjectId" defaultValue={existing?.subjectId ?? ""} required={isTask}>
            <option value="">{isTask ? "Select a subject" : "None"}</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.classCode ? `[${s.classCode}] ` : ""}
                {s.name}
              </option>
            ))}
          </Select>
          <FieldError errors={state.fieldErrors?.subjectId} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="date">{text.date}</Label>
            <LocalDateInput id="date" name="date" value={at ?? defaultDate ?? null} required={!isTask} />
          </div>
          <div className="min-w-0">
            <Label htmlFor="time">Time (optional)</Label>
            <LocalTimeInput id="time" name="time" value={event?.allDay ? null : at} />
          </div>
        </div>
        {(kind === "event" || event?.end) && (
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <Label htmlFor="endDate">Ends (optional)</Label>
              <LocalDateInput id="endDate" name="endDate" value={event?.end ?? null} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="endTime">End time</Label>
              <LocalTimeInput id="endTime" name="endTime" value={event?.allDay ? null : (event?.end ?? null)} />
            </div>
          </div>
        )}
        {isTask && (
          <div>
            <Label htmlFor="priority">Priority</Label>
            <Select id="priority" name="priority" defaultValue={task?.priority ?? "MEDIUM"}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </Select>
          </div>
        )}
        {task && (
          <div>
            <Label htmlFor="status">Status</Label>
            <Select id="status" name="status" defaultValue={task.status}>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="COMPLETED">Completed</option>
            </Select>
            <FieldError errors={state.fieldErrors?.status} />
          </div>
        )}
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={existing?.description ?? ""} placeholder="OPTIONAL DETAILS" autoCapitalize="characters" maxLength={1000} />
          <FieldError errors={state.fieldErrors?.description} />
        </div>
        {event && <p className="px-1 text-[13px] text-muted">Added by {event.user.name}</p>}
        {event && (
          <Button type="button" variant="danger" loading={deleting} disabled={pending} onClick={remove}>
            Delete {kind}
          </Button>
        )}
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={existing ? "Save changes" : `Add ${kind}`} />
      </form>
    </Modal>
  );
}
