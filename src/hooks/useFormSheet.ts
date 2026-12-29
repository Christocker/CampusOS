"use client";

import { useActionState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SheetHandle } from "@/components/ui/Modal";
import type { ActionState } from "@/features/shared/validations";

const initial: ActionState = {};

/** Wires a server action to a sheet: on success, refresh and slide it away. */
export function useFormSheet(
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>,
) {
  const [state, formAction, pending] = useActionState(action, initial);
  const sheet = useRef<SheetHandle>(null);
  const router = useRouter();
  const close = useCallback(() => sheet.current?.close(), []);

  useEffect(() => {
    if (!state.ok) return;
    router.refresh();
    close();
  }, [state, router, close]);

  return { state, formAction, pending, sheet, close };
}
