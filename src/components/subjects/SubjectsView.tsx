"use client";

import { useState } from "react";
import { Screen } from "@/components/layout/Screen";
import { SubjectCard } from "@/components/subjects/SubjectCard";
import { SubjectFormModal } from "@/components/forms";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Subject } from "@prisma/client";

export function SubjectsView({
  subjects,
  enrolledIds,
}: {
  subjects: (Subject & { _count?: { tasks: number } })[];
  enrolledIds: string[];
}) {
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState<"enrolled" | "all">("enrolled");

  const enrolledSet = new Set(enrolledIds);
  const enrolled = subjects.filter((s) => enrolledSet.has(s.id));
  const display = show === "enrolled" ? enrolled : subjects;

  return (
    <>
      <Screen
        title="Subjects"
        subtitle={`${enrolled.length} enrolled`}
        className="space-y-4"
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Icon name="plus" className="size-[18px]" /> New
          </Button>
        }
      >
        <Segmented
          label="Which subjects to show"
          value={show}
          onChange={setShow}
          options={[
            { value: "enrolled", label: `Enrolled (${enrolled.length})` },
            { value: "all", label: `All (${subjects.length})` },
          ]}
        />
        {display.length ? (
          <div key={show} className="glass rows rows-long overflow-hidden">
            {display.map((s) => (
              <SubjectCard key={s.id} subject={s} enrolled={enrolledSet.has(s.id)} />
            ))}
          </div>
        ) : show === "enrolled" ? (
          <EmptyState
            icon="book"
            title="No subjects enrolled"
            description="Browse all subjects and enroll in the ones you're taking."
            action={<Button onClick={() => setShow("all")}>Browse subjects</Button>}
          />
        ) : (
          <EmptyState
            icon="book"
            title="No subjects yet"
            description="Add a subject to get started."
            action={<Button onClick={() => setOpen(true)}>Add subject</Button>}
          />
        )}
      </Screen>
      {open && <SubjectFormModal onClose={() => setOpen(false)} />}
    </>
  );
}
