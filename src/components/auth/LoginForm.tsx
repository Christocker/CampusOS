"use client";

import { useActionState, useState } from "react";
import { FieldError, FormError, Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { loginAction, loginWithCodeAction, type ActionState } from "@/features/auth/actions";

const initial: ActionState = {};
const MODES = [
  { value: "code", label: "Access code" },
  { value: "admin", label: "Email" },
] as const;

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [mode, setMode] = useState<"admin" | "code">("code");
  const [admin, adminAction, adminPending] = useActionState(loginAction, initial);
  const [code, codeAction, codePending] = useActionState(loginWithCodeAction, initial);
  // Student codes are numbers, so phones open the number pad. Admin codes have letters.
  const [letters, setLetters] = useState(false);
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
            <Input id="code" name="code" placeholder="e.g. 4827" inputMode={letters ? "text" : "numeric"} autoComplete="off" autoCapitalize="characters" enterKeyHint="go" spellCheck={false} maxLength={32} required />
            <div className="flex flex-wrap items-center justify-between gap-x-3 px-1 text-[14px] text-muted">
              <p className="pt-2">The code your admin gave you.</p>
              {!letters && (
                <button type="button" onClick={() => setLetters(true)} className="min-h-[44px] font-semibold text-tint">
                  My code has letters
                </button>
              )}
            </div>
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
