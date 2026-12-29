"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { GlassIcon, Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { QUICK } from "@/features/ask/questions";
import { DraftCard } from "@/components/ask/DraftCard";
import type { Draft } from "@/features/ask/drafts";
import type { SubjectOption } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Message = { id: number; from: "me" | "helper" | "error"; text: string; drafts?: Draft[]; added?: number[]; replaced?: boolean };

/** What the AI is told it said before, so "make it 3 PM" works on a card. */
function forHistory(m: Message, subjects: SubjectOption[]): string {
  if (!m.drafts) return m.text;
  const add = m.drafts.map(({ kind, title, subjectId, date, time, priority, notes }, i) => ({
    kind,
    title,
    subject: subjects.find((s) => s.id === subjectId)?.name ?? null,
    date,
    time,
    priority,
    notes,
    saved: m.added?.includes(i) ?? false,
  }));
  return JSON.stringify({ add });
}

/** The conversation lives only on this page; only cards the person adds are saved. */
export function AskChat({ aiEnabled, subjects }: { aiEnabled: boolean; subjects: SubjectOption[] }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const count = messages.length;
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count, busy]);

  const add = (from: Message["from"], text: string, drafts?: Draft[]) => {
    const id = nextId.current++;
    setMessages((m) => [...m, { id, from, text, drafts }]);
  };
  const markAdded = (id: number, index: number) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, added: [...(m.added ?? []), index] } : m)));

  // Closes the cards being corrected, so the same exam can't be added twice.
  const replaceLastCards = () =>
    setMessages((all) => {
      const last = all.filter((m) => m.drafts).at(-1);
      return all.map((m) => (m === last ? { ...m, replaced: true } : m));
    });

  const send = async (label: string, body: object) => {
    if (busy) return;
    add("me", label);
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const reply = (await res.json().catch(() => ({}))) as { answer?: string; drafts?: Draft[]; correction?: boolean; error?: string };
      if (reply.answer) add("helper", reply.answer);
      else if (reply.drafts?.length) {
        if (reply.correction) replaceLastCards();
        add("helper", "Check the details, then tap Add. Nothing is saved yet.", reply.drafts);
      }
      else add("error", reply.error ?? "Please sign in again.");
    } catch {
      add("error", "No connection. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setQuestion("");
    const history = messages
      .filter((m) => m.from !== "error")
      .slice(-4)
      .map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: forHistory(m, subjects) }));
    void send(text, { question: text, history });
  };

  return (
    <>
      <div className="space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div className="glass flex items-start gap-3.5 p-5">
            <GlassIcon name="sparkle" tone="purple" className="size-11" />
            <p className="min-w-0 flex-1 text-[16px] leading-snug">
              {aiEnabled
                ? "Ask me about your schedule, like “When is my next exam?” Or tell me what to add, like “I have a Math exam tomorrow at 2 PM” or “Create a subject called Physics”."
                : "Tap a question and I'll check your tasks and calendar."}
            </p>
          </div>
        )}
        {messages.map((m) => (
          <Fragment key={m.id}>
            <div className={cn("rise flex", m.from === "me" && "justify-end")}>
              <p
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-[22px] px-4 py-3 text-[16px] leading-snug [overflow-wrap:anywhere]",
                  m.from === "me" && "bg-gradient-to-b from-[#0B8A4B] to-[#00663A] text-white",
                  m.from === "helper" && "glass",
                  m.from === "error" && "bg-danger/10 text-danger",
                )}
              >
                {m.text}
              </p>
            </div>
            {m.drafts?.map((d, i) => (
              <DraftCard key={i} draft={d} subjects={subjects} replaced={m.replaced} onAdded={() => markAdded(m.id, i)} />
            ))}
          </Fragment>
        ))}
        {busy && (
          <p className="flex items-center gap-2 px-1 text-[15px] text-muted">
            <Spinner /> Checking…
          </p>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <Button key={q.id} variant="secondary" size="sm" disabled={busy} onClick={() => send(q.label, { quick: q.id })}>
              {q.label}
            </Button>
          ))}
        </div>
        {aiEnabled && (
          <>
            <form onSubmit={submit} className="flex gap-2.5">
              <Input
                aria-label="Your message"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask or add something"
                maxLength={300}
                autoComplete="off"
                enterKeyHint="send"
                style={{ textTransform: "none" }}
              />
              <Button type="submit" aria-label="Send" disabled={busy || !question.trim()}>
                <Icon name="send" />
              </Button>
            </form>
            <p className="px-1 text-[13px] leading-snug text-muted">
              Your message, subjects and schedule are sent to an outside AI service. It can make mistakes, so double-check important dates.
            </p>
          </>
        )}
        <div ref={end} className="scroll-mb-32" />
      </div>
    </>
  );
}
