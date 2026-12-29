/** Common questions, answered straight from the database: instant and free. */
export const QUICK = [
  { id: "exam", label: "Next exam" },
  { id: "week", label: "Due this week" },
  { id: "late", label: "Overdue" },
] as const;

export type QuickId = (typeof QUICK)[number]["id"];
