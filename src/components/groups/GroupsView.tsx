"use client";

import Link from "next/link";
import { useState } from "react";
import { Screen } from "@/components/layout/Screen";
import { GroupFormModal } from "@/components/forms";
import { Button } from "@/components/ui/Button";
import { GlassIcon, Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import type { SubjectOption } from "@/lib/constants";
import type { Group } from "@prisma/client";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function GroupsView({
  groups,
  subjects,
}: {
  groups: (Group & { subject: { name: string } | null; _count: { members: number; tasks: number } })[];
  subjects: SubjectOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Screen
        title="Groups"
        back="/"
        subtitle={count(groups.length, "group")}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Icon name="plus" className="size-[18px]" /> New
          </Button>
        }
      >
        {groups.length ? (
          <div className="glass rows overflow-hidden">
            {groups.map((g) => (
              <Link key={g.id} href={`/groups/${g.id}`} className="press-row flex items-center gap-3.5 px-4 py-3.5">
                <GlassIcon name="users" tone="purple" className="size-11" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[16px] font-medium">{g.name}</span>
                  <span className="block text-[13px] text-muted">
                    {g.subject && `${g.subject.name} · `}
                    {count(g._count.members, "member")} · {count(g._count.tasks, "task")}
                  </span>
                </span>
                <Icon name="right" className="size-4 text-muted" />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="users"
            tone="purple"
            title="No groups yet"
            description="Create a group to collaborate on shared tasks with classmates."
            action={<Button onClick={() => setOpen(true)}>New group</Button>}
          />
        )}
      </Screen>
      {open && <GroupFormModal onClose={() => setOpen(false)} subjects={subjects} />}
    </>
  );
}
