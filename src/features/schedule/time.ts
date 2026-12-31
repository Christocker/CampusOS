import type { ClassTime, Subject } from "@prisma/client";

export type ClassRow = ClassTime & { subject: Subject };

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** "13:30" → 810. Null unless it is a real time. */
export function toMinutes(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)(?::\d\d)?$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Reads the class fields of a form. Used by the browser and the server. */
export function parseClass(formData: FormData) {
  const days = [...new Set(formData.getAll("day").map(String))].filter((d) => /^[0-6]$/.test(d)).map(Number);
  const startMinute = toMinutes(String(formData.get("start") ?? ""));
  const endMinute = toMinutes(String(formData.get("end") ?? ""));
  const room = String(formData.get("room") ?? "").trim().toUpperCase();
  if (!days.length) return { error: "Pick at least one day." };
  if (startMinute === null || endMinute === null) return { error: "Start and end times are required." };
  if (endMinute <= startMinute) return { error: "End must be after the start." };
  if (room.length > 60) return { error: "Room is too long." };
  return { days, startMinute, endMinute, room: room || null };
}

/** The same fields where a class is optional: null when none were filled in. */
export function parseOptionalClass(formData: FormData) {
  const blank = ["day", "start", "end", "room"].every((name) => !String(formData.get(name) ?? "").trim());
  return blank ? null : parseClass(formData);
}

/** 810 → "13:30", for time inputs. */
export const toInput = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** 810 → "1:30 PM" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const formatRange = (c: { startMinute: number; endMinute: number }) =>
  `${formatMinutes(c.startMinute)} – ${formatMinutes(c.endMinute)}`;

/** Puts classes that overlap side by side. Expects one day, sorted by start. */
export function layOut<T extends { startMinute: number; endMinute: number }>(classes: T[]) {
  const placed: { item: T; lane: number; lanes: number }[] = [];
  let cluster: typeof placed = [];
  let ends: number[] = [];
  const flush = () => {
    for (const p of cluster) p.lanes = ends.length;
    placed.push(...cluster);
    cluster = [];
    ends = [];
  };
  for (const item of classes) {
    if (ends.every((end) => end <= item.startMinute)) flush();
    const free = ends.findIndex((end) => end <= item.startMinute);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = item.endMinute;
    cluster.push({ item, lane, lanes: 1 });
  }
  flush();
  return placed;
}
