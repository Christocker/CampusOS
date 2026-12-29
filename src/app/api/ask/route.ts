import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { releaseAttempt, reserveAttempt, type AttemptKey } from "@/lib/loginLimit";
import { AskError, aiEnabled, askModel } from "@/features/ask/model";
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

const input = z.union([
  z.object({ quick: z.enum(QUICK.map((q) => q.id) as [QuickId, ...QuickId[]]), timeZone }),
  z.object({
    question: z.string().trim().min(1).max(300),
    history: z
      .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
      .max(4)
      .default([]),
    timeZone,
  }),
]);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail("Session expired. Please sign in again.", 401);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Please ask a shorter question.", 400);
  const ask = parsed.data;

  if ("quick" in ask) {
    return NextResponse.json({ answer: quickAnswer(ask.quick, await loadSchedule(user.id, ask.timeZone)) });
  }
  if (!aiEnabled()) return fail("The AI isn't turned on yet. The buttons below still work.", 503);

  const limit: AttemptKey[] = [{ limit: "ask", id: user.id }];
  if (!reserveAttempt(limit)) {
    return fail("You've used all your AI questions for today. The buttons below still work.", 429);
  }
  try {
    const schedule = await loadSchedule(user.id, ask.timeZone);
    const history = ask.history.map((t) => ({ ...t, content: t.content.slice(0, 500) }));
    return NextResponse.json({ answer: await askModel([...history, { role: "user", content: ask.question }], schedule) });
  } catch (err) {
    releaseAttempt(limit); // only answered questions count
    if (err instanceof AskError) return fail(err.message, 502);
    throw err;
  }
}
