import type { QuickId } from "./questions";
import { addDays, dayLabel, isAhead, isOverdue, type Schedule, type ScheduleItem } from "./schedule";

const MAX_LINES = 8;

export function quickAnswer(id: QuickId, s: Schedule): string {
  const line = (i: ScheduleItem) =>
    `• ${i.title}${i.place ? ` (${i.place})` : ""}\n   ${dayLabel(i.day!, s.today)}${i.time ? `, ${i.time}` : ""}`;
  const list = (title: string, items: ScheduleItem[]) =>
    [title, ...items.slice(0, MAX_LINES).map(line), ...(items.length > MAX_LINES ? [`…and ${items.length - MAX_LINES} more`] : [])].join("\n");

  if (id === "exam") {
    const exams = s.items.filter((i) => i.kind === "exam" && !i.done && isAhead(i, s));
    if (!exams.length) return "I don't see any upcoming exams. Add one in Calendar with the type Exam, and I'll find it.";
    return list(exams.length === 1 ? "Your next exam:" : "Your next exams:", exams.slice(0, 3));
  }
  if (id === "week") {
    const end = addDays(s.today, 7);
    const due = s.items.filter((i) => !i.done && isAhead(i, s) && i.day! <= end);
    return due.length ? list("In the next 7 days:", due) : "Nothing in the next 7 days. Enjoy!";
  }
  const late = s.items.filter((i) => isOverdue(i, s));
  return late.length ? list("Overdue:", late) : "Nothing overdue. You're all caught up!";
}
