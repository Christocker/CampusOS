"use client";

import { Modal } from "@/components/ui/Modal";
import { FieldError, FormError, Input, Label, Textarea } from "@/components/ui/Input";
import { SheetActions } from "@/components/ui/FormSheet";
import { useFormSheet } from "@/hooks/useFormSheet";
import { createGroupAction } from "@/features/groups/actions";

export function GroupFormModal({ onClose }: { onClose: () => void }) {
  const { state, formAction, pending, sheet, close } = useFormSheet(createGroupAction);
  return (
    <Modal ref={sheet} onClose={onClose} title="New group">
      <form action={formAction} className="flex flex-col gap-4">
        <div>
          <Label htmlFor="name">Group name</Label>
          <Input id="name" name="name" placeholder="e.g. ECET315 STUDY GROUP" autoCapitalize="characters" maxLength={60} required />
          <FieldError errors={state.fieldErrors?.name} />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" placeholder="WHAT IS THIS GROUP FOR?" autoCapitalize="characters" maxLength={500} />
        </div>
        <FormError>{state.error}</FormError>
        <SheetActions onCancel={close} pending={pending} label="Create group" />
      </form>
    </Modal>
  );
}
