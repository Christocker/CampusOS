"use client";

import { useEffect, useState } from "react";
import { GradeResults } from "@/components/grades/GradeResults";
import { TermCard } from "@/components/grades/TermCard";
import { Select } from "@/components/ui/Input";
import { finalGrade, summarizeTerm } from "@/features/grades/calculations";
import {
  createDefaultGradebook,
  createDefaultTerm,
} from "@/features/grades/defaults";
import {
  TERMS,
  type ActivityState,
  type CategoryState,
  type GradebookState,
  type GradeSubject,
  type TermKey,
} from "@/features/grades/types";

const isTerm = (term: unknown) =>
  Array.isArray(term) &&
  term.length > 0 &&
  term.every((c) => typeof c?.name === "string" && typeof c.weight === "string" && typeof c.quantity === "string" && Array.isArray(c.activities));

/** Scores left in this tab earlier, ignoring anything unreadable. */
function loadBooks(key: string): Record<string, GradebookState> {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Record<string, GradebookState>;
    return Object.fromEntries(Object.entries(saved).filter(([, book]) => TERMS.every((term) => isTerm(book?.[term]))));
  } catch {
    return {};
  }
}

export function GradeCalculator({
  userId,
  subjects,
  initialSubjectId,
}: {
  userId: string;
  subjects: GradeSubject[];
  initialSubjectId?: string;
}) {
  const [subjectId, setSubjectId] = useState(() => {
    if (initialSubjectId && subjects.some((s) => s.id === initialSubjectId)) {
      return initialSubjectId;
    }
    return subjects[0]?.id ?? "";
  });

  // Session-only by design, never sent to the server. Kept in the tab's own
  // storage because phones reload a page after switching apps for a while.
  const storageKey = `grades:${userId}`;
  const [books, setBooks] = useState<Record<string, GradebookState>>(() =>
    Object.fromEntries(
      subjects.map((subject) => [subject.id, createDefaultGradebook()]),
    ),
  );

  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setBooks((current) => ({ ...current, ...loadBooks(storageKey) }));
    setLoaded(true);
  }, [storageKey]);
  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(books));
    } catch {
      // Storage can be full or blocked; the calculator still works.
    }
  }, [loaded, storageKey, books]);

  const activeSubject = subjects.find((subject) => subject.id === subjectId);
  const activeBook = books[subjectId] ?? createDefaultGradebook();

  const updateBook = (
    updater: (book: GradebookState) => GradebookState,
  ) => {
    setBooks((previous) => ({
      ...previous,
      [subjectId]: updater(previous[subjectId] ?? createDefaultGradebook()),
    }));
  };

  const updateCategory = (
    term: TermKey,
    categoryId: string,
    patch: Partial<CategoryState>,
  ) => {
    updateBook((book) => ({
      ...book,
      [term]: book[term].map((category) =>
        category.id === categoryId ? { ...category, ...patch } : category,
      ),
    }));
  };

  const updateActivity = (
    term: TermKey,
    categoryId: string,
    index: number,
    patch: Partial<ActivityState>,
  ) => {
    updateBook((book) => ({
      ...book,
      [term]: book[term].map((category) =>
        category.id === categoryId
          ? {
              ...category,
              activities: category.activities.map((activity, activityIndex) =>
                activityIndex === index ? { ...activity, ...patch } : activity,
              ),
            }
          : category,
      ),
    }));
  };

  const updateScore = (
    term: TermKey,
    categoryId: string,
    index: number,
    value: string,
  ) => {
    updateActivity(term, categoryId, index, { score: value });
  };

  const updateMax = (
    term: TermKey,
    categoryId: string,
    index: number,
    value: string,
  ) => {
    updateActivity(term, categoryId, index, { max: value });
  };

  const resetTerm = (term: TermKey) => {
    updateBook((book) => ({ ...book, [term]: createDefaultTerm() }));
  };

  const midterms = summarizeTerm(activeBook.midterms);
  const finals = summarizeTerm(activeBook.finals);
  const overall = finalGrade(midterms.grade, finals.grade);

  return (
    <div className="space-y-5">
      <div className="glass p-5">
        <div className="flex items-center gap-3">
          <span
            className="size-3 shrink-0 rounded-full"
            style={{ backgroundColor: activeSubject?.color ?? "#00703C" }}
          />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="grade-subject"
              className="sr-only"
            >
              Subject
            </label>
            <Select
              id="grade-subject"
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.classCode ? `[${subject.classCode}] ` : ""}
                  {subject.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-3 text-[13px] text-muted">
          Scores stay until you close CampusOS. They aren&apos;t saved to your account.
        </p>
      </div>

      <GradeResults midterms={midterms} finals={finals} final={overall} />

      {TERMS.map((term) => (
        <TermCard
          key={term}
          term={term}
          categories={activeBook[term]}
          summary={term === "midterms" ? midterms : finals}
          onCategoryChange={(categoryId, patch) =>
            updateCategory(term, categoryId, patch)
          }
          onScoreChange={(categoryId, index, value) =>
            updateScore(term, categoryId, index, value)
          }
          onMaxChange={(categoryId, index, value) =>
            updateMax(term, categoryId, index, value)
          }
          onReset={() => resetTerm(term)}
        />
      ))}

      <p className="px-1 text-[13px] leading-relaxed text-muted">
        Each activity is scored against its own max, then worth its category
        percentage divided by the quantity (30% across 3 quizzes = 10% each).
        Blank scores are excluded, so the grade is a running average of what
        has been encoded so far.
      </p>
    </div>
  );
}
