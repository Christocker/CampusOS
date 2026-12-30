import type { CalendarEvent, Subject, Task } from "@prisma/client";

export type TaskRow = Task & { subject?: Subject | null };
export type EventRow = CalendarEvent & { subject: Subject | null; user: { name: string } };

/** Something with a date to keep in mind: a task, an exam or an event. */
export type Item = { at: Date | null; task: TaskRow; event?: undefined } | { at: Date; event: EventRow; task?: undefined };

/** Tasks and events as one list, soonest first; those without a date go last. */
export function mergeItems(tasks: TaskRow[], events: EventRow[]): Item[] {
  const items: Item[] = [
    ...tasks.map((task) => ({ at: task.deadline, task })),
    ...events.map((event) => ({ at: event.start, event })),
  ];
  return items.sort((a, b) => (a.at?.getTime() ?? Infinity) - (b.at?.getTime() ?? Infinity) || 0);
}

export type Timing = "done" | "overdue" | "today" | "upcoming" | "undated";

/**
 * Where an item belongs right now. Exams and events can't be ticked off, so
 * they count as done once their last day is over, and are never overdue.
 */
export function timingOf(item: Item, taskDone: boolean, now = new Date()): Timing {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (item.event) {
    if ((item.event.end ?? item.event.start) < today) return "done";
    return item.event.start < tomorrow ? "today" : "upcoming";
  }
  if (taskDone) return "done";
  if (!item.at) return "undated";
  return item.at < today ? "overdue" : item.at < tomorrow ? "today" : "upcoming";
}
