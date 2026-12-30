"use client";

import { Icon } from "@/components/ui/Icon";
import { CategorySettings } from "@/components/grades/CategorySettings";
import { ScoreList } from "@/components/grades/ScoreList";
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
    <section className="glass overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-5">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight">{TERM_LABELS[term]}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {summary.gradedCategories} of {summary.totalCategories} categories
            graded
          </p>
        </div>
        <div className="text-right">
          <p className="text-[13px] font-medium text-muted">
            Term grade
          </p>
          <p className="text-[28px] font-bold leading-tight tabular-nums tracking-tight">
            {formatNumber(summary.grade)}
          </p>
        </div>
      </div>

      {!summary.weightsValid && (
        <p className="mx-4 mb-3 rounded-2xl bg-danger/10 px-4 py-2.5 text-[14px] text-danger">
          Weights total {formatPercent(summary.weightTotal)} — they should add
          up to 100%.
        </p>
      )}

      {term === "midterms" && (
        <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-2xl bg-brand/[0.1] px-4 py-3 text-[14px] leading-snug text-ink/85">
          <Icon name="info" className="size-[18px] text-tint" />
          <p>
            Tap a category, then type each score and its max — for example <span className="font-semibold">45 / 50</span>.
            Every activity can have a different max. Blank scores are ignored.
          </p>
        </div>
      )}

      <ScoreList
        categories={categories}
        startOpen={term === "midterms"}
        onScoreChange={onScoreChange}
        onMaxChange={onMaxChange}
      />

      <details className="group">
        <summary className="press-row flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-5 [&::-webkit-details-marker]:hidden">
          <h3 className="flex-1 text-[16px] font-medium">Weights &amp; quantities</h3>
          <Icon name="down" className="size-4 text-muted transition-transform duration-300 group-open:rotate-180" />
        </summary>
        <CategorySettings categories={categories} onCategoryChange={onCategoryChange} />
        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={onReset}
            className="press flex h-11 items-center gap-1.5 rounded-full bg-ink/[0.07] px-4 text-[14px] font-semibold text-muted"
          >
            <Icon name="refresh" className="size-4" />
            Reset {TERM_LABELS[term].toLowerCase()}
          </button>
        </div>
      </details>
    </section>
  );
}
