"use client";

import { startTransition, useState, type FormEvent } from "react";
import { MemberPicker, type Person } from "@/components/groups/MemberPicker";
import { confirmAlert } from "@/components/ui/AlertHost";
import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Select, Textarea } from "@/components/ui/Input";
import { SheetActions } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createGroupAction, updateGroupAction } from "@/features/groups/actions";
import type { SubjectOption } from "@/lib/constants";
import type { Group } from "@prisma/client";

export type EditableGroup = Pick<Group, "id" | "name" | "description" | "ownerId" | "subjectId"> & {
  subject: SubjectOption | null;
  members: Person[];
};

const names = (people: Person[]) => people.map((p) => p.name).join(", ");

/** Creates a group, or edits one. Any member may edit, after confirming. */
export function GroupFormModal({
  onClose,
  subjects,
  group,
}: {
  onClose: () => void;
  subjects: SubjectOption[];
  group?: EditableGroup;
}) {
  const { state, formAction, pending, sheet, close } = useFormSheet(group ? updateGroupAction.bind(null, group.id) : createGroupAction);
  // Who was in the group when this opened, so people added meanwhile are kept.
  const [before] = useState(group?.members ?? []);
  const [members, setMembers] = useState(before);
  // The group's subject may be one this member isn't enrolled in.
  const options = group?.subject && !subjects.some((s) => s.id === group.subjectId) ? [group.subject, ...subjects] : subjects;

  const added = members.filter((m) => !before.some((b) => b.id === m.id));
  const removed = before.filter((b) => !members.some((m) => m.id === b.id));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const form = new FormData(e.currentTarget);
    if (group) {
      const ok = await confirmAlert({
        title: "Save these changes?",
        message: [
          "Everyone in the group will see them.",
          added.length > 0 && `Adding: ${names(added)}.`,
          removed.length > 0 && `Removing: ${names(removed)}.`,
        ]
          .filter(Boolean)
          .join(" "),
        confirm: "Save",
      });
      if (!ok) return;
    }
    startTransition(() => formAction(form));
  };

  return (
    <Modal ref={sheet} onClose={onClose} title={group ? "Edit group" : "New group"}>
      <form onSubmit={submit} className="flex flex-col gap-4" autoComplete="off">
        <div>
          <Label htmlFor="name">Group name</Label>
          <Input id="name" name="name" defaultValue={group?.name} placeholder="e.g. ECET315 STUDY GROUP" autoCapitalize="characters" maxLength={60} required />
          <FieldError errors={state.fieldErrors?.name} />
        </div>
        <div>
          <Label htmlFor="group-subject">Subject</Label>
          <Select id="group-subject" name="subjectId" defaultValue={group?.subjectId ?? ""}>
            <option value="">None</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.classCode ? `[${s.classCode}] ` : ""}
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div role="group" aria-label="Members">
          <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">
            {group ? `Members (${members.length})` : `Members (you${members.length ? ` + ${members.length}` : ""})`}
          </p>
          <MemberPicker
            selected={members}
            ownerId={group?.ownerId}
            onChange={setMembers}
          />
          {added.map((p) => (
            <input key={p.id} type="hidden" name="add" value={p.id} />
          ))}
          {removed.map((p) => (
            <input key={p.id} type="hidden" name="remove" value={p.id} />
          ))}
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={group?.description ?? ""} placeholder="WHAT IS THIS GROUP FOR?" autoCapitalize="characters" maxLength={500} />
        </div>
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={group ? "Save changes" : "Create group"} />
      </form>
    </Modal>
  );
}
