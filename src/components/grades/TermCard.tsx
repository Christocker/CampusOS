"use client";

import { Icon } from "@/components/ui/Icon";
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

      <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-2xl bg-brand/[0.1] px-4 py-3 text-[14px] leading-snug text-ink/85">
        <Icon name="info" className="size-[18px] text-tint" />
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

      <div className="flex items-center justify-between px-5 pb-1 pt-5">
        <h3 className="text-[16px] font-semibold">
          Weights &amp; quantities
        </h3>
        <button
          type="button"
          onClick={onReset}
          className="press flex h-10 items-center gap-1.5 rounded-full bg-ink/[0.07] px-4 text-[14px] font-semibold text-muted"
        >
          <Icon name="refresh" className="size-4" />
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
