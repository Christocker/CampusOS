"use client";

import { useEffect, useState } from "react";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { ClassFormModal } from "@/components/forms";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { DAYS, formatMinutes, formatRange, layOut, type ClassRow } from "@/features/schedule/time";
import { cn } from "@/lib/utils";
import type { SubjectOption } from "@/lib/constants";

const HOUR_PX = 64;

/** The weekly classes: a list by day on phones, a timetable on desktops. */
export function ScheduleView({ classes, subjects }: { classes: ClassRow[]; subjects: SubjectOption[] }) {
  const [form, setForm] = useState<{ row?: ClassRow } | null>(null);
  // Set after loading: the server may be on a different day than the browser.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(new Date().getDay()), []);

  const week = DAYS.map((name, day) => ({ name, day, rows: classes.filter((c) => c.day === day) }));
  const open = (row: ClassRow) => setForm({ row });

  return (
    <>
      <Screen
        title="Schedule"
        actions={
          subjects.length > 0 && (
            <Button size="sm" onClick={() => setForm({})}>
              <Icon name="plus" className="size-[18px]" /> New
            </Button>
          )
        }
      >
        {classes.length ? (
          <>
            <div className="space-y-6 lg:hidden">
              {week
                .filter((d) => d.rows.length)
                .map((d) => (
                  <section key={d.day}>
                    <SectionTitle action={d.day === today && <span className="text-[15px] font-semibold text-tint">Today</span>}>{d.name}</SectionTitle>
                    <div className="glass rows overflow-hidden">
                      {d.rows.map((c) => (
                        <button key={c.id} type="button" onClick={() => open(c)} className="press-row flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left">
                          <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: c.subject.color }} />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-[16px] font-medium leading-snug [overflow-wrap:anywhere]">{c.subject.name}</span>
                            <span className="block text-[13px] text-muted [overflow-wrap:anywhere]">
                              {formatRange(c)}
                              {c.room && ` · ${c.room}`}
                            </span>
                          </span>
                          <Icon name="right" className="size-4 text-muted" />
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
            </div>
            {/* Weekends only take up a column when they have classes. */}
            <Timetable days={week.filter((d) => d.rows.length || (d.day > 0 && d.day < 6))} today={today} onOpen={open} />
          </>
        ) : (
          <EmptyState
            icon="clock"
            title="No classes yet"
            description={subjects.length ? "Add the days and times your classes meet each week." : "Enroll in a subject first, then add its class times."}
          />
        )}
      </Screen>
      {form && <ClassFormModal onClose={() => setForm(null)} subjects={subjects} row={form.row} />}
    </>
  );
}

function Timetable({
  days,
  today,
  onOpen,
}: {
  days: { name: string; day: number; rows: ClassRow[] }[];
  today: number | null;
  onOpen: (row: ClassRow) => void;
}) {
  const all = days.flatMap((d) => d.rows);
  const first = Math.floor(Math.min(...all.map((c) => c.startMinute)) / 60);
  const last = Math.ceil(Math.max(...all.map((c) => c.endMinute)) / 60);
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const y = (minute: number) => ((minute - first * 60) / 60) * HOUR_PX;
  const columns = { gridTemplateColumns: `68px repeat(${days.length}, minmax(0, 1fr))` };

  return (
    <div className="glass hidden p-4 lg:block">
      <div className="grid pb-4 text-center text-[13px] font-semibold text-muted" style={columns}>
        <span />
        {days.map((d) => (
          <span key={d.day}>
            <span className={cn("inline-block rounded-full px-3 py-1", d.day === today && "bg-brand/[0.13] text-tint")}>{d.name}</span>
          </span>
        ))}
      </div>
      <div className="relative mb-2 grid" style={{ ...columns, height: (last - first) * HOUR_PX }}>
        {hours.map((h) => (
          <div key={h} aria-hidden="true" className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 items-center" style={{ top: y(h * 60) }}>
            <span className="w-[68px] pr-3 text-right text-[11px] tabular-nums text-muted">{formatMinutes((h % 24) * 60)}</span>
            <span className="h-px flex-1 bg-[var(--line)]" />
          </div>
        ))}
        <span />
        {days.map((d) => (
          <div key={d.day} className="relative">
            {layOut(d.rows).map(({ item: c, lane, lanes }) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpen(c)}
                title={`${c.subject.name}, ${formatRange(c)}${c.room ? `, ${c.room}` : ""}`}
                aria-label={`${c.subject.name}, ${d.name}, ${formatRange(c)}${c.room ? `, ${c.room}` : ""}`}
                className="press absolute flex flex-col overflow-hidden rounded-xl border-l-4 px-2 py-1 text-left"
                style={{
                  top: y(c.startMinute) + 1,
                  height: Math.max(24, y(c.endMinute) - y(c.startMinute) - 2),
                  left: `calc(${(lane / lanes) * 100}% + 3px)`,
                  width: `calc(${100 / lanes}% - 6px)`,
                  borderColor: c.subject.color,
                  backgroundColor: `${c.subject.color}30`,
                }}
              >
                <span className="shrink-0 truncate text-[13px] font-semibold leading-4">{c.subject.name}</span>
                {/* Short classes only have room for the name. */}
                {c.endMinute - c.startMinute >= 40 && <span className="shrink-0 truncate text-[11px] leading-4 text-muted">{formatRange(c)}</span>}
                {c.room && c.endMinute - c.startMinute >= 55 && <span className="truncate text-[11px] leading-4 text-muted">{c.room}</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
