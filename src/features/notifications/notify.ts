import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { pushToUsers } from "@/lib/push";

/** Which switch on the Profile page controls a notification. */
export type NotifyKind = "notifyCompleted" | "notifyNewTasks" | "notifyChanges";

type TaskRef = {
  id: string;
  title: string;
  userId: string;
  subjectId: string | null;
  groupId: string | null;
};

/** Accounts made from an access code have a made-up address until they add one. */
export const hasRealEmail = (email: string) => !email.endsWith("@campusos.local");

/** Whether to email this person at all. */
export async function wantsEmail(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, notifyEmail: true } });
  return Boolean(user?.notifyEmail && hasRealEmail(user.email));
}

/** Tells everyone who can see a task, except whoever did it, if they want to know. */
export async function notifyTask({
  kind,
  task,
  actorId,
  headline,
  details = [],
  url = `/tasks/${task.id}`,
}: {
  kind: NotifyKind;
  task: TaskRef;
  actorId: string;
  headline: string;
  details?: string[];
  url?: string;
}): Promise<void> {
  const { subjectId, groupId } = task;
  if (!subjectId && !groupId) return; // personal task

  const [people, subject, group] = await Promise.all([
    prisma.user.findMany({
      where: {
        [kind]: true,
        id: { not: actorId },
        OR: [
          { id: task.userId },
          ...(subjectId ? [{ enrollments: { some: { subjectId } } }, { subjects: { some: { id: subjectId } } }] : []),
          ...(groupId ? [{ memberships: { some: { groupId } } }] : []),
        ],
      },
      select: { id: true, name: true, email: true, notifyEmail: true },
    }),
    subjectId ? prisma.subject.findUnique({ where: { id: subjectId }, select: { name: true } }) : null,
    groupId ? prisma.group.findUnique({ where: { id: groupId }, select: { name: true } }) : null,
  ]);
  const place = subject?.name ?? group?.name ?? "CampusOS";

  await pushToUsers(
    people.map((p) => p.id),
    {
      title: headline,
      body: [`${task.title} · ${place}`, ...details].join("\n").slice(0, 300),
      url,
      tag: `${task.id}:${kind}:${actorId}`,
    },
  );

  const list = details.map(escapeHtml).join("<br/>");
  for (const person of people) {
    if (!person.notifyEmail || !hasRealEmail(person.email)) continue;
    await sendEmail({
      to: person.email,
      subject: `CampusOS: ${headline} — ${task.title}`.replace(/[\r\n]+/g, " ").slice(0, 200),
      html: `
        <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1C1C1E;">${escapeHtml(headline)}</h2>
          <p style="color: #6B6B70; font-size: 15px;">
            Hi ${escapeHtml(person.name)}, this is about <strong>${escapeHtml(task.title)}</strong> in <strong>${escapeHtml(place)}</strong>.
          </p>
          ${list ? `<p style="background: #F2F6F3; border-radius: 8px; padding: 16px; font-size: 14px; color: #6B6B70;">${list}</p>` : ""}
          <p style="color: #8E8E93; font-size: 13px; margin-top: 24px;">
            You can turn these emails off on your Profile page in CampusOS.
          </p>
        </div>
      `,
    });
  }
}

const REPEAT_MS = 10 * 60 * 1000;
const recent = new Map<string, number>();

/** False when the same thing was announced minutes ago (ticking on and off). */
export function firstTimeLately(key: string): boolean {
  const now = Date.now();
  for (const [k, at] of recent) if (now - at > REPEAT_MS) recent.delete(k);
  if (recent.has(key)) return false;
  recent.set(key, now);
  return true;
}
