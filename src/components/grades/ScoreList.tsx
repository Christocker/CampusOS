"use client";

import { Icon } from "@/components/ui/Icon";
import { activityMax, categoryGrade, categoryQuantity, isScoreInvalid } from "@/features/grades/calculations";
import { formatNumber, sanitizeDecimal } from "@/features/grades/format";
import type { CategoryState } from "@/features/grades/types";
import { cn } from "@/lib/utils";

/**
 * Scores grouped by category. Boxes wrap to the width of the screen, so
 * phones never have to scroll sideways, and only activities in use are shown.
 */
export function ScoreList({
  categories,
  startOpen,
  onScoreChange,
  onMaxChange,
}: {
  categories: CategoryState[];
  /** Shows the first category already open. */
  startOpen: boolean;
  onScoreChange: (categoryId: string, index: number, value: string) => void;
  onMaxChange: (categoryId: string, index: number, value: string) => void;
}) {
  return (
    <div className="rows border-y-[0.5px] border-line">
      {categories.map((category, position) => (
        <details key={category.id} open={startOpen && position === 0} className="group">
          <summary className="press-row flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-5 py-2 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 text-[16px] font-medium">{category.name}</span>
            <span className="text-[17px] font-bold tabular-nums">{formatNumber(categoryGrade(category))}</span>
            <Icon name="down" className="size-4 text-muted transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(136px,1fr))] gap-x-4 gap-y-2.5 px-5 pb-4 pt-1">
            {Array.from({ length: categoryQuantity(category) }, (_, index) => {
              const max = activityMax(category, index);
              return (
                <div key={index} className="flex items-center gap-1.5">
                  <span className="w-[18px] shrink-0 text-[13px] tabular-nums text-muted">{index + 1}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    maxLength={10}
                    aria-label={`${category.name} activity ${index + 1} score`}
                    placeholder="—"
                    value={category.activities[index]?.score ?? ""}
                    onChange={(e) => onScoreChange(category.id, index, sanitizeDecimal(e.target.value))}
                    className={cn(
                      "cell h-11 w-0 flex-1 font-semibold",
                      isScoreInvalid(category, index) && "text-danger ring-2 ring-inset ring-danger/70",
                    )}
                  />
                  <span className="text-[15px] text-muted">/</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    maxLength={10}
                    aria-label={`${category.name} activity ${index + 1} max score, now ${max}`}
                    placeholder="100"
                    value={category.activities[index]?.max ?? ""}
                    onChange={(e) => onMaxChange(category.id, index, sanitizeDecimal(e.target.value))}
                    className="cell h-11 w-0 flex-1 text-muted"
                  />
                </div>
              );
            })}
          </div>
        </details>
      ))}
    </div>
  );
}
