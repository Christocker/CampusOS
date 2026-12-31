import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getUsableSubjects } from "@/lib/enrollment";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { ScheduleView } from "@/components/schedule/ScheduleView";

export default async function SchedulePage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;

  const subjects = await getUsableSubjects(user.id);
  const classes = await prisma.classTime.findMany({
    where: { subjectId: { in: subjects.map((s) => s.id) } },
    include: { subject: true },
    orderBy: [{ day: "asc" }, { startMinute: "asc" }],
  });

  return <ScheduleView classes={classes} subjects={subjects.map(({ id, name, classCode }) => ({ id, name, classCode }))} />;
}
