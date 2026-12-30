"use client";

import { Fragment, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button, RowButton, roundClass } from "@/components/ui/Button";
import { GlassIcon, Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { QUICK } from "@/features/ask/questions";
import { DraftCard } from "@/components/ask/DraftCard";
import type { Draft } from "@/features/ask/drafts";
import type { SubjectOption } from "@/lib/constants";
import { preparePhoto } from "@/lib/photo";
import { cn } from "@/lib/utils";

type Message = { id: number; from: "me" | "helper" | "error"; text: string; photo?: string; drafts?: Draft[]; added?: number[]; replaced?: boolean };

/** What the AI is told it said before, so "make it 3 PM" works on a card. */
function forHistory(m: Message, subjects: SubjectOption[]): string {
  if (!m.drafts) return m.photo ? `[sent a photo] ${m.text}`.trim() : m.text;
  const add = m.drafts.map(({ kind, title, subjectId, date, time, priority, notes }, i) => ({
    kind,
    title,
    subject: subjects.find((s) => s.id === subjectId)?.name ?? null,
    date,
    time,
    priority,
    notes: notes.slice(0, 200),
    saved: m.added?.includes(i) ?? false,
  }));
  return JSON.stringify({ add });
}

/** The conversation lives only on this page; only cards the person adds are saved. */
export function AskChat({
  aiEnabled,
  photosEnabled,
  subjects,
}: {
  aiEnabled: boolean;
  photosEnabled: boolean;
  subjects: SubjectOption[];
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const last = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const count = messages.length;
  useEffect(() => {
    // Start of the newest message, so a long answer or a stack of cards reads from the top.
    if (count) last.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [count]);

  const add = (from: Message["from"], text: string, extra?: Pick<Message, "drafts" | "photo">) => {
    const id = nextId.current++;
    setMessages((m) => [...m, { id, from, text, ...extra }]);
  };
  const markAdded = (id: number, index: number) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, added: [...(m.added ?? []), index] } : m)));

  // Closes the cards being corrected, so the same exam can't be added twice.
  const replaceLastCards = () =>
    setMessages((all) => {
      const last = all.filter((m) => m.drafts).at(-1);
      return all.map((m) => (m === last ? { ...m, replaced: true } : m));
    });

  const send = async (label: string, body: { quick: string } | { question: string; history: object[]; photo?: string }) => {
    if (busy) return;
    const sent = "photo" in body ? body.photo : undefined;
    // A photo that didn't go through goes back in the box, ready to try again.
    const failed = (message: string) => {
      add("error", message);
      if (sent) setPhoto((current) => current ?? sent);
    };
    add("me", label, { photo: sent });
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
        add("helper", "Check the details, then tap Add. Nothing is saved yet.", { drafts: reply.drafts });
      } else failed(reply.error ?? "Please sign in again.");
    } catch {
      failed("No connection. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same photo can be picked again
    if (!file) return;
    setPhotoError(undefined);
    try {
      setPhoto(await preparePhoto(file));
    } catch (err) {
      setPhotoError((err as Error).message);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if ((!text && !photo) || busy) return;
    setQuestion("");
    setPhoto(undefined);
    const history = messages
      .filter((m) => m.from !== "error")
      .slice(-4)
      .map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: forHistory(m, subjects) }));
    void send(text, { question: text, history, photo });
  };

  return (
    <>
      <div className="space-y-3" aria-live="polite">
        <div className="space-y-2">
          <div className="glass flex items-start gap-3.5 p-5">
            <GlassIcon name="sparkle" tone="purple" className="size-11" />
            <p className="min-w-0 flex-1 text-[16px] leading-snug">
              {aiEnabled
                ? "Ask me about your schedule, like “When is my next exam?” Or tell me what to add, like “I have a Math exam tomorrow at 2 PM” or “Create a subject called Physics”." + (photosEnabled ? " Tap the camera to take a photo of a whiteboard or syllabus." : "")
                : "Tap a question and I'll check your tasks and calendar."}
            </p>
          </div>
          {aiEnabled && (
            <p className="px-1 text-[13px] leading-snug text-muted">
              Your message, subjects and schedule are sent to an outside AI service{photosEnabled && ", and so are your photos. CampusOS doesn’t save photos, but don’t send ones with private information"}. The AI can make
              mistakes, so double-check important dates.
            </p>
          )}
        </div>
        {messages.map((m) => (
          <Fragment key={m.id}>
            <div
              ref={m.id === messages.at(-1)?.id ? last : undefined}
              className={cn("rise flex scroll-mt-[calc(72px+env(safe-area-inset-top))] flex-col gap-2", m.from === "me" ? "items-end" : "items-start")}
            >
              {m.photo && (
                <img src={m.photo} alt="Your photo" className="max-h-60 max-w-[70%] rounded-[22px] object-contain" />
              )}
              {m.text && (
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
              )}
            </div>
            {m.drafts?.map((d, i) => (
              <DraftCard key={i} draft={d} subjects={subjects} replaced={m.replaced} onAdded={() => markAdded(m.id, i)} />
            ))}
          </Fragment>
        ))}
        {busy && (
          <p className="flex items-center gap-2 px-1 text-[15px] text-muted">
            <Spinner /> {messages.at(-1)?.photo ? "Reading your photo…" : "Checking…"}
          </p>
        )}
      </div>

      <div className="composer chrome z-20 -mx-2 space-y-2.5 rounded-[30px] p-2.5">
        <div className="composer-quick no-scrollbar -mx-2.5 flex gap-2 overflow-x-auto px-2.5">
          {/* Laptops have no gallery: there, the camera button opens a file window. */}
          {aiEnabled && photosEnabled && (
            <Button
              variant="secondary"
              size="sm"
              className="hidden shrink-0 [@media(pointer:coarse)]:inline-flex"
              disabled={busy}
              onClick={() => gallery.current?.click()}
            >
              <Icon name="image" className="size-[18px]" /> Gallery
            </Button>
          )}
          {QUICK.map((q) => (
            <Button key={q.id} variant="secondary" size="sm" className="shrink-0" disabled={busy} onClick={() => send(q.label, { quick: q.id })}>
              {q.label}
            </Button>
          ))}
        </div>
        {aiEnabled && (
          <>
            {photoError && (
              <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[15px] text-danger">
                {photoError}
              </p>
            )}
            {photo && (
              <div className="glass rise flex items-center gap-3 p-2.5">
                <img src={photo} alt="Photo to send" className="size-16 rounded-2xl object-cover" />
                <p className="min-w-0 flex-1 text-[15px] leading-snug text-muted">Add a note if you like, then send.</p>
                <RowButton icon="x" label="Remove photo" onClick={() => setPhoto(undefined)} />
              </div>
            )}
            <form onSubmit={submit} className="flex gap-2.5">
              {photosEnabled && (
                <>
                  {/* "capture" opens the phone's camera straight away; computers ignore it. */}
                  <input ref={camera} type="file" accept="image/*" capture="environment" onChange={pickPhoto} className="hidden" aria-label="Take a photo" />
                  <input ref={gallery} type="file" accept="image/*" onChange={pickPhoto} className="hidden" aria-label="Choose from gallery" />
                  <button
                    type="button"
                    aria-label="Take a photo"
                    title="Take a photo"
                    disabled={busy}
                    onClick={() => camera.current?.click()}
                    className={cn(roundClass, "!size-12")}
                  >
                    <Icon name="camera" />
                  </button>
                </>
              )}
              <Input
                aria-label="Your message"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={photo ? "Note (optional)" : "Ask or add…"}
                maxLength={300}
                autoComplete="off"
                enterKeyHint="send"
                style={{ textTransform: "none" }}
              />
              <Button type="submit" aria-label="Send" disabled={busy || (!question.trim() && !photo)}>
                <Icon name="send" />
              </Button>
            </form>
          </>
        )}
      </div>
    </>
  );
}
