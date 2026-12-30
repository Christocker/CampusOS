"use client";

import { Button } from "@/components/ui/Button";

/** Stays in view at the bottom of the sheet, however long the form is. */
export function SheetActions({ onCancel, pending, label }: { onCancel: () => void; pending: boolean; label: string }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 -mb-[calc(24px+env(safe-area-inset-bottom))] flex gap-3 bg-[var(--sheet-bg)] px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3">
      <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" loading={pending} className="flex-[1.6]">
        {label}
      </Button>
    </div>
  );
}

/**
 * Sends the browser's UTC offset so the server can turn picked wall-clock
 * dates into exact instants regardless of its own timezone. The offset is
 * for "now"; that matches what the server actions expect.
 */
export function TimezoneField() {
  // Rendered, not written through a ref: React resets a hidden input to its
  // rendered value on every re-render. Sheets only ever mount in the browser.
  return <input type="hidden" name="tzOffset" value={new Date().getTimezoneOffset()} readOnly suppressHydrationWarning />;
}
