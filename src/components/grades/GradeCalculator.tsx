"use client";

import { useState } from "react";
import { GradeResults } from "@/components/grades/GradeResults";
import { TermCard } from "@/components/grades/TermCard";
import { useGradeBooks, type SaveStatus } from "@/components/grades/useGradeBooks";
import { confirmAlert } from "@/components/ui/AlertHost";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { Select } from "@/components/ui/Input";
import { finalGrade, summarizeTerm } from "@/features/grades/calculations";
import {
  createDefaultGradebook,
  createDefaultTerm,
} from "@/features/grades/defaults";
import {
  TERMS,
  TERM_LABELS,
  type ActivityState,
  type CategoryState,
  type GradebookState,
  type GradeSubject,
  type TermKey,
} from "@/features/grades/types";
import { cn } from "@/lib/utils";

const STATUS: Record<SaveStatus, string> = {
  idle: "Scores are saved to your account. Only you can see them.",
  saving: "Saving…",
  saved: "Saved to your account. Only you can see your scores.",
  retrying: "Not saved yet. Keep this page open and it will try again.",
  refused: "These scores couldn’t be saved. Check that you’re still enrolled in this subject.",
};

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

  const { books, failed, retry, status, update } = useGradeBooks(userId);

  if (failed) {
    return (
      <div className="glass space-y-4 p-5">
        <p className="text-[16px]">Couldn’t load your scores. Check your connection and try again.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }
  if (!books) {
    return (
      <p className="flex items-center gap-2 px-1 text-[15px] text-muted">
        <Spinner /> Loading your scores…
      </p>
    );
  }

  const activeSubject = subjects.find((subject) => subject.id === subjectId);
  const activeBook = books[subjectId] ?? createDefaultGradebook();
  const updateBook = (updater: (book: GradebookState) => GradebookState) => update(subjectId, updater);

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

  const resetTerm = async (term: TermKey) => {
    const ok = await confirmAlert({
      title: `Reset ${TERM_LABELS[term].toLowerCase()}?`,
      message: "This erases its saved scores and weights for this subject. This can’t be undone.",
      confirm: "Reset",
      destructive: true,
    });
    if (!ok) return;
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
        <p role="status" className={cn("mt-3 text-[13px]", status === "retrying" || status === "refused" ? "text-danger" : "text-muted")}>
          {STATUS[status]}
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
