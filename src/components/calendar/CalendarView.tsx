"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { ItemFormModal } from "@/components/forms";
import { Button, RowButton, roundClass } from "@/components/ui/Button";
import { useSwipe } from "@/hooks/useSwipe";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { cn, formatDeadline } from "@/lib/utils";
import { EVENT_TYPE } from "@/lib/constants";
import { deleteEventAction } from "@/features/calendar/actions";
import type { EventRow } from "@/lib/items";
import type { Subject, Task } from "@prisma/client";

type Item = { id: string; title: string; date: Date; color: string; href?: string; event?: EventRow };
type View = "month" | "week" | "day";

const VIEWS = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "day", label: "Day" },
] as const;
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());

export function CalendarView({
  tasks,
  events,
  subjects,
}: {
  tasks: (Task & { subject?: Subject | null })[];
  events: EventRow[];
  subjects: Subject[];
}) {
  const [view, setView] = useState<View>("month");
  const [selected, setSelected] = useState(() => new Date());
  const [dir, setDir] = useState(1);
  const [form, setForm] = useState<{ event?: EventRow } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, start] = useTransition();
  const router = useRouter();
  const today = dayKey(new Date());

  // Group once by day, so each cell is a lookup rather than a scan.
  const byDay = useMemo(() => {
    const items: Item[] = [
      ...tasks.map((t) => ({
        id: t.id,
        title: t.title,
        date: new Date(t.deadline!),
        color: t.subject?.color ?? "#007AFF",
        href: `/tasks/${t.id}`,
      })),
      ...events.map((e) => ({ id: e.id, title: e.title, date: new Date(e.start), color: e.subject?.color ?? EVENT_TYPE[e.type].color, event: e })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());
    const map = new Map<string, Item[]>();
    for (const item of items) {
      const key = dayKey(item.date);
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [tasks, events]);

  const go = (d: Date) => {
    setDir(d < selected ? -1 : 1);
    setSelected(d);
  };
  const shift = (n: number) => {
    if (view === "month") go(new Date(selected.getFullYear(), selected.getMonth() + n, 1));
    else go(addDays(selected, view === "week" ? n * 7 : n));
  };

  const swipe = useSwipe(shift);

  const year = selected.getFullYear();
  const month = selected.getMonth();
  const weekStart = addDays(selected, -selected.getDay());
  const days: (Date | null)[] =
    view === "week"
      ? Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
      : [
          ...Array<null>(new Date(year, month, 1).getDay()).fill(null),
          ...Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => new Date(year, month, i + 1)),
        ];

  const dayLabel = selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const label =
    view === "month"
      ? selected.toLocaleDateString(undefined, { month: "long", year: "numeric" })
      : view === "week"
        ? `Week of ${weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : selected.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const selectedItems = byDay.get(dayKey(selected)) ?? [];

  const remove = async (id: string, shared: boolean) => {
    const ok = await confirmAlert({ title: "Delete this?", message: shared ? "It will disappear for everyone in the subject. This can’t be undone." : "This can’t be undone.", confirm: "Delete", destructive: true });
    if (!ok) return;
    setDeletingId(id);
    start(async () => {
      const res = await deleteEventAction(id);
      setDeletingId(null);
      if (res?.error) showError(res.error);
      router.refresh();
    });
  };

  return (
    <>
      <Screen
        title="Calendar"
        className="space-y-5"
        actions={
          <Button size="sm" onClick={() => setForm({})}>
            <Icon name="plus" className="size-[18px]" /> New
          </Button>
        }
      >
        <Segmented label="Calendar view" options={VIEWS} value={view} onChange={setView} />

        <div className="lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-6">
          <div {...swipe} className={cn("glass touch-pan-y overflow-hidden p-2 sm:p-4", view === "day" && "lg:col-span-2")}>
            <div className="flex items-center gap-2 pb-1 pl-2">
              <p className="flex-1 text-[19px] font-bold tracking-tight" suppressHydrationWarning>
                {label}
              </p>
              {dayKey(selected) !== today && (
                <button type="button" onClick={() => go(new Date())} className="press h-11 px-3 text-[15px] font-semibold text-tint">
                  Today
                </button>
              )}
              <button type="button" onClick={() => shift(-1)} className={roundClass} aria-label="Previous">
                <Icon name="left" className="size-[18px]" />
              </button>
              <button type="button" onClick={() => shift(1)} className={roundClass} aria-label="Next">
                <Icon name="right" className="size-[18px]" />
              </button>
            </div>
            {view !== "day" && (
              <>
                <div className="grid grid-cols-7 pt-2 text-center text-[12px] font-semibold text-muted" aria-hidden="true">
                  {WEEKDAYS.map((w, i) => (
                    <span key={i}>{w}</span>
                  ))}
                </div>
                <div
                  key={view === "month" ? `${year}-${month}` : dayKey(weekStart)}
                  className="slide grid grid-cols-7 gap-y-1 pt-1"
                  style={{ "--dir": dir } as CSSProperties}
                >
                  {days.map((d, i) =>
                    d ? (
                      <DayCell
                        key={i}
                        date={d}
                        items={byDay.get(dayKey(d))}
                        isToday={dayKey(d) === today}
                        isSelected={dayKey(d) === dayKey(selected)}
                        onSelect={() => setSelected(d)}
                        onOpen={() => {
                          setSelected(d);
                          setView("day");
                        }}
                      />
                    ) : (
                      <span key={i} />
                    ),
                  )}
                </div>
              </>
            )}
          </div>

          <section className={cn("mt-6", view === "day" ? "lg:col-span-2 lg:mt-0" : "lg:mt-0")} aria-live="polite">
            <SectionTitle>
              <span suppressHydrationWarning>{dayLabel}</span>
            </SectionTitle>
            {selectedItems.length ? (
              <div key={dayKey(selected)} className="glass rows rise overflow-hidden">
                {selectedItems.map((it) => (
                  <ItemRow
                    key={it.id}
                    item={it}
                    deleting={deletingId === it.id}
                    onEdit={() => setForm({ event: it.event })}
                    onDelete={() => remove(it.id, !!it.event?.subjectId)}
                  />
                ))}
              </div>
            ) : (
              <p className="glass px-4 py-5 text-[15px] text-muted">Nothing scheduled.</p>
            )}
          </section>
        </div>
      </Screen>

      {form && (
        <ItemFormModal onClose={() => setForm(null)} subjects={subjects} defaultKind="event" defaultDate={selected} event={form.event} />
      )}
    </>
  );
}

function DayCell({
  date,
  items = [],
  isToday,
  isSelected,
  onSelect,
  onOpen,
}: {
  date: Date;
  items?: Item[];
  isToday: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      onDoubleClick={onOpen}
      aria-pressed={isSelected}
      aria-label={`${date.toDateString()}${items.length ? `, ${items.length} scheduled` : ""}`}
      className="group flex min-h-[54px] min-w-0 flex-col items-center gap-1 rounded-2xl py-1 sm:min-h-[76px]"
    >
      <span
        className={cn(
          "press flex size-9 items-center justify-center rounded-full text-[16px] tabular-nums",
          isSelected
            ? "bg-[#00703C] font-semibold text-white"
            : isToday
              ? "bg-brand/[0.13] font-bold text-tint"
              : "group-hover:bg-ink/[0.06]",
        )}
      >
        {date.getDate()}
      </span>
      {/* Phones show dots; there is room for titles from tablets up. */}
      <span className="flex h-1.5 gap-[3px] sm:hidden">
        {items.slice(0, 3).map((it) => (
          <span key={it.id} className="size-1.5 rounded-full" style={{ backgroundColor: it.color }} />
        ))}
      </span>
      <span className="hidden w-full flex-col gap-0.5 px-1 sm:flex">
        {items.slice(0, 2).map((it) => (
          <span key={it.id} className="truncate rounded-md px-1.5 text-left text-[11px] font-medium leading-[17px]" style={{ backgroundColor: `${it.color}30` }}>
            {it.title}
          </span>
        ))}
        {items.length > 2 && <span className="text-[11px] text-muted">+{items.length - 2} more</span>}
      </span>
    </button>
  );
}

function ItemRow({
  item,
  deleting,
  onEdit,
  onDelete,
}: {
  item: Item;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const body = (
    <>
      <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[16px] font-medium leading-snug [overflow-wrap:anywhere]">{item.title}</span>
        <span className="block text-[13px] text-muted" suppressHydrationWarning>
          {formatDeadline(item.date)}
        </span>
      </span>
    </>
  );
  if (item.href) {
    return (
      <Link href={item.href} className="press-row flex min-h-[64px] items-center gap-3 px-4 py-2.5">
        {body}
        <Icon name="right" className="size-4 text-muted" />
      </Link>
    );
  }
  return (
    <div className="flex min-h-[64px] items-center gap-3 px-4 py-2.5">
      {body}
      <RowButton icon="pencil" label="Edit event" disabled={deleting} onClick={onEdit} />
      <RowButton icon="trash" tone="danger" label="Delete event" busy={deleting} disabled={deleting} onClick={onDelete} />
    </div>
  );
}
