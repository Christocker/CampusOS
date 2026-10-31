export const TERMS = ["midterms", "finals"] as const;

export type TermKey = (typeof TERMS)[number];

export const TERM_LABELS: Record<TermKey, string> = {
  midterms: "Midterms",
  finals: "Finals",
};

/** The reference sheet supports ten activity columns per category. */
export const ACTIVITY_COLUMNS = 10;

export type ActivityState = {
  /** Raw score; "" means the activity is not encoded yet. */
  score: string;
  /** Highest possible score for this specific activity. */
  max: string;
};

export type CategoryState = {
  id: string;
  name: string;
  /** Stored as text so an empty field can mean "not set yet". */
  weight: string;
  quantity: string;
  /** One entry per activity column. */
  activities: ActivityState[];
};

export type TermState = CategoryState[];

export type GradebookState = Record<TermKey, TermState>;

export type GradeSubject = {
  id: string;
  name: string;
  classCode?: string | null;
  color: string;
};

export type TermSummary = {
  grade: number | null;
  gradedCategories: number;
  totalCategories: number;
  weightTotal: number;
  weightsValid: boolean;
};
