"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { Button } from "@/components/ui/Button";
import { FormError, Label, Select } from "@/components/ui/Input";
import { SheetActions } from "@/components/ui/FormSheet";
import { ClassTimeFields } from "@/components/schedule/ClassTimeFields";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createClassAction, deleteClassAction, updateClassAction } from "@/features/schedule/actions";
import { DAYS, parseClass, type ClassRow } from "@/features/schedule/time";
import type { SubjectOption } from "@/lib/constants";

/** Adds a weekly class on one or more days, or edits a single one. */
export function ClassFormModal({ onClose, subjects, row }: { onClose: () => void; subjects: SubjectOption[]; row?: ClassRow }) {
  const { state, formAction, pending, sheet, close } = useFormSheet(row ? updateClassAction.bind(null, row.id) : createClassAction);
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  // Checked here first, because a round trip would reset the form.
  const check = (e: FormEvent<HTMLFormElement>) => {
    const parsed = parseClass(new FormData(e.currentTarget));
    setProblem("error" in parsed ? (parsed.error ?? null) : null);
    if ("error" in parsed) e.preventDefault();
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
        <ClassTimeFields row={row} required />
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
