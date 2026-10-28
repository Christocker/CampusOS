"use client";

import { sanitizeDecimal } from "@/features/grades/format";
import { cn } from "@/lib/utils";
import {
  ACTIVITY_COLUMNS,
  type CategoryState,
} from "@/features/grades/types";
import {
  categoryGrade,
  categoryMax,
  categoryQuantity,
  isScoreInvalid,
} from "@/features/grades/calculations";
import { formatCompact, formatNumber } from "@/features/grades/format";

export function TermTable({
  categories,
  onScoreChange,
}: {
  categories: CategoryState[];
  onScoreChange: (categoryId: string, index: number, value: string) => void;
}) {
  return (
    <div className="overflow-x-auto border-y border-border-light/60 dark:border-border-dark/60">
      <table className="w-full min-w-[700px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 border-r border-border-light/60 bg-card-light px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-ink-muted dark:border-border-dark/60 dark:bg-card-dark">
              Category
            </th>
            {Array.from({ length: ACTIVITY_COLUMNS }, (_, index) => (
              <th
                key={index}
                className="w-12 px-0.5 py-2 text-center text-[10px] font-semibold text-ink-muted"
              >
                {index + 1}
              </th>
            ))}
            <th className="w-16 px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              Grade
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const quantity = categoryQuantity(category);
            const grade = categoryGrade(category);

            return (
              <tr
                key={category.id}
                className="border-t border-border-light/60 dark:border-border-dark/60"
              >
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-border-light/60 bg-card-light px-3 py-1.5 text-left font-medium dark:border-border-dark/60 dark:bg-card-dark"
                >
                  <span className="block whitespace-nowrap text-[13px]">
                    {category.name}
                  </span>
                  <span className="block text-[10px] font-normal text-ink-muted">
                    out of {formatCompact(categoryMax(category))}
                  </span>
                </th>

                {Array.from({ length: ACTIVITY_COLUMNS }, (_, index) => {
                  const active = index < quantity;
                  const invalid = active && isScoreInvalid(category, index);

                  return (
                    <td key={index} className="px-0.5 py-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${category.name} activity ${index + 1}`}
                        value={category.scores[index] ?? ""}
                        disabled={!active}
                        onChange={(event) =>
                          onScoreChange(
                            category.id,
                            index,
                            sanitizeDecimal(event.target.value),
                          )
                        }
                        className={cn(
                          "h-8 w-full rounded-md border bg-transparent px-0 text-center text-[13px] outline-none transition",
                          "focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:focus:bg-card-dark",
                          active
                            ? "border-transparent hover:border-border-light dark:hover:border-border-dark"
                            : "cursor-not-allowed border-transparent opacity-30",
                          invalid && "border-danger/60 bg-danger/5 text-danger",
                        )}
                      />
                    </td>
                  );
                })}

                <td className="px-3 py-1.5 text-center text-[13px] font-semibold">
                  {formatNumber(grade)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
