"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { ItemFormModal } from "@/components/forms";
import { Button, roundClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Spinner";
import { FormError, Textarea } from "@/components/ui/Input";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { TASK_STATUS, PRIORITY } from "@/lib/constants";
import { cn, formatDeadline, initials } from "@/lib/utils";
import { deleteTaskAction } from "@/features/tasks/actions";
import { addCommentAction } from "@/features/groups/actions";
import type { Subject, Task, Comment, User } from "@prisma/client";

type FullTask = Task & {
  subject?: Subject | null;
  comments: (Comment & { author: Pick<User, "id" | "name" | "image"> })[];
};

const pill = "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold";

export function TaskDetail({
  task,
  subjects,
  completionMap,
  currentUserId,
}: {
  task: FullTask;
  subjects: Subject[];
  completionMap: Map<string, boolean>;
  currentUserId: string;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const [cState, cAction, cPending] = useActionState(addCommentAction, {});

  const completed = completionMap.get(currentUserId) ?? false;
  const isOwner = task.userId === currentUserId;
  const status = TASK_STATUS[task.status];
  const priority = PRIORITY[task.priority];

  useEffect(() => {
    if (cState.ok) router.refresh();
  }, [cState, router]);

  const remove = async () => {
    const ok = await confirmAlert({
      title: "Delete this task?",
      message: "This can’t be undone.",
      confirm: "Delete",
      destructive: true,
    });
    if (!ok) return;
    start(async () => {
      const res = await deleteTaskAction(task.id);
      if (res?.error) return showError(res.error);
      router.push("/tasks");
      router.refresh();
    });
  };

  return (
    <>
      <Screen
        title={task.title}
        back="/tasks"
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
        <div className="flex flex-wrap gap-2">
          <span className={cn(pill, completed ? TASK_STATUS.COMPLETED.className : TASK_STATUS.NOT_STARTED.className)}>
            {completed ? "Completed" : "Not completed"}
          </span>
          <span className={cn(pill, status.className)}>{status.label}</span>
        </div>

        <dl className="glass rows overflow-hidden text-[16px]">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <dt className="flex-1 text-muted">Due</dt>
            <dd className="font-medium" suppressHydrationWarning>
              {formatDeadline(task.deadline)}
            </dd>
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <dt className="flex-1 text-muted">Priority</dt>
            <dd className="font-medium">
              <span className={cn("mr-1.5 font-bold", priority.className)}>{priority.mark}</span>
              {priority.label}
            </dd>
          </div>
          {task.subject && (
            <div className="flex items-center gap-3 px-4 py-3.5">
              <dt className="flex-1 text-muted">Subject</dt>
              <dd className="flex min-w-0 items-center gap-2 font-medium">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: task.subject.color }} />
                <span className="truncate">{task.subject.name}</span>
              </dd>
            </div>
          )}
          {task.description && (
            <div className="px-4 py-3.5">
              <dt className="mb-1 text-muted">Description</dt>
              <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{task.description}</dd>
            </div>
          )}
        </dl>

        <section>
          <SectionTitle>Comments</SectionTitle>
          {task.comments.length ? (
            <div className="glass rows overflow-hidden">
              {task.comments.map((c) => (
                <div key={c.id} className="flex gap-3 px-4 py-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/[0.14] text-[13px] font-bold text-tint">
                    {initials(c.author.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-muted">{c.author.name}</p>
                    <p className="whitespace-pre-wrap text-[16px] [overflow-wrap:anywhere]">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-1 text-[15px] text-muted">No comments yet.</p>
          )}

          <form action={cAction} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="taskId" value={task.id} />
            <Textarea
              name="content"
              aria-label="Add a comment"
              key={cState.ok ? `posted-${task.comments.length}` : "open"}
              placeholder="Write a comment…"
              autoCapitalize="characters"
              required
              maxLength={1000}
            />
            <FormError>{cState.error}</FormError>
            <div className="flex justify-end">
              <Button type="submit" loading={cPending}>
                <Icon name="send" /> Comment
              </Button>
            </div>
          </form>
        </section>
      </Screen>
      {editOpen && <ItemFormModal onClose={() => setEditOpen(false)} subjects={subjects} task={task} />}
    </>
  );
}
