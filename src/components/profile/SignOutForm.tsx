"use client";

import { useFormStatus } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "@/features/auth/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" size="lg" className="w-full" loading={pending}>
      {!pending && <Icon name="logout" />}
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}

export function SignOutForm() {
  return (
    <form action={logoutAction}>
      <Submit />
    </form>
  );
}
