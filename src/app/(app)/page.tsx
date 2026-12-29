import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getUsableSubjects, visibleTaskFilter } from "@/lib/enrollment";
import { cn, greeting } from "@/lib/utils";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { Screen, SectionLink, SectionTitle } from "@/components/layout/Screen";
import { TaskCard } from "@/components/tasks/TaskCard";
import { SubjectCard } from "@/components/subjects/SubjectCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressRing } from "@/components/ui/Progress";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { GlassIcon, Icon, type IconName, type Tone } from "@/components/ui/Icon";
import { buttonClass, roundClass } from "@/components/ui/Button";

const SHORTCUTS: { href: string; label: string; icon: IconName; tone: Tone }[] = [
  { href: "/tasks", label: "Tasks", icon: "tasks", tone: "brand" },
  { href: "/groups", label: "Groups", icon: "users", tone: "purple" },
  { href: "/grades", label: "Grades", icon: "calculator", tone: "orange" },
  { href: "/calendar", label: "Calendar", icon: "calendar", tone: "red" },
];

export default async function DashboardPage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;

  // AppShell already fetched these for the same request (React cache) → this
  // resolves from cache with no extra round-trip.
  const subjects = await getUsableSubjects(user.id);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(startOfToday.getDate() + 1);
  const weekHorizon = new Date(startOfToday);
  weekHorizon.setDate(startOfToday.getDate() + 8);

  const [tasks, completions] = await Promise.all([
    prisma.task.findMany({
      where: visibleTaskFilter(
        user.id,
        subjects.map((s) => s.id),
      ),
      include: { subject: true },
      orderBy: { deadline: "asc" },
    }),
    prisma.taskCompletion.findMany({
      where: { userId: user.id },
      select: { taskId: true, completed: true },
    }),
  ]);

  const completionMap = new Map(completions.map((c) => [c.taskId, c.completed]));
  // Already ordered by deadline, so each filtered list is too.
  const active = tasks.filter((t) => completionMap.get(t.id) !== true);
  const done = tasks.length - active.length;
  const overdue = active.filter((t) => t.deadline && t.deadline < startOfToday);
  const today = active.filter((t) => t.deadline && t.deadline >= startOfToday && t.deadline < endOfToday);
  const upcoming = active.filter((t) => t.deadline && t.deadline >= endOfToday && t.deadline <= weekHorizon);
  const noDeadline = active.filter((t) => !t.deadline);
  const current = [...overdue, ...today];

  const list = (items: typeof tasks) => (
    <div className="glass rows overflow-hidden">
      {items.map((t) => (
        <TaskCard key={t.id} task={t} completed={completionMap.get(t.id) === true} />
      ))}
    </div>
  );

  const stats = [
    { label: "Overdue", value: overdue.length, className: overdue.length ? "text-danger" : "" },
    { label: "Today", value: today.length, className: "" },
    { label: "This week", value: upcoming.length, className: "" },
  ];

  return (
    <Screen
      title={`${greeting(now)}, ${(user.name ?? "there").split(" ")[0]}`}
      subtitle={now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      actions={
        <div className="flex gap-2 lg:hidden">
          <ThemeToggle />
          <Link href="/profile" aria-label="Profile" className={roundClass}>
            <Icon name="user" className="size-[22px]" />
          </Link>
        </div>
      }
    >
      <Link href="/ask" className="glass press flex items-center gap-3 px-4 py-3 lg:hidden">
        <Icon name="sparkle" className="size-6 text-tint" />
        <span className="flex-1 text-[16px] text-muted">When is my next exam?</span>
        <Icon name="right" className="size-4 text-muted" />
      </Link>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:gap-6">
        <div className="glass flex items-center gap-5 p-5">
          <ProgressRing value={tasks.length ? (done / tasks.length) * 100 : 0} label="Tasks completed" />
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold">
              {done} of {tasks.length} tasks done
            </p>
            <dl className="mt-3 flex justify-between gap-2">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-[13px] text-muted">{s.label}</dt>
                  <dd className={cn("text-[24px] font-bold leading-tight tabular-nums", s.className)}>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <nav aria-label="Shortcuts" className="glass grid grid-cols-4 items-center p-3">
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="press flex flex-col items-center gap-1.5 py-1.5 text-[13px] font-medium">
              <GlassIcon name={s.icon} tone={s.tone} className="size-[54px]" />
              {s.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="min-w-0 space-y-6">
          <section>
            <SectionTitle action={<SectionLink href="/tasks">See all</SectionLink>}>Today &amp; overdue</SectionTitle>
            {current.length ? (
              list(current.slice(0, 5))
            ) : (
              <EmptyState
                icon="check"
                title="Nothing due right now"
                description={subjects.length === 0 ? "Enroll in a subject to get started." : "You're all caught up."}
              />
            )}
          </section>
          {upcoming.length > 0 && (
            <section>
              <SectionTitle>Upcoming</SectionTitle>
              {list(upcoming.slice(0, 4))}
            </section>
          )}
          {noDeadline.length > 0 && (
            <section>
              <SectionTitle>No deadline</SectionTitle>
              {list(noDeadline.slice(0, 4))}
            </section>
          )}
        </div>
        <section className="min-w-0">
          <SectionTitle action={<SectionLink href="/subjects">Manage</SectionLink>}>Your subjects</SectionTitle>
          {subjects.length ? (
            <div className="glass rows overflow-hidden">
              {subjects.slice(0, 4).map((s) => (
                <SubjectCard key={s.id} subject={s} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="book"
              tone="blue"
              title="No subjects enrolled"
              description="Enroll in subjects to start organizing your tasks."
              action={
                <Link href="/subjects" className={buttonClass()}>
                  Browse subjects
                </Link>
              }
            />
          )}
        </section>
      </div>
    </Screen>
  );
}
