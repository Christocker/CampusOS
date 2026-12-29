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
      <table className="w-full min-w-[340px] border-collapse">
        <thead>
          <tr className="text-[13px] text-muted">
            <th className="py-2 pl-5 pr-2 text-left font-medium">Category</th>
            <th className="px-1 py-2 text-center font-medium">Weight %</th>
            <th className="px-1 py-2 text-center font-medium">Qty</th>
            <th className="py-2 pl-1 pr-5 text-center font-medium">% each</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr key={category.id}>
              <td className="py-1.5 pl-5 pr-2">
                <span className="block whitespace-nowrap text-[15px] font-medium">
                  {category.name}
                </span>
              </td>
              <td className="px-1 py-1.5 text-center">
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
                  className="cell h-11 w-[72px]"
                />
              </td>
              <td className="px-1 py-1.5 text-center">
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
                  className="cell h-11 w-[72px]"
                />
              </td>
              <td className="whitespace-nowrap px-1 py-1.5 text-center text-[15px] font-semibold tabular-nums">
                {formatPercent(perActivityWeight(category))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-5 pb-3 pt-3 text-[13px] leading-relaxed text-muted">
        <span className="font-medium text-ink">Qty</span>{" "}
        is the number of activities in that category. Each active activity is
        worth the same share of the category&apos;s weight.
      </p>
    </div>
  );
}
