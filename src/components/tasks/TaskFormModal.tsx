"use client";

import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Select, Textarea } from "@/components/ui/Input";
import { LocalDateInput, LocalTimeInput } from "@/components/ui/LocalDateInput";
import { SheetActions, TimezoneField } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createTaskAction, updateTaskAction } from "@/features/tasks/actions";
import type { SubjectOption } from "@/lib/constants";
import type { Task } from "@prisma/client";

export function TaskFormModal({ onClose, subjects, task }: { onClose: () => void; subjects: SubjectOption[]; task?: Task }) {
  const { state, formAction, pending, sheet, close } = useFormSheet(
    task ? updateTaskAction.bind(null, task.id) : createTaskAction,
  );

  return (
    <Modal ref={sheet} onClose={onClose} title={task ? "Edit task" : "New task"}>
      <form action={formAction} className="flex flex-col gap-4">
        <TimezoneField />
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={task?.title} placeholder="e.g. LAB REPORT" autoCapitalize="characters" maxLength={120} required />
          <FieldError errors={state.fieldErrors?.title} />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={task?.description ?? ""} placeholder="OPTIONAL DETAILS" autoCapitalize="characters" maxLength={1000} />
          <FieldError errors={state.fieldErrors?.description} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
          <div className="min-w-0">
            <Label htmlFor="subject">Subject</Label>
            <Select id="subject" name="subjectId" defaultValue={task?.subjectId ?? ""} required>
              <option value="">Select a subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.classCode ? `[${s.classCode}] ` : ""}
                  {s.name}
                </option>
              ))}
            </Select>
            <FieldError errors={state.fieldErrors?.subjectId} />
          </div>
          <div className="min-w-0">
            <Label htmlFor="priority">Priority</Label>
            <Select id="priority" name="priority" defaultValue={task?.priority ?? "MEDIUM"}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </Select>
            <FieldError errors={state.fieldErrors?.priority} />
          </div>
        </div>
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
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="deadlineDate">Deadline</Label>
            <LocalDateInput id="deadlineDate" name="deadlineDate" value={task?.deadline ?? null} />
          </div>
          <div className="min-w-0">
            <Label htmlFor="deadlineTime">Time (optional)</Label>
            <LocalTimeInput id="deadlineTime" name="deadlineTime" value={task?.deadline ?? null} />
          </div>
        </div>
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label={task ? "Save changes" : "Create task"} />
      </form>
    </Modal>
  );
}
