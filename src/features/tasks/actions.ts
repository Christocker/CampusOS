"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { userCanUseSubject } from "@/lib/enrollment";
import { parseWallClock, makeDateOnly } from "@/lib/datetime";
import { firstTimeLately, notifyTask } from "@/features/notifications/notify";
import { formatDay } from "@/lib/utils";
import { taskSchema, type ActionState } from "@/features/shared/validations";

/** A deadline with no time is stored as a date-only value (no time shown). */
function parseDeadline(
  dateStr: unknown,
  timeStr: unknown,
  tzOffsetRaw: unknown,
): Date | null {
  if (typeof timeStr !== "string" || timeStr.trim() === "") {
    return makeDateOnly(dateStr);
  }
  return parseWallClock(dateStr, timeStr, tzOffsetRaw, "end-of-day");
}

function validationError(
  parsed: { error: { flatten: () => { fieldErrors: Record<string, string[] | undefined>; formErrors: string[] } } },
): ActionState {
  const flat = parsed.error.flatten();
  const first =
    flat.fieldErrors.title?.[0] ??
    flat.fieldErrors.description?.[0] ??
    flat.fieldErrors.priority?.[0] ??
    flat.fieldErrors.status?.[0] ??
    flat.formErrors[0] ??
    "Please check the form.";
  return { error: first, fieldErrors: flat.fieldErrors };
}

function revalidateTaskSurfaces(taskId: string, ...subjectIds: (string | null | undefined)[]) {
  revalidatePath("/tasks");
  revalidatePath("/");
  revalidatePath("/progress");
  revalidatePath(`/tasks/${taskId}`);
  for (const sid of subjectIds) {
    if (sid) {
      revalidatePath("/subjects");
      revalidatePath(`/subjects/${sid}`);
    }
  }
}

export async function createTaskAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };

  const parsed = taskSchema.safeParse({
    title: String(formData.get("title") ?? "").trim().toUpperCase(),
    description: String(formData.get("description") ?? "").trim().toUpperCase(),
    subjectId: String(formData.get("subjectId") ?? "").trim(),
    status: "NOT_STARTED",
    priority: String(formData.get("priority") ?? "MEDIUM"),
    deadline: "",
  });
  if (!parsed.success) return validationError(parsed);

  const { title, description, subjectId, priority } = parsed.data;
  if (!subjectId) return { error: "Subject is required." };

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return { error: "Invalid subject." };
  if (!(await userCanUseSubject(user.id, subject))) {
    return { error: "You are not enrolled in that subject." };
  }

  const deadline = parseDeadline(
    formData.get("deadlineDate"),
    formData.get("deadlineTime"),
    formData.get("tzOffset"),
  );

  const task = await prisma.task.create({
    data: {
      title,
      description: description || null,
      subjectId,
      status: "NOT_STARTED",
      priority,
      deadline,
      userId: user.id,
    },
  });

  after(() =>
    notifyTask({
      kind: "notifyNewTasks",
      task,
      actorId: user.id,
      headline: `${user.name ?? "A classmate"} added a task`,
      details: deadline ? [`Due ${formatDay(deadline)}`] : [],
    }),
  );

  revalidateTaskSurfaces(task.id, subjectId);
  return { ok: true };
}

