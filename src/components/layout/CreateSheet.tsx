"use client";

import { useRef, useState } from "react";
import { Modal, type SheetHandle } from "@/components/ui/Modal";
import { GlassIcon, Icon, type IconName, type Tone } from "@/components/ui/Icon";
import { GroupFormModal, ItemFormModal, SubjectFormModal } from "@/components/forms";
import type { SubjectOption } from "@/lib/constants";

type Mode = "item" | "subject" | "group";

const OPTIONS: { key: Mode; icon: IconName; tone: Tone; label: string; hint: string }[] = [
  { key: "item", icon: "tasks", tone: "brand", label: "Task, exam or event", hint: "Anything with a date" },
  { key: "subject", icon: "book", tone: "blue", label: "Subject", hint: "Add a course" },
  { key: "group", icon: "users", tone: "purple", label: "Group", hint: "Study group" },
];

export function CreateSheet({ open, onClose, subjects }: { open: boolean; onClose: () => void; subjects: SubjectOption[] }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const sheet = useRef<SheetHandle>(null);
  const done = () => setMode(null);

  return (
    <>
      {open && (
        <Modal ref={sheet} onClose={onClose} title="Create">
          <div className="glass rows overflow-hidden">
            {OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => {
                  setMode(o.key);
                  sheet.current?.close();
                }}
                className="press-row flex w-full items-center gap-4 p-4 text-left"
              >
                <GlassIcon name={o.icon} tone={o.tone} className="size-11" />
                <span className="flex-1">
                  <span className="block text-[17px] font-semibold">{o.label}</span>
                  <span className="block text-[14px] text-muted">{o.hint}</span>
                </span>
                <Icon name="right" className="size-4 text-muted" />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {mode === "item" && <ItemFormModal onClose={done} subjects={subjects} />}
      {mode === "subject" && <SubjectFormModal onClose={done} />}
      {mode === "group" && <GroupFormModal onClose={done} subjects={subjects} />}
    </>
  );
}
