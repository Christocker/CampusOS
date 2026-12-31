"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { userCanUseSubject } from "@/lib/enrollment";
import { toMinutes } from "./time";
import type { ActionState } from "@/features/shared/validations";

function parseClass(formData: FormData) {
  const days = [...new Set(formData.getAll("day").map(String))].filter((d) => /^[0-6]$/.test(d)).map(Number);
  const startMinute = toMinutes(String(formData.get("start") ?? ""));
  const endMinute = toMinutes(String(formData.get("end") ?? ""));
  const room = String(formData.get("room") ?? "").trim().toUpperCase();
  if (!days.length) return { error: "Pick at least one day." };
  if (startMinute === null || endMinute === null) return { error: "Start and end times are required." };
  if (endMinute <= startMinute) return { error: "End must be after the start." };
  if (room.length > 60) return { error: "Room is too long." };
  return { days, startMinute, endMinute, room: room || null };
}

async function subjectError(userId: string, subjectId: string): Promise<string | null> {
  if (!subjectId) return "Pick a subject.";
  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return "Invalid subject.";
  return (await userCanUseSubject(userId, subject)) ? null : "You are not enrolled in that subject.";
}

function saveError(err: unknown): ActionState {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return { error: "This subject already has a class at that day and time." };
  }
  console.error("[Schedule] save failed:", err);
  return { error: "Failed to save class. Please try again." };
}

/** Adds one weekly class for each picked day. */
export async function createClassAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  const parsed = parseClass(formData);
  if ("error" in parsed) return { error: parsed.error };
  const subjectId = String(formData.get("subjectId") ?? "");
  const problem = await subjectError(user.id, subjectId);
  if (problem) return { error: problem };

  const { days, ...times } = parsed;
  try {
    await prisma.classTime.createMany({ data: days.map((day) => ({ ...times, day, subjectId })) });
  } catch (err) {
    return saveError(err);
  }
  revalidatePath("/schedule");
  return { ok: true };
}

export async function updateClassAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof id !== "string" || !id) return { error: "Invalid class." };
  const parsed = parseClass(formData);
  if ("error" in parsed) return { error: parsed.error };

  const existing = await prisma.classTime.findUnique({ where: { id } });
  if (!existing) return { error: "Class not found." };
  const subjectId = String(formData.get("subjectId") ?? "");
  // Both the subject it is leaving and the one it is joining.
  const problem = (await subjectError(user.id, existing.subjectId)) ?? (await subjectError(user.id, subjectId));
  if (problem) return { error: problem };

  const { days, ...times } = parsed;
  try {
    await prisma.classTime.update({ where: { id }, data: { ...times, day: days[0], subjectId } });
  } catch (err) {
    return saveError(err);
  }
  revalidatePath("/schedule");
  return { ok: true };
}

export async function deleteClassAction(id: string): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (typeof id !== "string" || !id) return { error: "Invalid class." };
  const existing = await prisma.classTime.findUnique({ where: { id } });
  if (!existing) return { error: "Class not found." };
  const problem = await subjectError(user.id, existing.subjectId);
  if (problem) return { error: problem };

  try {
    await prisma.classTime.delete({ where: { id } });
  } catch (err) {
    console.error("[Schedule] delete failed:", err);
    return { error: "Failed to delete class. Please try again." };
  }
  revalidatePath("/schedule");
  return { ok: true };
}
