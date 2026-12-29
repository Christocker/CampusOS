import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { InviteManager } from "@/components/auth/InviteManager";
import { UserManager } from "@/components/admin/UserManager";
import { GlassIcon, type IconName, type Tone } from "@/components/ui/Icon";

export default async function AdminPage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;
  if (user.role !== "ADMIN") redirect("/");

  const [totalUsers, totalTasks, totalSubjects, codes, users] =
    await Promise.all([
      prisma.user.count(),
      prisma.task.count(),
      prisma.subject.count(),
      prisma.inviteCode.findMany({
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      // Never send passwordHash to the client.
      prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, email: true, role: true },
      }),
    ]);

  const usedCodes = codes.filter((c) => c.userId !== null).length;
  const unusedCodes = codes.length - usedCodes;

  const stats: { label: string; value: number; icon: IconName; tone: Tone }[] = [
    { label: "Users", value: totalUsers, icon: "users", tone: "purple" },
    { label: "Tasks", value: totalTasks, icon: "tasks", tone: "brand" },
    { label: "Subjects", value: totalSubjects, icon: "book", tone: "blue" },
    { label: "Codes", value: codes.length, icon: "key", tone: "gold" },
  ];

  return (
    <Screen title="Admin" subtitle="Manage your workspace" back="/profile" className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="glass flex items-center gap-3.5 p-4">
            <GlassIcon name={s.icon} tone={s.tone} className="size-11" />
            <div>
              <p className="text-[24px] font-bold leading-tight tabular-nums">{s.value}</p>
              <p className="text-[13px] text-muted">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <section>
        <SectionTitle>Access codes</SectionTitle>
        <p className="mb-4 px-1 text-[15px] text-muted">
          Share a code with a classmate so they can sign in. Codes can be used
          unlimited times until deleted or expired ({usedCodes} in use,{" "}
          {unusedCodes} unused).
        </p>
        <InviteManager codes={codes} />
      </section>

      <section>
        <SectionTitle>{`Users (${users.length})`}</SectionTitle>
        <UserManager users={users} currentUserId={user.id} />
      </section>
    </Screen>
  );
}
