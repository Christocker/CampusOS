"use client";

import { useState } from "react";
import { Input, Label } from "@/components/ui/Input";
import { DAYS, toInput, type ClassRow } from "@/features/schedule/time";
import { cn } from "@/lib/utils";

/** Days, times and room of a weekly class. An existing class has just one day. */
export function ClassTimeFields({ row, required }: { row?: ClassRow; required?: boolean }) {
  const [days, setDays] = useState<number[]>(row ? [row.day] : []);
  const [start, setStart] = useState(row ? toInput(row.startMinute) : "");
  const [end, setEnd] = useState(row ? toInput(row.endMinute) : "");
  const [room, setRoom] = useState(row?.room ?? "");

  const pick = (day: number) =>
    setDays((now) => (row ? [day] : now.includes(day) ? now.filter((d) => d !== day) : [...now, day]));

  return (
    <>
      <fieldset>
        <legend className="mb-1.5 px-1 text-[13px] font-medium text-muted">{row ? "Day" : required ? "Days" : "Class days (optional)"}</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {DAYS.map((name, day) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-pressed={days.includes(day)}
              onClick={() => pick(day)}
              className={cn(
                "press h-11 rounded-2xl text-[13px] font-semibold",
                days.includes(day) ? "bg-[#00703C] text-white" : "bg-ink/[0.08] text-muted",
              )}
            >
              {name.slice(0, 3)}
            </button>
          ))}
        </div>
        {days.map((day) => (
          <input key={day} type="hidden" name="day" value={day} />
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <Label htmlFor="class-start">Starts</Label>
          <Input id="class-start" name="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required={required} />
        </div>
        <div className="min-w-0">
          <Label htmlFor="class-end">Ends</Label>
          <Input id="class-end" name="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required={required} />
        </div>
      </div>
      <div>
        <Label htmlFor="class-room">Room (optional)</Label>
        <Input id="class-room" name="room" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="e.g. ROOM 204" autoCapitalize="characters" maxLength={60} />
      </div>
    </>
  );
}
