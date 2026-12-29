"use server";

import { randomBytes } from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { CODE_ATTEMPTS, generateCode } from "@/lib/accessCode";
import type { ActionState } from "@/features/shared/validations";

const labelSchema = z
  .string()
  .trim()
  .min(1, "Label is required (e.g. the student's name).")
  .max(60, "Label must be 60 characters or fewer.");

/** Keep the local-part to characters that are safe inside an email address. */
function sanitizeEmailLocalPart(label: string): string {
  const cleaned = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 24);
  return cleaned || "student";
}

export async function createInviteCodeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireUser();
  if (!admin) return { error: "Session expired." };
  if (admin.role !== "ADMIN") {
    return { error: "Only an admin can create access codes." };
  }

  const parsedLabel = labelSchema.safeParse(formData.get("label"));
  if (!parsedLabel.success) {
    return { error: parsedLabel.error.flatten().formErrors[0] };
  }
  // Names are stored in capitals, like the rest of the app's text.
  const label = parsedLabel.data.toUpperCase();

  const parsedRole = z.enum(["STUDENT", "ADMIN"]).safeParse(formData.get("role"));
  const role = parsedRole.success ? parsedRole.data : "STUDENT";

  try {
    // Create user + code atomically; retry when the code is taken.
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const code = generateCode(role);
      // Fresh collision-safe email suffix per attempt (timestamp + random hex).
      const email = `${sanitizeEmailLocalPart(label)}.${Date.now().toString(36)}.${randomBytes(3).toString("hex")}@campusos.local`;
      try {
        const created = await prisma.$transaction(async (tx) => {
          const newUser = await tx.user.create({
            data: {
              name: label,
              email,
              passwordHash: "", // code-only account; guarded at login
              role,
            },
          });
          const invite = await tx.inviteCode.create({
            data: {
              code,
              label,
              role,
              createdById: admin.id,
              userId: newUser.id,
            },
          });
          return invite;
        });
        return { ok: true, code: created.code };
      } catch (err) {
        const isCodeConflict =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002" &&
          (err.meta?.target as string[] | undefined)?.includes("code");
        const isEmailConflict =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002" &&
          (err.meta?.target as string[] | undefined)?.includes("email");
        if (isCodeConflict) continue; // regenerate and retry
        if (isEmailConflict) {
          return { error: "Could not generate a unique account email. Try again." };
        }
        throw err;
      }
    }
    return { error: "Could not generate a unique code. Please try again." };
  } catch (err) {
    console.error("[Invite] create failed:", err);
    return { error: "Failed to create access code." };
  }
}

/** Replaces a code with a new one. The account and its data are kept. */
export async function regenerateInviteCodeAction(
  id: string,
): Promise<ActionState> {
  const admin = await requireUser();
  if (!admin) return { error: "Session expired." };
  if (admin.role !== "ADMIN") return { error: "Only an admin can do that." };
  if (typeof id !== "string" || !id) return { error: "Invalid code." };

  const current = await prisma.inviteCode.findUnique({
    where: { id },
    select: { role: true, user: { select: { role: true } } },
  });
  if (!current) return { error: "Code not found." };
  const role = current.user?.role ?? current.role;

  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    try {
      await prisma.inviteCode.update({
        where: { id },
        data: { code: generateCode(role) },
      });
      revalidatePath("/admin");
      return { ok: true };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") continue; // code already taken, try another
        if (err.code === "P2025") return { error: "Code not found." };
      }
      console.error("[Invite] regenerate failed:", err);
      return { error: "Failed to regenerate the code." };
    }
  }
  return { error: "Could not generate a unique code. Please try again." };
}
