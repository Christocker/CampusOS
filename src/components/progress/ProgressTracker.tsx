"use client";

import { useMemo, useState } from "react";
import { Screen } from "@/components/layout/Screen";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { Segmented } from "@/components/ui/Segmented";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { isDateOnly } from "@/lib/datetime";

type Subject = { id: string; name: string; color: string; classCode?: string | null };
type User = { id: string; name: string };
type Task = { id: string; title: string; subjectId: string | null; userId: string; deadline?: Date | null };
type Enrollment = { userId: string; subjectId: string };

const TABS = [
  { value: "leaderboard", label: "Leaderboard" },
  { value: "tasks", label: "Task Progress" },
] as const;

const percent = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

function formatDue(d: Date | null | undefined) {
  if (!d) return "No deadline";
  const date = new Date(d);
  if (isDateOnly(date)) {
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
  }
  // 00:00 = no explicit time; 23:59 = legacy date-only end-of-day default.
  const hasTime =
    !(date.getHours() === 0 && date.getMinutes() === 0) && !(date.getHours() === 23 && date.getMinutes() === 59);
  const day = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return hasTime ? `${day} ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : day;
}

export function ProgressTracker({
  subjects,
  users,
  tasks,
  completionMap,
  enrollments,
  currentUserId,
}: {
  subjects: Subject[];
  users: User[];
  tasks: Task[];
  completionMap: Map<string, boolean>;
  enrollments: Enrollment[];
  currentUserId: string;
}) {
  const [tab, setTab] = useState<"leaderboard" | "tasks">("leaderboard");
  const [expanded, setExpanded] = useState<string | null>(null);

  // Subject tasks are shared by everyone enrolled in that subject, so a
  // user's workload = tasks in their subjects + tasks they created. For the
  // viewer, their subjects are the ones shown on this page.
  const { mine, userStats, bySubject, names } = useMemo(() => {
    const isDone = (t: Task, userId: string) => completionMap.get(`${t.id}:${userId}`) === true;
    const statsFor = (userId: string, subjectIds: Set<string> | undefined) => {
      let total = 0;
      let done = 0;
      for (const t of tasks) {
        if (t.userId !== userId && !(t.subjectId && subjectIds?.has(t.subjectId))) continue;
        total++;
        if (isDone(t, userId)) done++;
      }
      return { total, done, pct: percent(done, total) };
    };

    const enrolled = new Map<string, Set<string>>();
    for (const e of enrollments) {
      const set = enrolled.get(e.userId);
      if (set) set.add(e.subjectId);
      else enrolled.set(e.userId, new Set([e.subjectId]));
    }

    const due = (t: Task) => (t.deadline ? new Date(t.deadline).getTime() : Infinity);
    return {
      mine: statsFor(currentUserId, new Set(subjects.map((s) => s.id))),
      userStats: users
        .map((u) => ({ ...u, ...statsFor(u.id, enrolled.get(u.id)) }))
        .filter((u) => u.total > 0 || u.id === currentUserId)
        .sort((a, b) => b.pct - a.pct || b.done - a.done),
      bySubject: subjects
        .map((s) => {
          const list = tasks
            .filter((t) => t.subjectId === s.id)
            .map((t) => ({ ...t, isDone: isDone(t, currentUserId) }))
            .sort((a, b) => (due(a) === due(b) ? 0 : due(a) - due(b)));
          return { ...s, tasks: list, done: list.filter((t) => t.isDone).length };
        })
        .filter((s) => s.tasks.length > 0),
      names: new Map(users.map((u) => [u.id, u.name])),
    };
  }, [subjects, users, tasks, completionMap, enrollments, currentUserId]);

  return (
    <Screen title="Progress" back="/" className="space-y-5">
      <div className="glass flex items-center gap-5 p-5">
        <ProgressRing value={mine.pct} label="Overall progress" />
        <div>
          <p className="text-[20px] font-bold tracking-tight">Overall</p>
          <p className="text-[16px] text-muted">
            {mine.done} of {mine.total} tasks done
          </p>
        </div>
      </div>

      <Segmented label="Progress view" options={TABS} value={tab} onChange={setTab} />

      {tab === "leaderboard" ? (
        <div key="leaderboard" className="glass rows rows-long overflow-hidden">
          {userStats.map((u, i) => (
            <div key={u.id} className={cn("px-4 py-3.5", u.id === currentUserId && "bg-brand/[0.07]")}>
              <div className="mb-2.5 flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-[15px] font-bold tabular-nums",
                    i === 0 ? "bg-[#00703C] text-white" : "bg-ink/[0.07] text-muted",
                  )}
                >
                  {i === 0 ? <Icon name="trophy" className="size-[18px]" /> : i + 1}
                  {i === 0 && <span className="sr-only">1</span>}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-medium">
                    {u.name}
                    {u.id === currentUserId && <span className="ml-1.5 text-[14px] font-semibold text-tint">You</span>}
                  </p>
                  <p className="text-[13px] text-muted">
                    {u.done} of {u.total} tasks done
                  </p>
                </div>
                <span className="text-[17px] font-bold tabular-nums">{u.pct}%</span>
              </div>
              <ProgressBar value={u.pct} label={`${u.name}'s progress`} className="h-1.5" />
            </div>
          ))}
        </div>
      ) : bySubject.length ? (
        <div key="tasks" className="space-y-3">
          {bySubject.map((s) => {
            const isOpen = expanded === s.id;
            return (
              <div key={s.id} className="glass overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : s.id)}
                  className="press-row flex w-full items-center gap-3 px-4 py-4 text-left"
                >
                  <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-medium">
                      {s.classCode ? `[${s.classCode}] ` : ""}
                      {s.name}
                    </span>
                    <span className="block text-[13px] text-muted">
                      {s.done} of {s.tasks.length} done
                    </span>
                  </span>
                  <span className="text-[16px] font-bold tabular-nums">{percent(s.done, s.tasks.length)}%</span>
                  <Icon name="down" className={cn("size-4 text-muted transition-transform duration-300", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="rows rise border-t-[0.5px] border-line">
                    {s.tasks.map((t) => (
                      <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full",
                            t.isDone ? "bg-[#00854A] text-white" : "ring-[1.5px] ring-inset ring-ink/25",
                          )}
                        >
                          {t.isDone && <Icon name="check" className="size-3.5" strokeWidth={3.4} />}
                          <span className="sr-only">{t.isDone ? "Done" : "Not done"}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block truncate text-[15px] font-medium", t.isDone && "text-muted line-through")}>{t.title}</span>
                          <span className="block text-[13px] text-muted" suppressHydrationWarning>
                            {formatDue(t.deadline)}
                          </span>
                        </span>
                        <span className={cn("max-w-[40%] truncate text-[13px] font-medium", t.userId === currentUserId ? "text-tint" : "text-muted")}>
                          {t.userId === currentUserId ? "Yours" : `by ${names.get(t.userId) ?? "—"}`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon="chart" title="No subjects with tasks yet" description="Progress appears here once your subjects have tasks." />
      )}
    </Screen>
  );
}
