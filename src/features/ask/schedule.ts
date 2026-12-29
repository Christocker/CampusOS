import { prisma } from "@/lib/prisma";
import { isDateOnly } from "@/lib/datetime";
import { getUsableSubjectIds, visibleTaskFilter } from "@/lib/enrollment";

export type ScheduleItem = {
  kind: "exam" | "task" | "event";
  title: string;
  place: string | null;
  notes: string | null;
  /** Calendar day for this person, as YYYY-MM-DD, or null without a date. */
  day: string | null;
  /** e.g. "2:30 PM", or null when no time was chosen. */
  time: string | null;
  at: number;
  /** Null for calendar events, which can't be ticked off. */
  done: boolean | null;
};

export type Schedule = { now: number; today: string; timeZone: string; items: ScheduleItem[] };

const EXAM_WORDS = /\b(exams?|quiz(zes)?|tests?|prelims?|midterms?|finals?|pagsusulit)\b/i;

const dayIn = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const timeIn = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(date);

/** Everything on the calendar and task list that this person can already see in CampusOS. */
export async function loadSchedule(userId: string, timeZone: string): Promise<Schedule> {
  const usable = await getUsableSubjectIds(userId);
  const [tasks, events] = await Promise.all([
    prisma.task.findMany({
      where: { OR: [visibleTaskFilter(userId, usable), { group: { members: { some: { userId } } } }] },
      select: {
        title: true,
        description: true,
        deadline: true,
        subject: { select: { name: true } },
        group: { select: { name: true } },
        completions: { where: { userId, completed: true }, select: { id: true } },
      },
    }),
    prisma.calendarEvent.findMany({
      where: { userId },
      select: { title: true, description: true, start: true, allDay: true, type: true, subject: { select: { name: true } } },
    }),
  ]);

  const items: ScheduleItem[] = [
    ...tasks.map((t): ScheduleItem => {
      const dateOnly = isDateOnly(t.deadline);
      const time = t.deadline && !dateOnly ? timeIn(t.deadline, timeZone) : null;
      return {
        kind: EXAM_WORDS.test(t.title) ? "exam" : "task",
        title: t.title,
        place: t.subject?.name ?? t.group?.name ?? null,
        notes: t.description,
        day: t.deadline && dayIn(t.deadline, dateOnly ? "UTC" : timeZone),
        time: time === "11:59 PM" ? null : time, // the "end of the day" default
        at: t.deadline?.getTime() ?? Infinity,
        done: t.completions.length > 0,
      };
    }),
    ...events.map((e): ScheduleItem => ({
      kind: e.type === "EXAM" || EXAM_WORDS.test(e.title) ? "exam" : "event",
      title: e.title,
      place: e.subject?.name ?? null,
      notes: e.description,
      day: dayIn(e.start, timeZone),
      time: e.allDay ? null : timeIn(e.start, timeZone),
      at: e.start.getTime(),
      done: null,
    })),
  ];
  // By day first: a date without a time must not sort after a timed one.
  items.sort((a, b) => (a.day ?? "9").localeCompare(b.day ?? "9") || a.at - b.at);

  const now = new Date();
  return { now: now.getTime(), today: dayIn(now, timeZone), timeZone, items };
}

export const isAhead = (i: ScheduleItem, s: Schedule) =>
  i.day !== null && (i.time ? i.at >= s.now : i.day >= s.today);
export const isOverdue = (i: ScheduleItem, s: Schedule) => i.day !== null && i.done === false && !isAhead(i, s);

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function dayLabel(day: string, today?: string): string {
  if (day === today) return "Today";
  if (today && day === addDays(today, 1)) return "Tomorrow";
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
