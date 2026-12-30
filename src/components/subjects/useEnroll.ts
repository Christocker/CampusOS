"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmAlert } from "@/components/ui/AlertHost";
import { enrollSubjectAction, unenrollSubjectAction } from "@/features/subjects/enrollmentActions";

/** Toggles enrollment, asking before unenrolling. `pending` lasts until the refreshed page arrives. */
export function useEnroll({ id: subjectId, name }: { id: string; name: string }, enrolled: boolean) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toggle = async () => {
    if (enrolled) {
      const ok = await confirmAlert({
        title: `Unenroll from ${name}?`,
        message: "Your finished tasks and grade scores stay saved and come back if you enroll again.",
        confirm: "Unenroll",
        destructive: true,
      });
      if (!ok) return;
    }
    start(async () => {
      await (enrolled ? unenrollSubjectAction : enrollSubjectAction)(subjectId);
      router.refresh();
    });
  };
  return { pending, toggle };
}
