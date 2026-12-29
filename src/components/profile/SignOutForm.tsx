"use client";

import { useFormStatus } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "@/features/auth/actions";
import { turnOffPush } from "@/lib/pushClient";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" size="lg" className="w-full" loading={pending}>
      {!pending && <Icon name="logout" />}
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}

/** Stop this device's pop-ups first, so the next person doesn't get them. */
async function signOut() {
  const patience = new Promise((resolve) => setTimeout(resolve, 3000));
  await Promise.race([turnOffPush().catch(() => {}), patience]);
  await logoutAction();
}

export function SignOutForm() {
  return (
    <form action={signOut}>
      <Submit />
    </form>
  );
}
