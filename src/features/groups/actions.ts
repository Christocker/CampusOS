"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { userCanUseSubject } from "@/lib/enrollment";
import { parseLocalIso, makeDateOnly } from "@/lib/datetime";
import {
  groupSchema,
  commentSchema,
  taskSchema,
} from "@/features/shared/validations";
import { notifyTask } from "@/features/notifications/notify";
import { formatDay } from "@/lib/utils";
import type { ActionState } from "@/features/shared/validations";

function parseGroup(formData: FormData) {
  return groupSchema.safeParse({
    name: String(formData.get("name") ?? "").trim().toUpperCase(),
    description: String(formData.get("description") ?? "").trim().toUpperCase(),
  });
}

/** Real accounts among the picked ids; anything else is ignored. */
async function pickedUsers(formData: FormData, field: "add" | "remove", except: string[]) {
  const ids = formData.getAll(field).map(String).slice(0, 500);
  const users = await prisma.user.findMany({ where: { id: { in: ids, notIn: except } }, select: { id: true } });
  return users.map((u) => u.id);
}

async function subjectError(userId: string, subjectId: string): Promise<string | null> {
  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return "Invalid subject.";
  return (await userCanUseSubject(userId, subject)) ? null : "You are not enrolled in that subject.";
}

export async function createGroupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  const parsed = parseGroup(formData);
  if (!parsed.success) {
    return { error: "Check the form.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const subjectId = String(formData.get("subjectId") ?? "") || null;
  const problem = subjectId && (await subjectError(user.id, subjectId));
  if (problem) return { error: problem };
  const others = await pickedUsers(formData, "add", [user.id]);

  await prisma.group.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description || null,
      ownerId: user.id,
      createdById: user.id,
      subjectId,
      members: { create: [{ userId: user.id, role: "ADMIN" }, ...others.map((userId) => ({ userId }))] },
    },
  });

  revalidatePath("/groups");
  return { ok: true };
}

/** Any member may edit the group and its members. The owner can't be removed. */
export async function updateGroupAction(
  groupId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof groupId !== "string" || !groupId) return { error: "Invalid group." };
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { members: { select: { userId: true } } },
  });
  if (!group || !group.members.some((m) => m.userId === user.id)) {
    return { error: "Only group members can edit this group." };
  }

  const parsed = parseGroup(formData);
  if (!parsed.success) {
    return { error: "Check the form.", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const subjectId = String(formData.get("subjectId") ?? "") || null;
  const problem = subjectId && subjectId !== group.subjectId && (await subjectError(user.id, subjectId));
  if (problem) return { error: problem };

  // Only the changes are sent, so two people editing at once don't undo each other.
  const [add, remove] = await Promise.all([
    pickedUsers(formData, "add", []),
    pickedUsers(formData, "remove", [group.ownerId, user.id]),
  ]);
  await prisma.$transaction([
    prisma.group.update({
      where: { id: groupId },
      data: { name: parsed.data.name, description: parsed.data.description || null, subjectId },
    }),
    prisma.groupMember.createMany({ data: add.map((userId) => ({ groupId, userId })), skipDuplicates: true }),
    prisma.groupMember.deleteMany({ where: { groupId, userId: { in: remove } } }),
  ]);

  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/groups");
  return { ok: true };
}

/**
 * Hand ownership to another member. The only graceful way for an owner to
 * step down (instead of deleting the whole group).
 */
export async function transferGroupOwnershipAction(
  groupId: string,
  newOwnerUserId: string,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof groupId !== "string" || typeof newOwnerUserId !== "string") {
    return { error: "Invalid request." };
  }

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { members: true },
  });
  if (!group || group.ownerId !== user.id) {
    return { error: "Only the group owner can transfer ownership." };
  }
  if (newOwnerUserId === user.id) {
    return { error: "You are already the owner." };
  }
  if (!group.members.some((m) => m.userId === newOwnerUserId)) {
    return { error: "The new owner must be a member of the group." };
  }

  await prisma.$transaction([
    prisma.group.update({
      where: { id: groupId },
      data: { ownerId: newOwnerUserId },
    }),
    prisma.groupMember.update({
      where: { groupId_userId: { groupId, userId: newOwnerUserId } },
      data: { role: "ADMIN" },
    }),
    prisma.groupMember.update({
      where: { groupId_userId: { groupId, userId: user.id } },
      data: { role: "MEMBER" },
    }),
  ]);

  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/groups");
  return { ok: true };
}

