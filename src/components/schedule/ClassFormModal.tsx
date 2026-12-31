"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { Button } from "@/components/ui/Button";
import { FormError, Input, Label, Select } from "@/components/ui/Input";
import { SheetActions } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createClassAction, deleteClassAction, updateClassAction } from "@/features/schedule/actions";
import { DAYS, toInput, type ClassRow } from "@/features/schedule/time";
import { cn } from "@/lib/utils";
import type { SubjectOption } from "@/lib/constants";

/** Adds a weekly class on one or more days, or edits a single one. */
export function ClassFormModal({ onClose, subjects, row }: { onClose: () => void; subjects: SubjectOption[]; row?: ClassRow }) {
  const { state, formAction, pending, sheet, close } = useFormSheet(row ? updateClassAction.bind(null, row.id) : createClassAction);
  const [days, setDays] = useState<number[]>(row ? [row.day] : []);
  const [start, setStart] = useState(row ? toInput(row.startMinute) : "");
  const [end, setEnd] = useState(row ? toInput(row.endMinute) : "");
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const pick = (day: number) =>
    setDays((now) => (row ? [day] : now.includes(day) ? now.filter((d) => d !== day) : [...now, day]));

  // Checked here first, because a round trip would reset the form.
  const check = (e: FormEvent) => {
    const wrong = !days.length ? "Pick at least one day." : end <= start ? "End must be after the start." : null;
    setProblem(wrong);
    if (wrong) e.preventDefault();
  };

  const remove = async () => {
    if (!row) return;
    const ok = await confirmAlert({
      title: "Delete this class?",
      message: `Only the ${DAYS[row.day]} class is removed, for everyone in the subject. This can’t be undone.`,
      confirm: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setDeleting(true);
    const res = await deleteClassAction(row.id).catch(() => ({ error: "No connection. Please try again." }));
    setDeleting(false);
    if (res.error) return showError(res.error);
    router.refresh();
    close();
  };

  return (
    <Modal ref={sheet} onClose={onClose} title={row ? "Edit class" : "New class"}>
      <form action={formAction} onSubmit={check} className="flex flex-col gap-4" autoComplete="off">
        <p className="px-1 text-[13px] text-muted">Repeats every week. Everyone in the subject can see and change it.</p>
        <div>
          <Label htmlFor="class-subject">Subject</Label>
          <Select id="class-subject" name="subjectId" defaultValue={row?.subjectId ?? ""} required>
            <option value="">Select a subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.classCode ? `[${s.classCode}] ` : ""}
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <fieldset>
          <legend className="mb-1.5 px-1 text-[13px] font-medium text-muted">{row ? "Day" : "Days"}</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {DAYS.map((name, day) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={days.includes(day)}
                onClick={() => pick(day)}
                className={cn(
                  "press h-11 rounded-2xl text-[13px] font-semibold",
                  days.includes(day) ? "bg-[#00703C] text-white" : "bg-ink/[0.08] text-muted",
                )}
              >
                {name.slice(0, 3)}
              </button>
            ))}
          </div>
          {days.map((day) => (
            <input key={day} type="hidden" name="day" value={day} />
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="class-start">Starts</Label>
            <Input id="class-start" name="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <div className="min-w-0">
            <Label htmlFor="class-end">Ends</Label>
            <Input id="class-end" name="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </div>
        </div>
        <div>
          <Label htmlFor="class-room">Room (optional)</Label>
          <Input id="class-room" name="room" defaultValue={row?.room ?? ""} placeholder="e.g. ROOM 204" autoCapitalize="characters" maxLength={60} />
        </div>
        {row && (
          <Button type="button" variant="danger" loading={deleting} disabled={pending} onClick={remove}>
            Delete class
          </Button>
        )}
        <FormError>{problem ?? state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={row ? "Save changes" : "Add class"} />
      </form>
    </Modal>
  );
}
