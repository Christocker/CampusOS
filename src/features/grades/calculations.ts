import { gpaFor } from "./defaults";
import {
  ACTIVITY_COLUMNS,
  type CategoryState,
  type TermState,
  type TermSummary,
} from "./types";

export { gpaFor };

/** Parse a text field without treating "" as zero. */
export function toNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function categoryWeight(category: CategoryState): number {
  return Math.max(0, toNumber(category.weight) ?? 0);
}

export function categoryQuantity(category: CategoryState): number {
  const parsed = toNumber(category.quantity);
  const whole = parsed === null ? 1 : Math.floor(parsed);
  return Math.min(ACTIVITY_COLUMNS, Math.max(1, whole));
}

export function activityMax(category: CategoryState, index: number): number {
  const max = toNumber(category.activities[index]?.max ?? "");
  return max !== null && max > 0 ? max : 100;
}

/** % of the term grade each activity in this category is worth. */
export function perActivityWeight(category: CategoryState): number {
  return categoryWeight(category) / categoryQuantity(category);
}

export function isScoreInvalid(category: CategoryState, index: number): boolean {
  const raw = category.activities[index]?.score ?? "";
  if (raw.trim() === "") return false;
  const score = toNumber(raw);
  if (score === null) return true;
  return score < 0 || score > activityMax(category, index);
}

/** A single activity normalized to a percentage, or null when blank. */
export function activityPercent(
  category: CategoryState,
  index: number,
): number | null {
  if (isScoreInvalid(category, index)) return null;
  const score = toNumber(category.activities[index]?.score ?? "");
  if (score === null) return null;
  return (score / activityMax(category, index)) * 100;
}

/** Average of encoded activities. Blank activities are excluded. */
export function categoryGrade(category: CategoryState): number | null {
  const quantity = categoryQuantity(category);
  let total = 0;
  let encoded = 0;

  for (let index = 0; index < quantity; index += 1) {
    const percent = activityPercent(category, index);
    if (percent === null) continue;
    total += percent;
    encoded += 1;
  }

  return encoded > 0 ? total / encoded : null;
}

/**
 * Weighted term grade over categories that have at least one encoded score.
 * Excluding blank categories keeps this a running grade instead of starting
 * every term at zero.
 */
export function summarizeTerm(term: TermState): TermSummary {
  let gradedWeight = 0;
  let weightedTotal = 0;
  let gradedCategories = 0;

  for (const category of term) {
    const grade = categoryGrade(category);
    if (grade === null) continue;
    const weight = categoryWeight(category);
    weightedTotal += grade * weight;
    gradedWeight += weight;
    gradedCategories += 1;
  }

  const weightTotal = term.reduce(
    (sum, category) => sum + categoryWeight(category),
    0,
  );

  return {
    grade: gradedWeight > 0 ? weightedTotal / gradedWeight : null,
    gradedCategories,
    totalCategories: term.length,
    weightTotal,
    weightsValid: Math.abs(weightTotal - 100) < 0.01,
  };
}

/** Midterms and finals are weighted equally. */
export function finalGrade(
  midterms: number | null,
  finals: number | null,
): number | null {
  if (midterms === null || finals === null) return null;
  return (midterms + finals) / 2;
}
