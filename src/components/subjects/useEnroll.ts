"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { enrollSubjectAction, unenrollSubjectAction } from "@/features/subjects/enrollmentActions";

/** Toggles enrollment. `pending` lasts until the refreshed page arrives. */
export function useEnroll(subjectId: string, enrolled: boolean) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toggle = () =>
    start(async () => {
      await (enrolled ? unenrollSubjectAction : enrollSubjectAction)(subjectId);
      router.refresh();
    });
  return { pending, toggle };
}