export async function leaveGroupAction(groupId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof groupId !== "string" || !groupId) return { error: "Invalid group." };

  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) return { error: "Group not found." };
  if (group.ownerId === user.id) {
    return { error: "As the owner, delete the group instead of leaving it." };
  }

  await prisma.groupMember.deleteMany({
    where: { groupId, userId: user.id },
  });
  revalidatePath("/groups");
  revalidatePath(`/groups/${groupId}`);
  return { ok: true };
}

export async function deleteGroupAction(groupId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof groupId !== "string" || !groupId) return { error: "Invalid group." };

  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) return { error: "Group not found." };
  if (group.ownerId !== user.id) {
    return { error: "Only the group owner can delete the group." };
  }

  await prisma.group.delete({ where: { id: groupId } });
  revalidatePath("/groups");
  revalidatePath(`/groups/${groupId}`);
  return { ok: true };
}

export async function createGroupTaskAction(
  groupId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { members: true },
  });
  if (!group || !group.members.some((m) => m.userId === user.id)) {
    return { error: "You are not a member of this group." };
  }

  const parsed = taskSchema.safeParse({
    title: String(formData.get("title") ?? "").trim().toUpperCase(),
    description: String(formData.get("description") ?? "").trim().toUpperCase(),
    subjectId: String(formData.get("subjectId") ?? "").trim(),
    status: String(formData.get("status") ?? "NOT_STARTED"),
    priority: String(formData.get("priority") ?? "MEDIUM"),
    deadline: "",
  });

  if (!parsed.success) {
    return { error: "Check the form.", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { title, description, status, priority, subjectId } = parsed.data;

  if (subjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return { error: "Invalid subject." };
    if (!(await userCanUseSubject(user.id, subject))) {
      return { error: "You are not enrolled in that subject." };
    }
  }

  const rawDeadline = formData.get("deadline");
  const deadline =
    typeof rawDeadline === "string" && rawDeadline !== "" && !rawDeadline.includes("T")
      ? makeDateOnly(rawDeadline)
      : parseLocalIso(rawDeadline, formData.get("tzOffset"), "end-of-day");

  const task = await prisma.task.create({
    data: {
      title,
      description: description || null,
      status,
      priority,
      deadline,
      subjectId: subjectId || null,
      userId: user.id,
      groupId,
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

  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/groups");
  revalidatePath("/tasks");
  revalidatePath("/");
  if (subjectId) revalidatePath(`/subjects/${subjectId}`);
  return { ok: true };
}

export async function addCommentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  const parsed = commentSchema.safeParse({
    taskId: formData.get("taskId"),
    content: String(formData.get("content") ?? "").trim(),
  });

  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((i) => i.code === "too_big");
    return {
      error: tooLong
        ? "Comment is too long (max 1000 characters)."
        : "Comment cannot be empty.",
    };
  }

  const task = await prisma.task.findUnique({ where: { id: parsed.data.taskId } });
  if (!task) return { error: "Task not found." };

  // Commenting is allowed for anyone who can see the task:
  //  - group tasks: group members only
  //  - subject tasks: enrolled users (or subject owner)
  //  - personal tasks: creator only
  if (task.groupId) {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: task.groupId, userId: user.id } },
      select: { id: true },
    });
    if (!membership) return { error: "Only group members can comment here." };
  } else if (task.userId !== user.id) {
    if (task.subjectId) {
      const subject = await prisma.subject.findUnique({ where: { id: task.subjectId } });
      const allowed = subject && (await userCanUseSubject(user.id, subject));
      if (!allowed) return { error: "You cannot comment on this task." };
    } else {
      return { error: "You cannot comment on this task." };
    }
  }

  await prisma.comment.create({
    data: {
      taskId: parsed.data.taskId,
      authorId: user.id,
      content: parsed.data.content.toUpperCase(),
    },
  });

  revalidatePath(`/tasks/${parsed.data.taskId}`);
  if (task.groupId) revalidatePath(`/groups/${task.groupId}`);
  return { ok: true };
}
