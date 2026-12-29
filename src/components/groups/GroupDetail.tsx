"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Screen, SectionTitle } from "@/components/layout/Screen";
import { TaskCard } from "@/components/tasks/TaskCard";
import { GroupTaskFormModal } from "@/components/forms";
import { Button, RowButton, roundClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { cn, initials } from "@/lib/utils";
import {
  addMemberAction,
  removeMemberAction,
  leaveGroupAction,
  deleteGroupAction,
  transferGroupOwnershipAction,
} from "@/features/groups/actions";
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
  group: Group;
  members: Member[];
  tasks: (Task & { subject?: Subject | null })[];
  isOwner: boolean;
  currentUserId: string;
  subjects: Subject[];
  completionMap: Map<string, boolean>;
}) {
  const [taskOpen, setTaskOpen] = useState(false);
  const [mState, mAction, mPending] = useActionState(addMemberAction.bind(null, group.id), {} as ActionState);
  const [banner, setBanner] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();

  // useActionState never clears itself, so dismiss the feedback after a while.
  useEffect(() => {
    if (!mState.ok && !mState.error) return;
    setBanner(mState);
    if (mState.ok) router.refresh();
    const t = setTimeout(() => setBanner(null), 3000);
    return () => clearTimeout(t);
  }, [mState, router]);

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
        }
      >
        <section>
          <SectionTitle>Members</SectionTitle>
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
                      <RowButton
                        icon="x"
                        tone="danger"
                        label={`Remove ${user.name}`}
                        busy={busy === `rm-${user.id}`}
                        disabled={pending}
                        onClick={() =>
                          run(
                            `rm-${user.id}`,
                            { title: `Remove ${user.name}?`, message: "They will lose access to this group.", confirm: "Remove", destructive: true },
                            () => removeMemberAction(group.id, user.id),
                          )
                        }
                      />
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
          <form key={mState.ok ? `added-${members.length}` : "add"} action={mAction} className="mt-3 flex gap-2.5">
            <Input name="email" type="email" aria-label="Add a member by email" placeholder="Add by email…" required autoComplete="off" />
            <Button type="submit" loading={mPending} aria-label="Add member">
              {!mPending && <Icon name="userPlus" className="size-[22px]" />}
            </Button>
          </form>
          <p role="status" className={cn("px-1 text-[14px]", banner && "mt-2", banner?.error ? "text-danger" : "text-success")}>
            {banner?.error ?? (banner?.ok ? "Member added." : "")}
          </p>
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
      {taskOpen && <GroupTaskFormModal onClose={() => setTaskOpen(false)} groupId={group.id} subjects={subjects} />}
    </>
  );
}
