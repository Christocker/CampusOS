import {
  ACTIVITY_COLUMNS,
  type CategoryState,
  type GradebookState,
  type TermState,
} from "./types";

/**
 * Default weights mirror the example: a 30% long-quiz category split across
 * three quizzes is worth 10% each; split across two it is worth 15% each.
 */
export const DEFAULT_CATEGORIES = [
  { id: "exercises", name: "Exe./Assign./SW", weight: 20, quantity: 10 },
  { id: "short-quiz", name: "Short Quiz", weight: 15, quantity: 5 },
  { id: "long-quiz", name: "Long Quiz", weight: 30, quantity: 3 },
  { id: "summative", name: "Summative", weight: 25, quantity: 2 },
  { id: "attendance", name: "Attendance", weight: 10, quantity: 10 },
] as const;

/** The school's grade points. Grades are never rounded up: 97.5 is still 3.75. */
export const GPA_SCALE = [
  { min: 98, range: "98–100", points: 4.0, remark: "Highest grade" },
  { min: 95, range: "95–97", points: 3.75, remark: "Passed" },
  { min: 92, range: "92–94", points: 3.5, remark: "Passed" },
  { min: 89, range: "89–91", points: 3.25, remark: "Passed" },
  { min: 86, range: "86–88", points: 3.0, remark: "Passed" },
  { min: 83, range: "83–85", points: 2.75, remark: "Passed" },
  { min: 80, range: "80–82", points: 2.5, remark: "Passed" },
  { min: 77, range: "77–79", points: 2.25, remark: "Passed" },
  { min: 74, range: "74–76", points: 2.0, remark: "Passed" },
  { min: 71, range: "71–73", points: 1.75, remark: "Passed" },
  { min: 68, range: "68–70", points: 1.5, remark: "Passed" },
  { min: 64, range: "64–67", points: 1.25, remark: "Passed" },
  { min: 60, range: "60–63", points: 1.0, remark: "Lowest passing grade" },
  { min: 0, range: "Below 60", points: 0.0, remark: "Failed" },
] as const;

export function gpaFor(grade: number | null) {
  if (grade === null) return null;
  // The tiny allowance keeps an exact 98 from landing on 97.99999999 in the math.
  return GPA_SCALE.find((entry) => grade + 1e-9 >= entry.min) ?? GPA_SCALE[GPA_SCALE.length - 1];
}

export function createDefaultTerm(): TermState {
  return DEFAULT_CATEGORIES.map<CategoryState>((category) => ({
    id: category.id,
    name: category.name,
    weight: String(category.weight),
    quantity: String(category.quantity),
    activities: Array.from({ length: ACTIVITY_COLUMNS }, () => ({
      score: "",
      max: "100",
    })),
  }));
}

export function createDefaultGradebook(): GradebookState {
  return {
    midterms: createDefaultTerm(),
    finals: createDefaultTerm(),
  };
}
