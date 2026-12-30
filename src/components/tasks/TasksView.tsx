"use client";

import { useMemo, useState } from "react";
import { Screen } from "@/components/layout/Screen";
import { ItemList } from "@/components/items/ItemList";
import { ItemFormModal } from "@/components/forms";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { mergeItems, timingOf, type EventRow, type TaskRow, type Timing } from "@/lib/items";
import type { Subject } from "@prisma/client";

const tabs = ["To do", "Overdue", "Today", "Upcoming", "Done", "All"] as const;
type Tab = (typeof tabs)[number];

function inTab(tab: Tab, timing: Timing) {
  if (tab === "All") return true;
  if (tab === "To do") return timing !== "done";
  return timing === tab.toLowerCase();
}

export function TasksView({
  tasks,
  events,
  subjects,
  completionMap,
}: {
  tasks: TaskRow[];
  events: EventRow[];
  subjects: Subject[];
  completionMap: Map<string, boolean>;
}) {
  const [tab, setTab] = useState<Tab>("To do");
  const [open, setOpen] = useState(false);
  const lists = useMemo(() => {
    const now = new Date();
    const items = mergeItems(tasks, events).map((item) => ({
      item,
      timing: timingOf(item, !!item.task && completionMap.get(item.task.id) === true, now),
    }));
    return new Map(tabs.map((t) => [t, items.filter((i) => inTab(t, i.timing)).map((i) => i.item)]));
  }, [tasks, events, completionMap]);
  const filtered = lists.get(tab)!;

  return (
    <>
      <Screen
        title="Tasks"
        subtitle={`${tasks.length + events.length} total · exams and events included`}
        className="space-y-4"
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Icon name="plus" className="size-[18px]" /> New
          </Button>
        }
      >
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0" role="group" aria-label="Filter">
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
              {t !== "All" && t !== "Done" && lists.get(t)!.length > 0 && (
                <span className="ml-1.5 tabular-nums opacity-70">{lists.get(t)!.length}</span>
              )}
            </button>
          ))}
        </div>

        {filtered.length ? (
          <ItemList key={tab} items={filtered} completionMap={completionMap} subjects={subjects} />
        ) : (
          <EmptyState
            key={tab}
            icon="tasks"
            title="Nothing here"
            description="Add a task, exam or event to stay on track."
            action={<Button onClick={() => setOpen(true)}>Add something</Button>}
          />
        )}
      </Screen>
      {open && <ItemFormModal onClose={() => setOpen(false)} subjects={subjects} />}
    </>
  );
}
