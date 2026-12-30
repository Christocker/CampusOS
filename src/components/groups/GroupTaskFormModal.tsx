"use client";

import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Select, Textarea } from "@/components/ui/Input";
import { SheetActions, TimezoneField } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createGroupTaskAction } from "@/features/groups/actions";
import type { Subject } from "@prisma/client";

export function GroupTaskFormModal({
  onClose,
  groupId,
  subjects,
  defaultSubjectId,
}: {
  onClose: () => void;
  groupId: string;
  subjects: Subject[];
  defaultSubjectId: string | null;
}) {
  const { state, formAction, pending, sheet, close } = useFormSheet(createGroupTaskAction.bind(null, groupId));
  return (
    <Modal ref={sheet} onClose={onClose} title="New shared task">
      <form action={formAction} className="flex flex-col gap-4">
        <TimezoneField />
        <div>
          <Label htmlFor="gt-title">Title</Label>
          <Input id="gt-title" name="title" placeholder="e.g. EXPERIMENT 3" autoCapitalize="characters" maxLength={120} required />
          <FieldError errors={state.fieldErrors?.title} />
        </div>
        <div>
          <Label htmlFor="gt-desc">Description</Label>
          <Textarea id="gt-desc" name="description" placeholder="OPTIONAL" autoCapitalize="characters" maxLength={1000} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="gt-priority">Priority</Label>
            <Select id="gt-priority" name="priority" defaultValue="MEDIUM">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </Select>
          </div>
          <div className="min-w-0">
            <Label htmlFor="gt-status">Status</Label>
            <Select id="gt-status" name="status" defaultValue="NOT_STARTED">
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="COMPLETED">Completed</option>
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="gt-subject">Subject</Label>
          <Select id="gt-subject" name="subjectId" defaultValue={subjects.some((s) => s.id === defaultSubjectId) ? defaultSubjectId! : ""}>
            <option value="">None</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="gt-deadline">Deadline</Label>
          <Input id="gt-deadline" type="datetime-local" name="deadline" />
        </div>
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label="Create task" />
      </form>
    </Modal>
  );
}
