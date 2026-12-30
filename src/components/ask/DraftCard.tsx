"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { TimezoneField } from "@/components/ui/FormSheet";
import { GlassIcon, Icon, type IconName, type Tone } from "@/components/ui/Icon";
import { FormError, Input, Label, Select } from "@/components/ui/Input";
import type { Draft, DraftKind } from "@/features/ask/drafts";
import type { SubjectOption } from "@/lib/constants";

const KINDS: Record<DraftKind, { icon: IconName; tone: Tone; label: string; who: string }> = {
  exam: { icon: "calendar", tone: "red", label: "Exam", who: "With a subject, everyone in it can see and change this. Without one, only you can." },
  event: { icon: "calendar", tone: "red", label: "Event", who: "With a subject, everyone in it can see and change this. Without one, only you can." },
  task: { icon: "tasks", tone: "brand", label: "Task", who: "Everyone in the subject will see it and may be notified." },
  subject: { icon: "book", tone: "blue", label: "Subject", who: "Classmates will be able to find and join it." },
};

const longDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });

/** What the AI understood, ready to correct. Nothing is saved until Add is tapped. */
export function DraftCard({
  draft,
  subjects,
  replaced,
  onAdded,
}: {
  draft: Draft;
  subjects: SubjectOption[];
  replaced?: boolean;
  onAdded: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const [kind, setKind] = useState<DraftKind>(draft.kind);
  const [date, setDate] = useState(draft.date ?? "");
  const [status, setStatus] = useState<"open" | "saving" | "added" | "dismissed">("open");
  const [error, setError] = useState<string>();
  const [savedTitle, setSavedTitle] = useState("");
  const { icon, tone, label, who } = KINDS[kind];
  const isTask = kind === "task";
  const isSubject = kind === "subject";

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status !== "open") return;
    const form = new FormData(e.currentTarget);
    setStatus("saving");
    setError(undefined);
    try {
      const res = await fetch("/api/ask/add", { method: "POST", body: form });
      const reply = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (reply.ok) {
        setSavedTitle(String(form.get(isSubject ? "name" : "title")).trim().toUpperCase());
        setStatus("added");
        onAdded();
        router.refresh();
        return;
      }
      setError(reply.error ?? "Please sign in again.");
    } catch {
      setError("No connection. Check your calendar or tasks before trying again, in case it was saved.");
    }
    setStatus("open");
  };

  if (status === "added" || status === "dismissed" || (replaced && status === "open")) {
    return (
      <p role="status" className="glass rise flex items-center gap-2.5 px-4 py-3 text-[16px] [overflow-wrap:anywhere]">
        {status === "added" && <Icon name="check" className="size-5 shrink-0 text-success" />}
        {status === "added" ? `Added: ${savedTitle}` : status === "dismissed" ? "Okay, not added." : "Changed. See the new card below."}
      </p>
    );
  }

  return (
    <form onSubmit={save} autoComplete="off" aria-label={`New ${label.toLowerCase()}`} className="glass rise space-y-4 p-4">
      <div className="flex items-center gap-3">
        <GlassIcon name={icon} tone={tone} className="size-10" />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold">New {label.toLowerCase()}</p>
          <p className="text-[13px] leading-snug text-muted">{who}</p>
        </div>
      </div>
      {draft.warning && isSubject === (draft.kind === "subject") && <p className="rounded-2xl bg-warning/10 px-4 py-3 text-[15px] text-warning">{draft.warning}</p>}

      <div>
        <Label htmlFor={`${id}-title`}>{isSubject ? "Name" : "Title"}</Label>
        <Input
          id={`${id}-title`}
          name={isSubject ? "name" : "title"}
          defaultValue={draft.title}
          maxLength={isSubject ? 60 : 120}
          autoCapitalize="characters"
          required
        />
      </div>

      {isSubject ? (
        <>
          <input type="hidden" name="kind" value="subject" />
          <input type="hidden" name="color" value={draft.color} />
          <input type="hidden" name="description" value={draft.notes} />
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <Label htmlFor={`${id}-code`}>Class ID</Label>
              <Input id={`${id}-code`} name="classCode" defaultValue={draft.classCode} placeholder="OPTIONAL" maxLength={20} />
            </div>
            <div className="min-w-0">
              <Label htmlFor={`${id}-prof`}>Professor</Label>
              <Input id={`${id}-prof`} name="professor" defaultValue={draft.professor} placeholder="OPTIONAL" maxLength={80} />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-[2fr_3fr] gap-3">
            <div className="min-w-0">
              <Label htmlFor={`${id}-kind`}>Type</Label>
              <Select id={`${id}-kind`} name="kind" value={kind} onChange={(e) => setKind(e.target.value as DraftKind)}>
                <option value="exam">Exam</option>
                <option value="event">Event</option>
                <option value="task">Task</option>
              </Select>
            </div>
            <div className="min-w-0">
              <Label htmlFor={`${id}-subject`}>Subject</Label>
              <Select id={`${id}-subject`} name="subjectId" defaultValue={draft.subjectId ?? ""} required={isTask}>
                <option value="">{isTask ? "Choose one" : "None"}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.classCode ? `[${s.classCode}] ` : ""}
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <Label htmlFor={`${id}-date`}>{isTask ? "Deadline" : "Date"}</Label>
                <Input
                  id={`${id}-date`}
                  type="date"
                  name={isTask ? "deadlineDate" : "startDate"}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required={!isTask}
                />
              </div>
              <div className="min-w-0">
                <Label htmlFor={`${id}-time`}>Time (optional)</Label>
                <Input id={`${id}-time`} type="time" name={isTask ? "deadlineTime" : "startTime"} defaultValue={draft.time ?? ""} />
              </div>
            </div>
            <p className="mt-1.5 px-1 text-[13px] text-muted">
              {date ? longDay(date) : isTask ? "No deadline yet." : "Pick the date."}
            </p>
          </div>
          {isTask && (
            <div>
              <Label htmlFor={`${id}-priority`}>Priority</Label>
              <Select id={`${id}-priority`} name="priority" defaultValue={draft.priority}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor={`${id}-notes`}>Notes</Label>
            <Input id={`${id}-notes`} name="description" defaultValue={draft.notes} placeholder="OPTIONAL" maxLength={500} />
          </div>
        </>
      )}

      <FormError>{error}</FormError>
      <div className="flex gap-3">
        <Button type="button" variant="secondary" className="flex-1" disabled={status === "saving"} onClick={() => setStatus("dismissed")}>
          Cancel
        </Button>
        <Button type="submit" loading={status === "saving"} className="flex-[1.6]">
          Add
        </Button>
        <TimezoneField />
      </div>
    </form>
  );
}