export async function updateTaskAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof id !== "string" || !id) return { error: "Invalid task." };

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return { error: "Task not found." };
  if (existing.userId !== user.id) {
    return { error: "You can only edit tasks you created." };
  }

  const parsed = taskSchema.safeParse({
    title: String(formData.get("title") ?? "").trim().toUpperCase(),
    description: String(formData.get("description") ?? "").trim().toUpperCase(),
    subjectId: String(formData.get("subjectId") ?? "").trim(),
    status: String(formData.get("status") ?? existing.status),
    priority: String(formData.get("priority") ?? existing.priority),
    deadline: "",
  });
  if (!parsed.success) return validationError(parsed);

  const { title, description, subjectId, status, priority } = parsed.data;
  if (!subjectId) return { error: "Subject is required." };

  if (subjectId !== existing.subjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return { error: "Invalid subject." };
    if (!(await userCanUseSubject(user.id, subject))) {
      return { error: "You are not enrolled in that subject." };
    }
  }

  const newDeadline = parseDeadline(
    formData.get("deadlineDate"),
    formData.get("deadlineTime"),
    formData.get("tzOffset"),
  );

  const changes: string[] = [];
  if (title !== existing.title) changes.push(`Title changed to "${title}"`);
  if (description !== (existing.description ?? "")) changes.push("Description updated");
  if (priority !== existing.priority) changes.push(`Priority changed to ${priority}`);
  if (status !== existing.status) {
    changes.push(`Status changed to ${status.replace(/_/g, " ").toLowerCase()}`);
  }
  if (newDeadline?.getTime() !== existing.deadline?.getTime()) {
    changes.push(`Deadline changed to ${newDeadline ? formatDay(newDeadline) : "none"}`);
  }

  const task = await prisma.task.update({
    where: { id },
    data: {
      title,
      description: description || null,
      subjectId,
      status,
      priority,
      deadline: newDeadline,
      // completedAt only meaningful while status is COMPLETED; set it when
      // the task *becomes* completed, keep it while staying completed, and
      // clear it whenever status moves away from COMPLETED.
      completedAt:
        status === "COMPLETED"
          ? existing.status === "COMPLETED"
            ? existing.completedAt ?? new Date()
            : new Date()
          : null,
    },
  });

  if (changes.length > 0) {
    after(() =>
      notifyTask({
        kind: "notifyChanges",
        task,
        actorId: user.id,
        headline: `${user.name ?? "A classmate"} changed a task`,
        details: changes,
      }),
    );
  }

  revalidateTaskSurfaces(id, existing.subjectId, subjectId);
  return { ok: true };
}

/** Whether a user may interact with (view/complete/comment) a task. */
async function canViewTask(
  user: { id: string },
  task: { userId: string; subjectId: string | null; groupId: string | null },
): Promise<boolean> {
  if (task.userId === user.id) return true;
  if (task.groupId) {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: task.groupId, userId: user.id } },
      select: { id: true },
    });
    if (membership) return true;
  }
  if (task.subjectId) {
    const enrollment = await prisma.userEnrollment.findUnique({
      where: { userId_subjectId: { userId: user.id, subjectId: task.subjectId } },
      select: { id: true },
    });
    if (enrollment) return true;
    const subject = await prisma.subject.findUnique({
      where: { id: task.subjectId },
      select: { userId: true },
    });
    if (subject && subject.userId === user.id) return true;
  }
  return false;
}

export async function toggleTaskCompleteAction(id: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof id !== "string" || !id) return { error: "Invalid task." };

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return { error: "Task not found." };
  if (!(await canViewTask(user, existing))) {
    return { error: "You cannot interact with this task." };
  }

  // Atomic read+write so rapid double-toggles can't both read the same state.
  const now = new Date();
  const wasCompleted = await prisma.$transaction(async (tx) => {
    const completion = await tx.taskCompletion.findUnique({
      where: { taskId_userId: { taskId: id, userId: user.id } },
    });
    const previous = completion?.completed ?? false;
    await tx.taskCompletion.upsert({
      where: { taskId_userId: { taskId: id, userId: user.id } },
      update: { completed: !previous, completedAt: !previous ? now : null },
      create: { taskId: id, userId: user.id, completed: !previous, completedAt: !previous ? now : null },
    });
    return previous;
  });

  if (!wasCompleted && firstTimeLately(`${id}:${user.id}`)) {
    after(() =>
      notifyTask({
        kind: "notifyCompleted",
        task: existing,
        actorId: user.id,
        headline: `${user.name ?? "A classmate"} finished a task`,
      }),
    );
  }

  revalidateTaskSurfaces(id, existing.subjectId);
  return { ok: true };
}

export async function deleteTaskAction(id: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof id !== "string" || !id) return { error: "Invalid task." };

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return { error: "Task not found." };
  if (existing.userId !== user.id) {
    return { error: "You can only delete tasks you created." };
  }

  await prisma.task.delete({ where: { id } });

  after(() =>
    notifyTask({
      kind: "notifyChanges",
      task: existing,
      actorId: user.id,
      headline: `${user.name ?? "A classmate"} deleted a task`,
      url: "/tasks",
    }),
  );

  revalidateTaskSurfaces(id, existing.subjectId);
  return { ok: true };
}
