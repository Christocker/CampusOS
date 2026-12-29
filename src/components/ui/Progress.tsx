import { cn } from "@/lib/utils";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function ProgressBar({ value, label, className = "h-2" }: { value: number; label: string; className?: string }) {
  const pct = clamp(value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("w-full overflow-hidden rounded-full bg-ink/[0.09]", className)}
    >
      {/* Moved with a transform, so filling never triggers layout. */}
      <div
        className="size-full rounded-full bg-gradient-to-r from-[#35C27E] to-[#00854A] transition-transform duration-700 ease-[var(--ease)]"
        style={{ transform: `translateX(${pct - 100}%)` }}
      />
    </div>
  );
}

export function ProgressRing({ value, label }: { value: number; label: string }) {
  const pct = clamp(value);
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-[104px] shrink-0" role="img" aria-label={`${label}: ${pct}%`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4FD694" />
            <stop offset="1" stopColor="#007A43" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="11" className="stroke-ink/[0.09]" />
        {pct > 0 && (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="url(#ring)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct / 100)}
            className="ring-value"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[24px] font-bold tabular-nums tracking-tight">
        {pct}
        <span className="text-[14px] font-semibold text-muted">%</span>
      </span>
    </div>
  );
}
