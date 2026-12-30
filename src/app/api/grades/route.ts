import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { userCanUseSubject } from "@/lib/enrollment";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const text = (max: number) => z.string().max(max);
const term = z
  .array(
    z.object({
      id: text(40),
      name: text(60),
      weight: text(20),
      quantity: text(20),
      activities: z.array(z.object({ score: text(20), max: text(20) })).max(20),
    }),
  )
  .min(1)
  .max(20);
const bookSchema = z.object({ subjectId: text(60).min(1), book: z.object({ midterms: term, finals: term }) });

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail("Session expired. Please sign in again.", 401);

/** The signed-in person's own scores. Nobody else's are ever returned. */
export async function GET() {
  const user = await requireUser();
  if (!user) return signedOut();
  const rows = await prisma.gradeBook.findMany({ where: { userId: user.id }, select: { subjectId: true, data: true } });
  return NextResponse.json(
    { books: Object.fromEntries(rows.map((r) => [r.subjectId, r.data])) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Saves the signed-in person's scores for one subject. */
export async function PUT(request: Request) {
  const user = await requireUser();
  if (!user) return signedOut();
  if (Number(request.headers.get("content-length") ?? Infinity) > 50_000) return fail("Too much to save.", 413);
  const parsed = bookSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Those scores can’t be saved.", 400);

  const { subjectId, book: data } = parsed.data;
  const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true, userId: true } });
  if (!subject || !(await userCanUseSubject(user.id, subject))) return fail("You are not enrolled in that subject.", 403);

  await prisma.gradeBook.upsert({
    where: { userId_subjectId: { userId: user.id, subjectId } },
    update: { data },
    create: { userId: user.id, subjectId, data },
  });
  return NextResponse.json({ ok: true });
}
