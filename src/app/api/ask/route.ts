import { NextResponse } from "next/server";
import { z } from "zod";
import { getUsableSubjects } from "@/lib/enrollment";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { releaseAttempt, reserveAttempt, type AttemptKey } from "@/lib/loginLimit";
import { AskError, aiEnabled, askModel, photosEnabled } from "@/features/ask/model";
import type { Draft } from "@/features/ask/drafts";
import { QUICK, type QuickId } from "@/features/ask/questions";
import { quickAnswer } from "@/features/ask/quick";
import { loadSchedule } from "@/features/ask/schedule";

const timeZone = z
  .string()
  .max(60)
  .refine((tz) => {
    try {
      return Boolean(new Intl.DateTimeFormat("en-US", { timeZone: tz }));
    } catch {
      return false;
    }
  })
  .catch("Asia/Manila");

const MAX_BODY = 3_000_000;
const MAX_PHOTO = 2_000_000;

/** Reads JSON, but stops as soon as the request turns out too big. */
async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

const PHOTO_PREFIX = "data:image/jpeg;base64,";
/** Only real JPEG data, as sent by our own page. Rebuilt so nothing else gets through. */
const photo = z.string().transform((value, ctx) => {
  const bytes = value.startsWith(PHOTO_PREFIX) ? Buffer.from(value.slice(PHOTO_PREFIX.length), "base64") : null;
  const isJpeg = bytes && bytes.length > 100 && bytes.length <= MAX_PHOTO && bytes.readUIntBE(0, 3) === 0xffd8ff && bytes.readUInt16BE(bytes.length - 2) === 0xffd9;
  if (!isJpeg) {
    ctx.addIssue({ code: "custom", message: "Not a photo" });
    return z.NEVER;
  }
  return PHOTO_PREFIX + bytes.toString("base64");
});

const input = z.union([
  z.object({ quick: z.enum(QUICK.map((q) => q.id) as [QuickId, ...QuickId[]]), timeZone }),
  z.object({
    question: z.string().trim().max(300),
    photo: photo.optional(),
    history: z
      .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6000) }))
      .max(4)
      .default([]),
    timeZone,
  }).refine((ask) => ask.question || ask.photo),
]);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** The usual mistake is making a second copy of a subject a classmate already added. */
async function flagExistingSubjects(drafts: Draft[]): Promise<Draft[]> {
  const names = drafts.filter((d) => d.kind === "subject" && d.title).map((d) => d.title);
  if (!names.length) return drafts;
  const existing = await prisma.subject.findMany({
    where: { OR: names.map((name) => ({ name: { equals: name, mode: "insensitive" as const } })) },
    select: { name: true },
  });
  const taken = new Set(existing.map((s) => s.name.toUpperCase()));
  return drafts.map((d) =>
    d.kind === "subject" && taken.has(d.title.toUpperCase())
      ? { ...d, warning: "A subject with this name already exists. You can join it on the Subjects page instead." }
      : d,
  );
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail("Session expired. Please sign in again.", 401);
  const parsed = input.safeParse(await readJson(request));
  if (!parsed.success) return fail("That couldn't be sent. Try a shorter message or another photo.", 400);
  const ask = parsed.data;

  if ("quick" in ask) {
    return NextResponse.json({ answer: quickAnswer(ask.quick, await loadSchedule(user.id, ask.timeZone)) });
  }
  if (!aiEnabled()) return fail("The AI isn't turned on yet. The buttons below still work.", 503);

  if (ask.photo && !photosEnabled()) return fail("Reading photos isn't turned on.", 503);

  const limit: AttemptKey[] = [{ limit: "ask", id: user.id }];
  if (ask.photo) limit.push({ limit: "askPhoto", id: user.id });
  if (!reserveAttempt(limit)) {
    if (ask.photo) return fail("You've used all your photos for today. You can still type what to add.", 429);
    return fail("You've used all your AI questions for today. The buttons below still work.", 429);
  }
  try {
    const [schedule, subjects] = await Promise.all([loadSchedule(user.id, ask.timeZone), getUsableSubjects(user.id)]);
    const history = ask.history.map((t) => ({ ...t, content: t.content.startsWith('{"add":') ? t.content : t.content.slice(0, 1500) }));
    const reply = await askModel([...history, { role: "user", content: ask.question }], schedule, subjects, ask.photo);
    return NextResponse.json("drafts" in reply ? { ...reply, drafts: await flagExistingSubjects(reply.drafts) } : reply);
  } catch (err) {
    releaseAttempt(limit); // only answered questions count
    if (err instanceof AskError) return fail(err.message, 502);
    throw err;
  }
}
