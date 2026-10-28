import { gpaFor } from "@/features/grades/calculations";
import { GPA_SCALE } from "@/features/grades/defaults";
import { formatNumber } from "@/features/grades/format";
import type { TermSummary } from "@/features/grades/types";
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
        "bg-card-light p-4 dark:bg-card-dark",
        accent && "bg-primary/15 dark:bg-primary/15",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold leading-none">{value}</p>
      <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>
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
    <section className="card mb-4 overflow-hidden">
      <div className="grid grid-cols-2 gap-px bg-separator-light dark:bg-separator-dark sm:grid-cols-4">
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

      <details className="group border-t border-separator-light px-4 py-3 dark:border-separator-dark">
        <summary className="cursor-pointer list-none text-[11px] font-medium text-ink-muted">
          GPA scale
          <span className="ml-1 inline-block transition group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-ink-muted sm:grid-cols-4">
          {GPA_SCALE.map((entry) => (
            <div key={entry.letter} className="flex items-center justify-between gap-2">
              <span>{entry.range}</span>
              <span className="font-medium text-ink dark:text-ink-inverse">
                {entry.points.toFixed(2)} {entry.letter}
              </span>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
