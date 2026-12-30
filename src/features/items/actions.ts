"use server";

import { createEventAction, updateEventAction } from "@/features/calendar/actions";
import { createTaskAction, updateTaskAction } from "@/features/tasks/actions";
import type { ActionState } from "@/features/shared/validations";

/**
 * One form covers tasks, exams and events. It sends the same field names for
 * all of them; these hand them to the right action, which does every check.
 */
function asTask(form: FormData) {
  form.set("deadlineDate", form.get("date") ?? "");
  form.set("deadlineTime", form.get("time") ?? "");
  return form;
}

function asEvent(form: FormData) {
  form.set("type", form.get("kind") === "exam" ? "EXAM" : "EVENT");
  form.set("startDate", form.get("date") ?? "");
  form.set("startTime", form.get("time") ?? "");
  // No time means it lasts the whole day.
  if (form.get("time")) form.delete("allDay");
  else form.set("allDay", "on");
  return form;
}

export async function createItemAction(prev: ActionState, form: FormData): Promise<ActionState> {
  const kind = form.get("kind");
  if (kind === "task") return createTaskAction(prev, asTask(form));
  if (kind === "exam" || kind === "event") return createEventAction(prev, asEvent(form));
  return { error: "Choose task, exam or event." };
}

export async function updateTaskItemAction(id: string, prev: ActionState, form: FormData): Promise<ActionState> {
  return updateTaskAction(id, prev, asTask(form));
}

export async function updateEventItemAction(id: string, prev: ActionState, form: FormData): Promise<ActionState> {
  return updateEventAction(id, prev, asEvent(form));
}
