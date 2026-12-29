import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { isPushEndpoint, pushPublicKey, pushToUsers } from "@/lib/push";

const MAX_DEVICES = 10;

const settings = z
  .object({
    notifyEmail: z.boolean(),
    notifyCompleted: z.boolean(),
    notifyNewTasks: z.boolean(),
    notifyChanges: z.boolean(),
  })
  .partial()
  .strict();

const endpoint = z.string().max(1000).refine(isPushEndpoint);
const device = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{80,100}=*$/),
    auth: z.string().regex(/^[\w-]{20,30}=*$/),
  }),
});

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const signedOut = () => bad("Session expired. Please sign in again.", 401);
const body = (request: Request) => request.json().catch(() => null);

/** Change the notification switches. */
export async function PATCH(request: Request) {
  const user = await requireUser();
  if (!user) return signedOut();
  const parsed = settings.safeParse(await body(request));
  if (!parsed.success) return bad("Invalid setting.");
  await prisma.user.update({ where: { id: user.id }, data: parsed.data });
  return NextResponse.json({ ok: true });
}

/** Turn pop-ups on for this device. */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return signedOut();
  if (!pushPublicKey()) return bad("Pop-ups are not set up on this server.");
  const parsed = device.safeParse(await body(request));
  if (!parsed.success) return bad("This browser's notifications aren't supported.");

  const data = { userId: user.id, ...parsed.data.keys };
  // A shared device belongs to whoever turned it on last.
  await prisma.pushSubscription.upsert({
    where: { endpoint: parsed.data.endpoint },
    update: data,
    create: { endpoint: parsed.data.endpoint, ...data },
  });
  const old = await prisma.pushSubscription.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    skip: MAX_DEVICES,
    select: { id: true },
  });
  if (old.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });

  await pushToUsers([user.id], {
    title: "Pop-ups are on",
    body: "You'll hear about your classmates' tasks here.",
    url: "/profile",
    tag: "welcome",
  });
  return NextResponse.json({ ok: true });
}

/** Turn pop-ups off for this device. */
export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) return signedOut();
  const parsed = z.object({ endpoint: z.string().max(1000) }).safeParse(await body(request));
  if (!parsed.success) return bad("Invalid device.");
  await prisma.pushSubscription.deleteMany({ where: { endpoint: parsed.data.endpoint, userId: user.id } });
  return NextResponse.json({ ok: true });
}
