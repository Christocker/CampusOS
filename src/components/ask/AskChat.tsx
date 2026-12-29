"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { GlassIcon, Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { QUICK } from "@/features/ask/questions";
import { cn } from "@/lib/utils";

type Message = { id: number; from: "me" | "helper" | "error"; text: string };

/** The conversation lives only on this page; nothing is saved. */
export function AskChat({ aiEnabled }: { aiEnabled: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const add = (from: Message["from"], text: string) =>
    setMessages((m) => [...m, { id: nextId.current++, from, text }]);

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
      const reply = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
      if (reply.answer) add("helper", reply.answer);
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
      .map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: m.text }));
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
                ? "Ask me anything about your schedule, like “When is my next exam?” or “Ano ang due bukas?”"
                : "Tap a question and I'll check your tasks and calendar."}
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("rise flex", m.from === "me" && "justify-end")}>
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
                aria-label="Your question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question"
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
              Your question and schedule are sent to an outside AI service. It can make mistakes, so double-check important dates.
            </p>
          </>
        )}
        <div ref={end} className="scroll-mb-32" />
      </div>
    </>
  );
}
