"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteUserAction, changeUserRoleAction } from "@/features/admin/actions";
import { initials } from "@/lib/utils";
import { RowButton } from "@/components/ui/Button";
import { confirmAlert, showError } from "@/components/ui/AlertHost";

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "ADMIN";
};

function Row({
  u,
  currentUserId,
}: {
  u: ManagedUser;
  currentUserId: string;
}) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<null | "role" | "del">(null);
  const router = useRouter();
  const isSelf = u.id === currentUserId;

  const run = (kind: "role" | "del", action: () => Promise<{ error?: string }>) => {
    setBusy(kind);
    start(async () => {
      const res = await action();
      setBusy(null);
      if (res?.error) return showError(res.error);
      router.refresh();
    });
  };

  const toggleRole = async () => {
    const next = u.role === "ADMIN" ? "STUDENT" : "ADMIN";
    const ok = await confirmAlert({
      title: `Make ${u.name} ${next === "ADMIN" ? "an admin" : "a student"}?`,
      message:
        next === "ADMIN"
          ? "They will get admin access and a new, longer access code."
          : "They will lose admin access.",
      confirm: "Change role",
    });
    if (ok) run("role", () => changeUserRoleAction(u.id, next));
  };

  const remove = async () => {
    const ok = await confirmAlert({
      title: `Delete ${u.name}?`,
      message: "Their account and the tasks they created will be permanently removed.",
      confirm: "Delete",
      destructive: true,
    });
    if (ok) run("del", () => deleteUserAction(u.id));
  };

  return (
    <div className="flex min-h-[68px] items-center gap-3 px-4 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/[0.14] text-[14px] font-bold text-tint">
        {initials(u.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[16px] font-medium">
          <span className="truncate">{u.name}</span>
          {u.role === "ADMIN" && (
            <span className="shrink-0 rounded-full bg-warning/[0.13] px-2 py-0.5 text-[12px] font-semibold text-warning">Admin</span>
          )}
        </p>
        <p className="truncate text-[13px] text-muted">{u.email}</p>
      </div>
      <div className="flex shrink-0 gap-3">
        <RowButton
          icon={u.role === "ADMIN" ? "shield" : "user"}
          label={isSelf ? "You cannot change your own role" : `Change role of ${u.name}`}
          busy={busy === "role"}
          disabled={pending || isSelf}
          onClick={toggleRole}
        />
        <RowButton
          icon="trash"
          tone="danger"
          label={isSelf ? "You cannot delete your own account" : `Delete ${u.name}`}
          busy={busy === "del"}
          disabled={pending || isSelf}
          onClick={remove}
        />
      </div>
    </div>
  );
}

export function UserManager({ users, currentUserId }: { users: ManagedUser[]; currentUserId: string }) {
  return (
    <div className="glass rows rows-long overflow-hidden">
      {users.map((u) => (
        <Row key={u.id} u={u} currentUserId={currentUserId} />
      ))}
    </div>
  );
}
