"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { TaskCard } from "@/components/tasks/TaskCard";
import { GroupFormModal, GroupTaskFormModal } from "@/components/forms";
import { Button, RowButton, roundClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Spinner";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { cn, initials } from "@/lib/utils";
import {
  leaveGroupAction,
  deleteGroupAction,
  transferGroupOwnershipAction,
} from "@/features/groups/actions";
import type { SubjectOption } from "@/lib/constants";
import type { ActionState } from "@/features/shared/validations";
import type { Subject, Task, Group } from "@prisma/client";

type Member = { id: string; user: { id: string; name: string } };

export function GroupDetail({
  group,
  members,
  tasks,
  isOwner,
  currentUserId,
  subjects,
  completionMap,
}: {
  group: Group & {
    subject: (SubjectOption & { color: string }) | null;
    createdBy: { name: string } | null;
  };
  members: Member[];
  tasks: (Task & { subject?: Subject | null })[];
  isOwner: boolean;
  currentUserId: string;
  subjects: Subject[];
  completionMap: Map<string, boolean>;
}) {
  const [taskOpen, setTaskOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();

  const run = async (
    key: string,
    ask: { title: string; message?: string; confirm: string; destructive?: boolean },
    action: () => Promise<ActionState | void>,
    leaves = false,
  ) => {
    if (!(await confirmAlert(ask))) return;
    setBusy(key);
    start(async () => {
      const res = await action();
      setBusy(null);
      if (res?.error) return showError(res.error);
      if (leaves) router.push("/groups");
      router.refresh();
    });
  };

  return (
    <>
      <Screen
        title={group.name}
        subtitle={group.description || undefined}
        back="/groups"
        actions={
          <>
            <button type="button" onClick={() => setEditing(true)} className={roundClass} aria-label="Edit group">
              <Icon name="pencil" />
            </button>
            <button
              type="button"
              disabled={pending}
              aria-label={isOwner ? "Delete group" : "Leave group"}
              className={cn(roundClass, "!text-danger")}
              onClick={() =>
                isOwner
                  ? run(
                      "group",
                      {
                        title: "Delete this group?",
                        message: "Members will lose access. Group tasks stay with the person who created them.",
                        confirm: "Delete",
                        destructive: true,
                      },
                      () => deleteGroupAction(group.id),
                      true,
                    )
                  : run(
                      "group",
                      { title: "Leave this group?", confirm: "Leave", destructive: true },
                      () => leaveGroupAction(group.id),
                      true,
                    )
              }
            >
              {busy === "group" ? <Spinner /> : <Icon name={isOwner ? "trash" : "logout"} />}
            </button>
          </>
        }
      >
        <dl className="glass rows overflow-hidden text-[16px]">
          <div className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">Subject</dt>
            <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">
              {group.subject ? (
                <Link href={`/subjects/${group.subject.id}`} className="inline-flex min-h-[44px] items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: group.subject.color }} />
                  {group.subject.name}
                </Link>
              ) : (
                "None"
              )}
            </dd>
          </div>
          <div className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-2.5">
            <dt className="shrink-0 text-muted">Created by</dt>
            <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">{group.createdBy?.name ?? "A former member"}</dd>
          </div>
          <div className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-2.5">
            <dt className="shrink-0 text-muted">Created on</dt>
            {/* Server and browser may be in different time zones. */}
            <dd className="text-right font-medium" suppressHydrationWarning>
              {group.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </dd>
          </div>
        </dl>

        <section>
          <SectionTitle
            action={
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Icon name="userPlus" className="size-[18px]" /> Add or remove
              </Button>
            }
          >
            Members
          </SectionTitle>
          <div className="glass rows overflow-hidden">
            {members.map(({ id, user }) => (
              <div key={id} className="flex min-h-[64px] items-center gap-3 px-4 py-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/[0.14] text-[14px] font-bold text-tint">
                  {initials(user.name)}
                </span>
                <span className="min-w-0 flex-1 truncate text-[16px] font-medium">
                  {user.name}
                  {user.id === currentUserId && <span className="text-muted"> (you)</span>}
                </span>
                {user.id === group.ownerId ? (
                  <span className="flex items-center gap-1.5 text-[14px] font-semibold text-warning">
                    <Icon name="crown" className="size-[18px]" /> Owner
                  </span>
                ) : (
                  isOwner && (
                    <span className="flex gap-3">
                      <RowButton
                        icon="crown"
                        label={`Make ${user.name} the owner`}
                        busy={busy === `own-${user.id}`}
                        disabled={pending}
                        onClick={() =>
                          run(
                            `own-${user.id}`,
                            {
                              title: `Make ${user.name} the owner?`,
                              message: "You will become a regular member.",
                              confirm: "Transfer",
                            },
                            () => transferGroupOwnershipAction(group.id, user.id),
                          )
                        }
                      />
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle
            action={
              <Button size="sm" onClick={() => setTaskOpen(true)}>
                <Icon name="plus" className="size-[18px]" /> Add
              </Button>
            }
          >
            Shared tasks
          </SectionTitle>
          {tasks.length ? (
            <div className="glass rows rows-long overflow-hidden">
              {tasks.map((t) => (
                <TaskCard key={t.id} task={t} completed={completionMap.get(t.id) === true} />
              ))}
            </div>
          ) : (
            <p className="px-1 text-[15px] text-muted">No shared tasks yet.</p>
          )}
        </section>
      </Screen>
      {taskOpen && <GroupTaskFormModal onClose={() => setTaskOpen(false)} groupId={group.id} subjects={subjects} defaultSubjectId={group.subjectId} />}
      {editing && (
        <GroupFormModal
          onClose={() => setEditing(false)}
          subjects={subjects}
          group={{ ...group, members: members.map((m) => m.user) }}
        />
      )}
    </>
  );
}
