import { prisma } from "@/lib/prisma";
import { getUsableSubjects } from "@/lib/enrollment";
import { requireUser } from "@/lib/session";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { GroupsView } from "@/components/groups/GroupsView";

export default async function GroupsPage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;

  const [groups, subjects] = await Promise.all([
    prisma.group.findMany({
      where: { members: { some: { userId: user.id } } },
      include: { subject: { select: { name: true } }, _count: { select: { members: true, tasks: true } } },
      orderBy: { name: "asc" },
    }),
    getUsableSubjects(user.id),
  ]);

  return <GroupsView groups={groups} subjects={subjects.map(({ id, name, classCode }) => ({ id, name, classCode }))} />;
}
