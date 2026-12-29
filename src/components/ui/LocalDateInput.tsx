"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { isDateOnly } from "@/lib/datetime";

const pad = (n: number) => String(n).padStart(2, "0");

function parts(d?: Date | null): { date: string; time: string } {
  if (!d) return { date: "", time: "" };
  // Date-only values have no time to show; use a fixed calendar date.
  if (isDateOnly(d)) {
    return {
      date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
      time: "",
    };
  }
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

type Props = {
  name: string;
  value?: Date | null;
  id?: string;
  required?: boolean;
  /** Accessible name when there is no visible <label>. */
  label?: string;
};

/**
 * Date/time pickers whose defaultValue is derived from the browser's local
 * timezone. SSR renders them empty and they remount after hydration (via a
 * key swap), so server/client timezone differences never cause hydration
 * mismatches or wrong pre-filled values.
 */
export function LocalDateInput(props: Props) {
  return <LocalInput type="date" part="date" {...props} />;
}

export function LocalTimeInput(props: Props) {
  return <LocalInput type="time" part="time" {...props} />;
}

function LocalInput({ value, label, part, ...props }: Props & { type: string; part: "date" | "time" }) {
  const mounted = useMounted();
  return (
    <Input
      key={mounted ? `m-${value?.getTime?.() ?? "x"}` : "s"}
      aria-label={label}
      defaultValue={mounted ? parts(value)[part] : ""}
      {...props}
    />
  );
}
