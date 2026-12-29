"use client";

import { sanitizeDecimal } from "@/features/grades/format";
import { cn } from "@/lib/utils";
import {
  ACTIVITY_COLUMNS,
  type CategoryState,
} from "@/features/grades/types";
import {
  activityMax,
  categoryGrade,
  categoryQuantity,
  isScoreInvalid,
} from "@/features/grades/calculations";
import { formatNumber } from "@/features/grades/format";

export function TermTable({
  categories,
  onScoreChange,
  onMaxChange,
}: {
  categories: CategoryState[];
  onScoreChange: (categoryId: string, index: number, value: string) => void;
  onMaxChange: (categoryId: string, index: number, value: string) => void;
}) {
  return (
    <div className="overflow-x-auto border-y-[0.5px] border-line">
      <table className="w-full min-w-[880px] border-collapse">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-solid py-2.5 pl-5 pr-3 text-left text-[13px] font-medium text-muted">
              Category
            </th>
            {Array.from({ length: ACTIVITY_COLUMNS }, (_, index) => (
              <th
                key={index}
                className="w-[68px] px-1 py-2.5 text-center text-[13px] font-medium text-muted"
              >
                {index + 1}
              </th>
            ))}
            <th className="w-20 px-3 py-2.5 text-center text-[13px] font-medium text-muted">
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
                className="border-t-[0.5px] border-line"
              >
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-solid py-2 pl-5 pr-3 text-left font-medium"
                >
                  <span className="block whitespace-nowrap text-[15px]">
                    {category.name}
                  </span>
                  <span className="block text-[12px] font-normal text-muted">
                    score / max
                  </span>
                </th>

                {Array.from({ length: ACTIVITY_COLUMNS }, (_, index) => {
                  const active = index < quantity;
                  const invalid = active && isScoreInvalid(category, index);
                  const activity = category.activities[index];
                  const max = activityMax(category, index);

                  return (
                    <td key={index} className="px-1 py-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${category.name} activity ${index + 1} score`}
                        title={`Enter a score out of ${max}`}
                        placeholder="—"
                        value={activity?.score ?? ""}
                        disabled={!active}
                        onChange={(event) =>
                          onScoreChange(
                            category.id,
                            index,
                            sanitizeDecimal(event.target.value),
                          )
                        }
                        className={cn(
                          "cell h-11 w-full",
                          invalid && "text-danger ring-2 ring-inset ring-danger/70",
                        )}
                      />
                      <div className="mt-1 flex items-center justify-center gap-1">
                        <span className="text-[13px] text-muted">/</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label={`${category.name} activity ${index + 1} max score`}
                          title="Highest possible score for this activity"
                          placeholder="100"
                          value={activity?.max ?? ""}
                          disabled={!active}
                          onChange={(event) =>
                            onMaxChange(
                              category.id,
                              index,
                              sanitizeDecimal(event.target.value),
                            )
                          }
                          className="cell h-9 w-[52px] text-muted"
                        />
                      </div>
                    </td>
                  );
                })}

                <td className="px-3 py-2 text-center text-[16px] font-bold tabular-nums">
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
