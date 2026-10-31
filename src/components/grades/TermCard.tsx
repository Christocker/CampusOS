"use client";

import { Info, RotateCcw } from "lucide-react";
import { CategorySettings } from "@/components/grades/CategorySettings";
import { TermTable } from "@/components/grades/TermTable";
import { formatNumber, formatPercent } from "@/features/grades/format";
import {
  TERM_LABELS,
  type CategoryState,
  type TermKey,
  type TermSummary,
} from "@/features/grades/types";

export function TermCard({
  term,
  categories,
  summary,
  onCategoryChange,
  onScoreChange,
  onMaxChange,
  onReset,
}: {
  term: TermKey;
  categories: CategoryState[];
  summary: TermSummary;
  onCategoryChange: (
    categoryId: string,
    patch: Partial<CategoryState>,
  ) => void;
  onScoreChange: (
    categoryId: string,
    index: number,
    value: string,
  ) => void;
  onMaxChange: (
    categoryId: string,
    index: number,
    value: string,
  ) => void;
  onReset: () => void;
}) {
  return (
    <section className="card mb-4 overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
        <div>
          <h2 className="text-base font-semibold">{TERM_LABELS[term]}</h2>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {summary.gradedCategories} of {summary.totalCategories} categories
            graded
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            Term grade
          </p>
          <p className="text-2xl font-bold leading-tight">
            {formatNumber(summary.grade)}
          </p>
        </div>
      </div>

      {!summary.weightsValid && (
        <p className="mx-4 mb-3 rounded-lg bg-danger/10 px-3 py-1.5 text-[11px] text-danger">
          Weights total {formatPercent(summary.weightTotal)} — they should add
          up to 100%.
        </p>
      )}

      <div className="mx-4 mb-3 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-[11px] leading-relaxed text-ink/80 dark:text-ink-inverse/80">
        <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <p>
          Type each score in the top box and its max in the small box
          underneath — for example <span className="font-semibold">45 / 50</span>.
          Every activity can have a different max. Blank scores are ignored.
        </p>
      </div>

      <TermTable
        categories={categories}
        onScoreChange={onScoreChange}
        onMaxChange={onMaxChange}
      />

      <div className="flex items-center justify-between px-4 pb-1 pt-3">
        <h3 className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
          Weights &amp; quantities
        </h3>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-ink-muted transition hover:bg-ink/5 hover:text-ink dark:hover:bg-ink-inverse/10 dark:hover:text-ink-inverse"
        >
          <RotateCcw className="size-3" />
          Reset
        </button>
      </div>

      <div className="pb-2">
        <CategorySettings
          categories={categories}
          onCategoryChange={onCategoryChange}
        />
      </div>
    </section>
  );
}
