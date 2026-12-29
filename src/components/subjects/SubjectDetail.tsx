"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { TaskCard } from "@/components/tasks/TaskCard";
import { SubjectFormModal } from "@/components/forms";
import { Button, buttonClass, roundClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { useEnroll } from "@/components/subjects/useEnroll";
import { deleteSubjectAction } from "@/features/subjects/actions";
import { cn } from "@/lib/utils";
import type { Subject, Task } from "@prisma/client";

export function SubjectDetail({
  subject,
  tasks,
  completionMap,
  isOwner,
  enrolled,
}: {
  subject: Subject;
  tasks: (Task & { subject?: Subject | null })[];
  completionMap: Map<string, boolean>;
  isOwner: boolean;
  enrolled: boolean;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [pending, start] = useTransition();
  const enroll = useEnroll(subject.id, enrolled);
  const router = useRouter();

  const remove = async () => {
    const ok = await confirmAlert({
      title: "Delete this subject?",
      message: "All of its tasks will be deleted too.",
      confirm: "Delete",
      destructive: true,
    });
    if (!ok) return;
    start(async () => {
      const res = await deleteSubjectAction(subject.id);
      if (res?.error) return showError(res.error);
      router.push("/subjects");
      router.refresh();
    });
  };

  return (
    <>
      <Screen
        title={subject.name}
        subtitle={[subject.classCode && `[${subject.classCode}]`, subject.semester].filter(Boolean).join(" · ") || undefined}
        back="/subjects"
        actions={
          isOwner && (
            <>
              <button type="button" onClick={() => setEditOpen(true)} className={roundClass} aria-label="Edit">
                <Icon name="pencil" />
              </button>
              <button type="button" disabled={pending} onClick={remove} className={cn(roundClass, "!text-danger")} aria-label="Delete">
                {pending ? <Spinner /> : <Icon name="trash" />}
              </button>
            </>
          )
        }
      >
        <div className="glass relative overflow-hidden p-5">
          <span className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: subject.color }} />
          <p className="text-[16px] font-semibold">
            {subject.professor ? `Prof. ${subject.professor}` : "No professor"}
          </p>
          {subject.description && (
            <p className="mt-2 whitespace-pre-wrap text-[16px] text-muted [overflow-wrap:anywhere]">{subject.description}</p>
          )}
          <div className="mt-4 flex gap-2.5">
            <Button size="sm" variant="secondary" loading={enroll.pending} onClick={enroll.toggle} aria-label={enrolled ? "Unenroll" : "Enroll"}>
              {!enroll.pending && <Icon name={enrolled ? "check" : "plus"} className={cn("size-4", enrolled && "text-success")} />}
              {enrolled ? "Enrolled" : "Enroll"}
            </Button>
            <Link href={`/grades?subject=${subject.id}`} className={buttonClass("secondary", "sm")}>
              <Icon name="calculator" className="size-[18px]" /> Grades
            </Link>
          </div>
        </div>

        <section>
          <SectionTitle>Tasks</SectionTitle>
          {tasks.length ? (
            <div className="glass rows rows-long overflow-hidden">
              {tasks.map((t) => (
                <TaskCard key={t.id} task={t} completed={completionMap.get(t.id) === true} />
              ))}
            </div>
          ) : (
            <EmptyState icon="tasks" title="No tasks yet" description="Add a task for this subject." />
          )}
        </section>
      </Screen>
      {editOpen && <SubjectFormModal onClose={() => setEditOpen(false)} subject={subject} />}
    </>
  );
}
