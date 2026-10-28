"use client";

import {
  perActivityWeight,
} from "@/features/grades/calculations";
import {
  formatPercent,
  sanitizeDecimal,
  sanitizeInteger,
} from "@/features/grades/format";
import type { CategoryState } from "@/features/grades/types";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-8 w-14 rounded-lg border border-border-light bg-white px-1.5 text-center text-[13px] outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-border-dark dark:bg-card-dark dark:text-ink-inverse";

export function CategorySettings({
  categories,
  onCategoryChange,
}: {
  categories: CategoryState[];
  onCategoryChange: (
    categoryId: string,
    patch: Partial<CategoryState>,
  ) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] border-collapse text-sm">
        <thead>
          <tr className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            <th className="py-1.5 pl-4 pr-2 text-left">Category</th>
            <th className="px-1 py-1.5 text-center">Weight %</th>
            <th className="px-1 py-1.5 text-center">Qty</th>
            <th className="px-1 py-1.5 text-center">Per activity</th>
            <th className="py-1.5 pl-1 pr-4 text-center">Max</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr key={category.id}>
              <td className="py-1 pl-4 pr-2">
                <span className="block whitespace-nowrap text-[13px] font-medium">
                  {category.name}
                </span>
              </td>
              <td className="px-1 py-1 text-center">
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${category.name} weight percentage`}
                  value={category.weight}
                  onChange={(event) =>
                    onCategoryChange(category.id, {
                      weight: sanitizeDecimal(event.target.value),
                    })
                  }
                  className={cn(fieldClass)}
                />
              </td>
              <td className="px-1 py-1 text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`${category.name} quantity`}
                  value={category.quantity}
                  onChange={(event) =>
                    onCategoryChange(category.id, {
                      quantity: sanitizeInteger(event.target.value),
                    })
                  }
                  className={cn(fieldClass)}
                />
              </td>
              <td className="whitespace-nowrap px-1 py-1 text-center text-[13px] font-semibold">
                {formatPercent(perActivityWeight(category))}
              </td>
              <td className="py-1 pl-1 pr-4 text-center">
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${category.name} maximum score`}
                  value={category.maxScore}
                  onChange={(event) =>
                    onCategoryChange(category.id, {
                      maxScore: sanitizeDecimal(event.target.value),
                    })
                  }
                  className={cn(fieldClass)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
