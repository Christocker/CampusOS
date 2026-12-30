"use client";

import { cn } from "@/lib/utils";

/** iOS segmented control: equal segments with a thumb that slides between them. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  label: string;
}) {
  const index = options.findIndex((o) => o.value === value);
  return (
    <div role="group" aria-label={label} className="relative flex rounded-full bg-ink/[0.08] p-[3px]">
      {index >= 0 && (
        <span className="pointer-events-none absolute inset-[3px]">
          <span
            className="block h-full rounded-full bg-[var(--thumb-bg)] shadow-[0_2px_8px_rgb(0_0_0/0.14),0_0_0_0.5px_rgb(0_0_0/0.05)] transition-transform duration-[380ms] ease-[var(--ease)]"
            style={{ width: `${100 / options.length}%`, transform: `translateX(${index * 100}%)` }}
          />
        </span>
      )}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative min-h-[44px] min-w-0 flex-1 truncate rounded-full px-3 text-[14px] font-semibold transition-colors duration-200",
            o.value === value ? "text-ink" : "text-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
