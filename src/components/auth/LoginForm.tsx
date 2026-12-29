"use client";

import { useActionState, useState } from "react";
import { FieldError, FormError, Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { loginAction, loginWithCodeAction, type ActionState } from "@/features/auth/actions";

const initial: ActionState = {};
const MODES = [
  { value: "admin", label: "Admin" },
  { value: "code", label: "Access code" },
] as const;

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [mode, setMode] = useState<"admin" | "code">("admin");
  const [admin, adminAction, adminPending] = useActionState(loginAction, initial);
  const [code, codeAction, codePending] = useActionState(loginWithCodeAction, initial);
  const isAdmin = mode === "admin";

  return (
    <div className="space-y-5">
      <Segmented label="How to sign in" options={MODES} value={mode} onChange={setMode} />
      <form key={mode} action={isAdmin ? adminAction : codeAction} className="rise flex flex-col gap-4">
        {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
        {isAdmin ? (
          <>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="admin@school.edu" />
              <FieldError errors={admin.fieldErrors?.email} />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" placeholder="••••••••" />
              <FieldError errors={admin.fieldErrors?.password} />
            </div>
          </>
        ) : (
          <div>
            <Label htmlFor="code">Access code</Label>
            <Input id="code" name="code" placeholder="e.g. A1B2C3D4E5" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={32} required />
            <p className="mt-2 px-1 text-[14px] text-muted">Get this code from your admin.</p>
          </div>
        )}
        <FormError>{isAdmin ? admin.error : code.error}</FormError>
        <Button type="submit" loading={isAdmin ? adminPending : codePending} size="lg" className="w-full">
          Sign in
        </Button>
      </form>
    </div>
  );
}
