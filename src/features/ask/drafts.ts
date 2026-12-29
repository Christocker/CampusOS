import { z } from "zod";
import { SUBJECT_COLORS } from "@/lib/constants";

export const DRAFT_KINDS = ["exam", "event", "task", "subject"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

/** Something the AI suggests adding. Nothing is saved until the person taps Add. */
export type Draft = {
  kind: DraftKind;
  title: string;
  subjectId: string | null;
  date: string | null;
  time: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  notes: string;
  classCode: string;
  professor: string;
  color: string;
  /** Something to check before adding. */
  warning: string | null;
};

/** `correction` means these replace the cards shown just before. */
export type DraftReply = { drafts: Draft[]; correction: boolean };

type SubjectRow = { id: string; name: string; color: string };

const MAX_DRAFTS = 5;

const text = (max: number) => z.string().transform((s) => s.trim().slice(0, max)).catch("");
const isRealDay = (day: string) => {
  const at = Date.parse(`${day}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(day);
};

// Lenient on purpose: a missing or odd detail becomes a blank for the person to fill in.
const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

const suggestion = z.object({
  weekday: z.enum(WEEKDAYS).nullable().catch(null),
  kind: z.enum(DRAFT_KINDS),
  title: text(120),
  subject: z.string().nullable().catch(null),
  date: z.string().nullable().catch(null),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().catch(null),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).catch("MEDIUM"),
  notes: text(500),
  classCode: text(20),
  professor: text(80),
});

// Without "sat" and "sun", which are also ordinary words.
const DAY_WORDS: Record<(typeof WEEKDAYS)[number], RegExp> = {
  SUN: /\b(sunday|linggo)\b/i,
  MON: /\b(mon|monday|lunes)\b/i,
  TUE: /\b(tues?|tuesday|martes)\b/i,
  WED: /\b(wed|wednesday|miyerkules|myerkules)\b/i,
  THU: /\b(thu|thurs?|thursday|huwebes)\b/i,
  FRI: /\b(fri|friday|biyernes|byernes)\b/i,
  SAT: /\b(saturday|sabado)\b/i,
};
/** The weekday in a message, when it names exactly one. */
function onlyDayIn(message: string) {
  const named = WEEKDAYS.filter((d) => DAY_WORDS[d].test(message));
  return named.length === 1 ? named[0]! : null;
}

/** Accepts YYYY-MM-DD, or MM-DD for the next time that day comes. */
function withYear(date: string | null, today: string): string | null {
  if (!date) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return isRealDay(date) ? date : null;
  // Also "YYYY-01-14", which AI models write when they weren't told the year.
  const monthDay = /^\D*(\d{2}-\d{2})$/.exec(date)?.[1];
  if (!monthDay) return null;
  const year = Number(today.slice(0, 4));
  // Up to 8 years covers February 29.
  for (let y = year; y <= year + 8; y++) {
    const day = `${y}-${monthDay}`;
    if (day >= today && isRealDay(day)) return day;
  }
  return null;
}

/** Words that can mean a later week or an exact date, e.g. "next Friday" or "Friday the 15th". */
const LATER_WORDS =
  /next|follow|after|week|linggo|sunod|\d(st|nd|rd|th)\b|\d[/-]\d|\b(jan|feb|mar|apr|may \d|jun|jul|aug|sep|oct|nov|dec|ene|peb|abr|hun|hul|ago|set|okt|nob|dis)/i;

/**
 * AI models miscount days. When the student named a weekday, a date on another
 * day is wrong, and so is one a week late unless they said something like "next".
 */
function matchWeekday(date: string | null, weekday: (typeof WEEKDAYS)[number] | null, today: string, said: string): string | null {
  if (!weekday) return date;
  const dayOf = (at: number) => WEEKDAYS[new Date(at).getUTCDay()];
  const daysAway = date ? (Date.parse(date) - Date.parse(today)) / 86_400_000 : 0;
  const weekLate = daysAway > 7 && daysAway <= 14 && !LATER_WORDS.test(said);
  if (date && dayOf(Date.parse(date)) === weekday && !weekLate) return date;
  for (let n = 1; n <= 7; n++) {
    const at = Date.parse(today) + n * 86_400_000;
    if (dayOf(at) === weekday) return new Date(at).toISOString().slice(0, 10);
  }
  return date;
}

/** How a subject is named to the AI, so it can't mix up similar names. */
export const subjectRef = (index: number) => `S${index + 1}`;

function findSubject(ref: string | null, subjects: SubjectRow[]): string | null {
  if (!ref) return null;
  const byRef = subjects.find((_, i) => subjectRef(i) === ref.trim().toUpperCase());
  if (byRef) return byRef.id;
  // Some models answer with the name. Only an exact, single match is safe.
  const named = subjects.filter((s) => s.name.toUpperCase() === ref.trim().toUpperCase());
  return named.length === 1 ? named[0]!.id : null;
}

/**
 * Reads `{"add": [...]}` out of an AI reply. Returns null for an ordinary
 * answer, and an empty list when it tried to add something but made no sense.
 * `said` is what the student typed, latest last, used to double-check the dates.
 */
export function parseDrafts(reply: string, subjects: SubjectRow[], today: string, said: string[]): DraftReply | null {
  if (!/\{\s*"add"\s*:/.test(reply)) return null;
  const nothing = { drafts: [], correction: false };
  let add: unknown;
  let correction: unknown;
  try {
    ({ add, correction } = JSON.parse(reply.slice(reply.search(/\{\s*"add"\s*:/), reply.lastIndexOf("}") + 1)));
  } catch {
    return nothing;
  }
  if (!Array.isArray(add)) return nothing;

  const used = new Set(subjects.map((s) => s.color));
  // The AI sometimes forgets to pass on the weekday. With one item it must be that one's.
  const saidDay = add.length === 1 ? onlyDayIn(said.at(-1) ?? "") : null;
  const drafts = add.slice(0, MAX_DRAFTS).flatMap((raw): Draft[] => {
    const parsed = suggestion.safeParse(raw);
    if (!parsed.success) return [];
    const { subject, weekday, ...rest } = parsed.data;
    const date = withYear(rest.date, today);
    const isSubject = rest.kind === "subject";
    const color = SUBJECT_COLORS.find((c) => !used.has(c)) ?? SUBJECT_COLORS[0];
    if (isSubject) used.add(color);
    return [
      {
        ...rest,
        date: matchWeekday(date, weekday ?? (date ? saidDay : null), today, said.join(" ")),
        title: isSubject ? rest.title.slice(0, 60) : rest.title,
        subjectId: findSubject(subject, subjects),
        color,
        warning: null,
      },
    ];
  });
  return { drafts, correction: correction === true };
}
