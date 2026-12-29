"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Button, RowButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { FormError, Input, Label, Select } from "@/components/ui/Input";
import { confirmAlert, showError } from "@/components/ui/AlertHost";
import { createInviteCodeAction, regenerateInviteCodeAction } from "@/features/auth/inviteActions";
import { deleteInviteCodeAction, updateInviteCodeLabelAction } from "@/features/admin/actions";
import type { ActionState } from "@/features/shared/validations";
import type { InviteCode } from "@prisma/client";

type Code = InviteCode & { user: { name: string } | null };

const initial: ActionState = {};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard access needs HTTPS; fall back for plain-HTTP visits.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <RowButton
      icon={copied ? "check" : "copy"}
      tone={copied ? "success" : "default"}
      label={copied ? "Copied" : `Copy code ${text}`}
      onClick={async () => {
        await copyText(text);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      }}
    />
  );
}

export function InviteManager({ codes }: { codes: Code[] }) {
  const [state, formAction, pending] = useActionState(createInviteCodeAction, initial);

  return (
    <div className="space-y-4">
      <form key={`codes-${codes.length}`} action={formAction} className="glass flex flex-col gap-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="label">Who is this for?</Label>
            <Input id="label" name="label" placeholder="e.g. ALICE" autoCapitalize="characters" maxLength={60} required />
          </div>
          <div>
            <Label htmlFor="role">Account role</Label>
            <Select id="role" name="role" defaultValue="STUDENT">
              <option value="STUDENT">Student</option>
              <option value="ADMIN">Admin (full workspace access)</option>
            </Select>
          </div>
        </div>
        <Button type="submit" loading={pending} className="w-full sm:w-auto sm:self-start">
          {!pending && <Icon name="key" />} Generate code
        </Button>
        {state.code && (
          <div className="rise flex items-center justify-between rounded-2xl bg-brand/[0.12] p-4">
            <div>
              <p className="text-[13px] font-medium text-muted">Share this code</p>
              <p className="font-mono text-[22px] font-semibold tracking-[0.12em] text-tint">{state.code}</p>
            </div>
            <CopyButton text={state.code} />
          </div>
        )}
        <FormError>{state.error}</FormError>
      </form>

      {codes.length > 0 && (
        <div className="glass rows rows-long overflow-hidden">
          {codes.map((c) => (
            <CodeRow key={c.id} code={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function CodeRow({ code }: { code: Code }) {
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(code.label ?? "");
  const input = useRef<HTMLInputElement>(null);
  const expired = !!code.expiresAt && new Date(code.expiresAt) <= new Date();

  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);

  const run = (action: () => Promise<ActionState>) =>
    start(async () => {
      const res = await action();
      if (res?.error) showError(res.error);
    });

  const saveLabel = () => {
    setEditing(false);
    if (label !== (code.label ?? "")) run(() => updateInviteCodeLabelAction(code.id, label));
  };

  const regenerate = async () => {
    const ok = await confirmAlert({
      title: "Replace this code?",
      message: "The old code stops working. The account and its data are kept.",
      confirm: "Replace",
    });
    if (ok) run(() => regenerateInviteCodeAction(code.id));
  };

  const remove = async () => {
    const ok = await confirmAlert({
      title: "Delete this code?",
      message: "Whoever uses it won’t be able to sign in again. To change a code, replace it instead.",
      confirm: "Delete",
      destructive: true,
    });
    if (ok) run(() => deleteInviteCodeAction(code.id));
  };

  return (
    <div className="flex min-h-[72px] items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[16px] font-semibold tracking-[0.06em]">{code.code}</p>
        {editing ? (
          <input
            ref={input}
            value={label}
            aria-label="Code label"
            maxLength={60}
            autoCapitalize="characters"
            onChange={(e) => setLabel(e.target.value)}
            onBlur={saveLabel}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveLabel();
              if (e.key === "Escape") {
                setLabel(code.label ?? "");
                setEditing(false);
              }
            }}
            className="mt-1 h-9 w-full rounded-xl bg-ink/[0.07] px-3 text-base outline-none ring-2 ring-brand"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit label ${code.label ?? ""}`}
            className="flex max-w-full items-center gap-1.5 py-0.5 text-[14px] text-muted"
          >
            <span className="truncate">{code.label || "Add label"}</span>
            <Icon name="pencil" className="size-3.5" />
          </button>
        )}
        {expired && <p className="text-[13px] font-semibold text-danger">Expired</p>}
      </div>
      <div className="flex shrink-0 gap-2.5">
        <CopyButton text={code.code} />
        <RowButton icon="refresh" label="Replace code" disabled={pending} onClick={regenerate} />
        <RowButton icon="trash" tone="danger" label="Delete code" busy={pending} disabled={pending} onClick={remove} />
      </div>
    </div>
  );
}
