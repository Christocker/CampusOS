import type { Priority, TaskStatus, EventType, Subject } from "@prisma/client";

export const SUBJECT_COLORS = [
  "#007AFF",
  "#34C759",
  "#FF9500",
  "#FF3B30",
  "#AF52DE",
  "#5856D6",
  "#FF2D55",
  "#00C7BE",
  "#FFCC00",
  "#8E8E93",
  "#FF6B6B",
  "#48DBFB",
  "#FECA57",
  "#1DD1A1",
  "#EE5A24",
  "#A3CB38",
  "#6C5CE7",
  "#FD79A8",
  "#00B894",
  "#E17055",
] as const;

/** What a subject picker needs. */
export type SubjectOption = Pick<Subject, "id" | "name" | "classCode">;

export const TASK_STATUS: Record<TaskStatus, { label: string; className: string }> = {
  NOT_STARTED: { label: "Not Started", className: "bg-ink/[0.07] text-muted" },
  IN_PROGRESS: { label: "In Progress", className: "bg-warning/[0.13] text-warning" },
  SUBMITTED: { label: "Submitted", className: "bg-[#0A6BEF]/[0.13] text-[#0B5BC9] dark:text-[#7DB8FF]" },
  COMPLETED: { label: "Completed", className: "bg-success/[0.13] text-success" },
};

/** Marks follow iOS Reminders: more exclamation marks, higher priority. */
export const PRIORITY: Record<Priority, { label: string; mark: string; className: string }> = {
  LOW: { label: "Low", mark: "!", className: "text-muted" },
  MEDIUM: { label: "Medium", mark: "!!", className: "text-warning" },
  HIGH: { label: "High", mark: "!!!", className: "text-danger" },
};

export const EVENT_TYPE: Record<EventType, { label: string; color: string }> = {
  TASK: { label: "Task", color: "#007AFF" },
  DEADLINE: { label: "Deadline", color: "#FF3B30" },
  EXAM: { label: "Exam", color: "#FF9500" },
  EVENT: { label: "Event", color: "#34C759" },
};
