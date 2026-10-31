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

export const GPA_SCALE = [
  { min: 93, range: "93–100", points: 4.0, letter: "A" },
  { min: 90, range: "90–92", points: 3.7, letter: "A-" },
  { min: 87, range: "87–89", points: 3.3, letter: "B+" },
  { min: 83, range: "83–86", points: 3.0, letter: "B" },
  { min: 80, range: "80–82", points: 2.7, letter: "B-" },
  { min: 77, range: "77–79", points: 2.3, letter: "C+" },
  { min: 73, range: "73–76", points: 2.0, letter: "C" },
  { min: 70, range: "70–72", points: 1.7, letter: "C-" },
  { min: 67, range: "67–69", points: 1.3, letter: "D+" },
  { min: 65, range: "65–66", points: 1.0, letter: "D" },
  { min: 0, range: "0–64", points: 0.0, letter: "F" },
] as const;

const FALLBACK_GPA = { min: 0, range: "0–64", points: 0.0, letter: "F" } as const;

export function gpaFor(grade: number | null) {
  if (grade === null) return null;
  return GPA_SCALE.find((entry) => grade >= entry.min) ?? FALLBACK_GPA;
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
