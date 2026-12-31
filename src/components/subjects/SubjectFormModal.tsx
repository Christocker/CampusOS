"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Select, Textarea } from "@/components/ui/Input";
import { SheetActions } from "@/components/ui/FormSheet";
import { Icon } from "@/components/ui/Icon";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createSubjectAction, updateSubjectAction } from "@/features/subjects/actions";
import { ClassTimeFields } from "@/components/schedule/ClassTimeFields";
import { parseOptionalClass } from "@/features/schedule/time";
import { SUBJECT_COLORS } from "@/lib/constants";
import type { Subject } from "@prisma/client";

export function SubjectFormModal({ onClose, subject }: { onClose: () => void; subject?: Subject }) {
  const { state, formAction, pending, sheet, close } = useFormSheet(
    subject ? updateSubjectAction.bind(null, subject.id) : createSubjectAction,
  );
  const [problem, setProblem] = useState<string | null>(null);

  // Checked here first, because a round trip would reset the form.
  const check = (e: FormEvent<HTMLFormElement>) => {
    const parsed = parseOptionalClass(new FormData(e.currentTarget));
    const wrong = parsed && "error" in parsed ? (parsed.error ?? null) : null;
    setProblem(wrong);
    if (wrong) e.preventDefault();
  };

  return (
    <Modal ref={sheet} onClose={onClose} title={subject ? "Edit subject" : "New subject"}>
      <form action={formAction} onSubmit={check} className="flex flex-col gap-4">
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" defaultValue={subject?.name} placeholder="e.g. DIGITAL ELECTRONICS" autoCapitalize="characters" maxLength={60} required />
          <FieldError errors={state.fieldErrors?.name} />
        </div>
        <div>
          <Label htmlFor="classCode">Class ID</Label>
          <Input id="classCode" name="classCode" defaultValue={subject?.classCode ?? ""} placeholder="e.g. 1111" autoCapitalize="characters" inputMode="numeric" maxLength={20} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="professor">Professor</Label>
            <Input id="professor" name="professor" defaultValue={subject?.professor ?? ""} placeholder="DR. SMITH" autoCapitalize="characters" maxLength={80} />
          </div>
          <div className="min-w-0">
            <Label htmlFor="semester">Semester</Label>
            <Select id="semester" name="semester" defaultValue={subject?.semester ?? ""}>
              <option value="">Select…</option>
              <option value="1st Sem">1st Sem</option>
              <option value="2nd Sem">2nd Sem</option>
              <option value="Special Term">Special Term</option>
            </Select>
          </div>
        </div>
        {!subject && (
          <>
            <ClassTimeFields />
            <p className="-mt-2 px-1 text-[13px] text-muted">Repeats every week in the Schedule of everyone enrolled. You can add or change times there.</p>
          </>
        )}
        <fieldset>
          <legend className="mb-2 px-1 text-[13px] font-medium text-muted">Color</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] justify-items-center gap-2">
            {SUBJECT_COLORS.map((c) => (
              <label key={c} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={c}
                  aria-label={c}
                  defaultChecked={(subject?.color ?? "#007AFF") === c}
                  className="peer absolute inset-0 opacity-0"
                />
                <span
                  className="press flex size-11 items-center justify-center rounded-full text-white opacity-90 shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.5),inset_0_-4px_8px_-3px_rgb(0_0_0/0.25)] peer-checked:opacity-100 peer-checked:ring-[3px] peer-checked:ring-ink/80 peer-checked:ring-offset-2 peer-checked:ring-offset-[var(--sheet-bg)] peer-focus-visible:ring-[3px] peer-focus-visible:ring-tint [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
                  style={{ backgroundColor: c }}
                >
                  <Icon name="check" strokeWidth={3.2} />
                </span>
              </label>
            ))}
          </div>
          <FieldError errors={state.fieldErrors?.color} />
        </fieldset>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={subject?.description ?? ""} placeholder="OPTIONAL" autoCapitalize="characters" maxLength={500} />
        </div>
        <FormError>{problem ?? state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={subject ? "Save changes" : "Create subject"} />
      </form>
    </Modal>
  );
}
