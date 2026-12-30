"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDefaultGradebook } from "@/features/grades/defaults";
import { TERMS, type GradebookState } from "@/features/grades/types";

type Books = Record<string, GradebookState>;
export type SaveStatus = "idle" | "saving" | "saved" | "retrying" | "refused";

const isTerm = (term: unknown) =>
  Array.isArray(term) &&
  term.length > 0 &&
  term.every((c) => typeof c?.name === "string" && typeof c.weight === "string" && typeof c.quantity === "string" && Array.isArray(c.activities));

const readable = (books: unknown): Books =>
  Object.fromEntries(Object.entries((books ?? {}) as Books).filter(([, book]) => TERMS.every((t) => isTerm(book?.[t]))));

function readTab(key: string): Books {
  try {
    return readable(JSON.parse(sessionStorage.getItem(key) ?? "{}"));
  } catch {
    return {};
  }
}

function writeTab(key: string, books: Books) {
  try {
    if (Object.keys(books).length) sessionStorage.setItem(key, JSON.stringify(books));
    else sessionStorage.removeItem(key);
  } catch {
    // Storage can be full or blocked; saving to the account still works.
  }
}

/**
 * Scores kept in the person's account. Changes are sent shortly after typing
 * stops. Until the server confirms one, it also stays in this tab's storage, so
 * a lost connection or a closed page doesn't lose it.
 */
export function useGradeBooks(userId: string) {
  const unsentKey = `grades-unsent:${userId}`;
  const [books, setBooks] = useState<Books>();
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const unsent = useRef<Books>({});
  const edits = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const send = useCallback(async () => {
    clearTimeout(timer.current);
    const batch = Object.entries(unsent.current);
    if (!batch.length) return;
    setStatus("saving");
    let result = "saved" as SaveStatus;
    await Promise.all(
      batch.map(async ([subjectId, book]) => {
        // keepalive lets it finish even if the page is being closed.
        const res = await fetch("/api/grades", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subjectId, book }),
          keepalive: true,
          redirect: "manual",
        }).catch(() => null);
        if (res?.ok) {
          // Unless it was edited again meanwhile.
          if (unsent.current[subjectId] === book) delete unsent.current[subjectId];
          const tab = readTab(unsentKey);
          if (JSON.stringify(tab[subjectId]) === JSON.stringify(book)) {
            delete tab[subjectId];
            writeTab(unsentKey, tab);
          }
        } else if (res?.status === 400 || res?.status === 403) {
          result = "refused";
        } else if (result !== "refused") {
          result = "retrying";
        }
      }),
    );
    // A newer change has its own save on the way.
    if (batch.some(([id, book]) => unsent.current[id] && unsent.current[id] !== book)) return;
    setStatus(result);
    if (result === "retrying") timer.current = setTimeout(send, 5000);
  }, [unsentKey]);

  const load = useCallback(async () => {
    setFailed(false);
    const before = edits.current;
    try {
      const res = await fetch("/api/grades", { cache: "no-store", redirect: "manual" });
      if (!res.ok) throw new Error();
      const saved = readable((await res.json()).books);
      // Never replace something being typed with an older copy.
      if (before !== edits.current || Object.keys(unsent.current).length) return;
      const tab = readTab(unsentKey);
      // Scores typed before they were saved to accounts.
      const oldKey = `grades:${userId}`;
      const blank = JSON.stringify(createDefaultGradebook());
      for (const [id, book] of Object.entries(readTab(oldKey))) {
        if (!saved[id] && !tab[id] && JSON.stringify(book) !== blank) tab[id] = book;
      }
      writeTab(unsentKey, tab);
      writeTab(oldKey, {});
      unsent.current = tab;
      setBooks({ ...saved, ...tab });
      void send();
    } catch {
      // Without the saved copy, typing could overwrite it.
      setFailed(true);
    }
  }, [userId, unsentKey, send]);

  useEffect(() => {
    void load();
    // Leaving sends what's left; coming back picks up changes from other devices.
    const onVisibility = () => {
      if (document.visibilityState === "hidden" || Object.keys(unsent.current).length) void send();
      else void load();
    };
    const onLeave = () => void send();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("online", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("online", onLeave);
      void send().finally(() => clearTimeout(timer.current));
    };
  }, [load, send]);

  const update = (subjectId: string, change: (book: GradebookState) => GradebookState) => {
    if (!books) return;
    const book = change(unsent.current[subjectId] ?? books[subjectId] ?? createDefaultGradebook());
    edits.current++;
    unsent.current[subjectId] = book;
    writeTab(unsentKey, { ...readTab(unsentKey), [subjectId]: book });
    setBooks((all) => ({ ...all, [subjectId]: book }));
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(send, 700);
  };

  return { books, failed: failed && !books, retry: load, status, update };
}
