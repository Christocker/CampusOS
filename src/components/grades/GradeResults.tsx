import { gpaFor } from "@/features/grades/calculations";
import { GPA_SCALE } from "@/features/grades/defaults";
import { formatNumber } from "@/features/grades/format";
import type { TermSummary } from "@/features/grades/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "glass p-4",
        accent && "ring-2 ring-brand/50",
      )}
    >
      <p className="text-[13px] font-medium text-muted">
        {label}
      </p>
      <p className="mt-1 text-[28px] font-bold leading-none tabular-nums tracking-tight">{value}</p>
      <p className="mt-2 text-[12px] leading-snug text-muted">{hint}</p>
    </div>
  );
}

export function GradeResults({
  midterms,
  finals,
  final,
}: {
  midterms: TermSummary;
  finals: TermSummary;
  final: number | null;
}) {
  const gpa = gpaFor(final);

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Midterms"
          value={formatNumber(midterms.grade)}
          hint={`${midterms.gradedCategories} of ${midterms.totalCategories} categories graded`}
        />
        <Stat
          label="Finals"
          value={formatNumber(finals.grade)}
          hint={`${finals.gradedCategories} of ${finals.totalCategories} categories graded`}
        />
        <Stat
          label="Final grade"
          value={formatNumber(final)}
          hint="50 / 50 midterms + finals"
          accent
        />
        <Stat
          label="GPA"
          value={gpa ? gpa.points.toFixed(2) : "—"}
          hint={gpa ? `${gpa.letter} · US 4.0 scale` : "US 4.0 scale"}
        />
      </div>

      <details className="group glass px-4">
        <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between text-[15px] font-medium [&::-webkit-details-marker]:hidden">
          GPA scale
          <Icon name="down" className="size-4 text-muted transition-transform duration-300 group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-2 gap-x-4 pb-3.5 gap-y-1.5 text-[14px] text-muted sm:grid-cols-4">
          {GPA_SCALE.map((entry) => (
            <div key={entry.letter} className="flex items-center justify-between gap-2">
              <span>{entry.range}</span>
              <span className="font-medium text-ink">
                {entry.points.toFixed(2)} {entry.letter}
              </span>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
