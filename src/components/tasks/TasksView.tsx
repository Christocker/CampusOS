"use client";

import { useMemo, useState } from "react";
import { Screen } from "@/components/layout/Screen";
import { TaskCard } from "@/components/tasks/TaskCard";
import { TaskFormModal } from "@/components/forms";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import type { Subject, Task } from "@prisma/client";

type TaskWithSubject = Task & { subject?: Subject | null };

const tabs = ["To do", "Overdue", "Today", "Upcoming", "Completed", "All"] as const;
type Tab = (typeof tabs)[number];

function filterTasks(tasks: TaskWithSubject[], completionMap: Map<string, boolean>, tab: Tab) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return tasks.filter((t) => {
    const isDone = completionMap.get(t.id) === true;
    switch (tab) {
      case "All":
        return true;
      case "To do":
        return !isDone;
      case "Completed":
        return isDone;
      // The date tabs never include finished tasks or ones without a deadline.
      case "Overdue":
        return !isDone && !!t.deadline && t.deadline < today;
      case "Today":
        return !isDone && !!t.deadline && t.deadline >= today && t.deadline < tomorrow;
      case "Upcoming":
        return !isDone && !!t.deadline && t.deadline >= tomorrow;
    }
  });
}

export function TasksView({
  tasks,
  subjects,
  completionMap,
}: {
  tasks: TaskWithSubject[];
  subjects: Subject[];
  completionMap: Map<string, boolean>;
}) {
  const [tab, setTab] = useState<Tab>("To do");
  const [open, setOpen] = useState(false);
  const lists = useMemo(
    () => new Map(tabs.map((t) => [t, filterTasks(tasks, completionMap, t)])),
    [tasks, completionMap],
  );
  const filtered = lists.get(tab)!;

  return (
    <>
      <Screen
        title="Tasks"
        subtitle={`${tasks.length} total`}
        className="space-y-4"
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Icon name="plus" className="size-[18px]" /> New
          </Button>
        }
      >
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0" role="group" aria-label="Filter tasks">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "press h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold",
                tab === t ? "bg-[#00703C] text-white" : "bg-ink/[0.07] text-muted",
              )}
            >
              {t}
              {t !== "All" && t !== "Completed" && lists.get(t)!.length > 0 && (
                <span className="ml-1.5 tabular-nums opacity-70">{lists.get(t)!.length}</span>
              )}
            </button>
          ))}
        </div>

        {filtered.length ? (
          <div key={tab} className="glass rows rows-long overflow-hidden">
            {filtered.map((t) => (
              <TaskCard key={t.id} task={t} completed={completionMap.get(t.id) === true} />
            ))}
          </div>
        ) : (
          <EmptyState
            key={tab}
            icon="tasks"
            title="No tasks here"
            description="Create a task to keep your academic life on track."
            action={<Button onClick={() => setOpen(true)}>New task</Button>}
          />
        )}
      </Screen>
      {open && <TaskFormModal onClose={() => setOpen(false)} subjects={subjects} />}
    </>
  );
}
