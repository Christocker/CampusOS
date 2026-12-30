import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getEnrolledSubjectIds } from "@/lib/enrollment";
import { initials } from "@/lib/utils";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { EmailForm } from "@/components/profile/EmailForm";
import { NotificationSettings } from "@/components/profile/NotificationSettings";
import { hasRealEmail } from "@/features/notifications/notify";
import { pushPublicKey } from "@/lib/push";
import { SignOutForm } from "@/components/profile/SignOutForm";
import { GlassIcon, Icon, type IconName, type Tone } from "@/components/ui/Icon";
import { ThemePicker } from "@/components/ui/ThemeToggle";

export default async function ProfilePage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;

  // Personal stats, scoped to this user.
  const [enrolledIds, myTasks, myDone, notifications] = await Promise.all([
    getEnrolledSubjectIds(user.id),
    prisma.task.count({ where: { userId: user.id } }),
    prisma.taskCompletion.count({ where: { userId: user.id, completed: true } }),
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        notifyEmail: true,
        notifyCompleted: true,
        notifyNewTasks: true,
        notifyChanges: true,
        pushDevices: { select: { endpoint: true } },
      },
    }),
  ]);
  const { pushDevices, ...settings } = notifications;

  const stats: { label: string; value: number; icon: IconName; tone: Tone }[] = [
    { label: "Subjects enrolled", value: enrolledIds.length, icon: "book", tone: "blue" },
    { label: "My tasks", value: myTasks, icon: "tasks", tone: "orange" },
    { label: "Completed by me", value: myDone, icon: "check", tone: "brand" },
  ];

  return (
    <Screen title="Profile" back="/">
      <div className="glass flex items-center gap-4 p-5">
        <span className="glass-icon size-[72px] !rounded-full text-[26px] font-bold [--hi:#3DC583] [--lo:#00693A]">
          <span className="relative">{initials(user.name ?? "")}</span>
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[22px] font-bold tracking-tight">{user.name}</h2>
          <p className="truncate text-[15px] text-muted">{user.email}</p>
        </div>
      </div>

      <div className="glass rows overflow-hidden">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3.5 px-4 py-3">
            <GlassIcon name={s.icon} tone={s.tone} />
            <span className="flex-1 text-[16px]">{s.label}</span>
            <span className="text-[17px] font-semibold tabular-nums text-muted">{s.value}</span>
          </div>
        ))}
        {user.role === "ADMIN" && (
          <Link href="/admin" className="press-row flex items-center gap-3.5 px-4 py-3">
            <GlassIcon name="shield" tone="gray" />
            <span className="flex-1 text-[16px]">Admin</span>
            <Icon name="right" className="size-4 text-muted" />
          </Link>
        )}
      </div>

      <section>
        <SectionTitle>Appearance</SectionTitle>
        <ThemePicker />
      </section>

      <NotificationSettings
        key={user.email}
        initial={settings}
        devices={pushDevices.map((d) => d.endpoint)}
        publicKey={pushPublicKey()}
        realEmail={hasRealEmail(user.email)}
      />

      <EmailForm currentEmail={user.email ?? ""} />
      <SignOutForm />
    </Screen>
  );
}
