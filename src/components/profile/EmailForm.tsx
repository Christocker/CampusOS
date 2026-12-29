"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SectionTitle } from "@/components/layout/Screen";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { updateEmailAction, type ProfileState } from "@/features/profile/actions";

const initial: ProfileState = {};

export function EmailForm({ currentEmail }: { currentEmail: string }) {
  const [state, formAction, pending] = useActionState(updateEmailAction, initial);
  const [email, setEmail] = useState(currentEmail);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  useEffect(() => setEmail(currentEmail), [currentEmail]);

  useEffect(() => {
    if (!state.ok) return;
    setSaved(true);
    router.refresh();
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [state, router]);

  const unchanged = email.trim().toLowerCase() === currentEmail.trim().toLowerCase();

  return (
    <section>
      <SectionTitle>Email for notifications</SectionTitle>
      <form action={formAction} className="flex gap-2.5">
        <Input
          name="email"
          type="email"
          aria-label="Email for notifications"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          autoComplete="email"
          maxLength={254}
        />
        <Button type="submit" loading={pending} disabled={unchanged}>
          {saved ? <Icon name="check" /> : "Save"}
        </Button>
      </form>
      <p role="status" className="mt-2 px-1 text-[14px] text-muted">
        {saved ? (
          <span className="text-success">Email updated.</span>
        ) : state.error ? (
          <span className="text-danger">{state.error}</span>
        ) : (
          "Enrollment and task notifications are sent here."
        )}
      </p>
    </section>
  );
}
