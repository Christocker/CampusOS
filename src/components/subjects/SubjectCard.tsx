"use client";

import Link from "next/link";
import { RowButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useEnroll } from "@/components/subjects/useEnroll";
import type { CSSProperties } from "react";
import type { Subject } from "@prisma/client";

/** One subject row. Pass `enrolled` to show the enroll button. */
export function SubjectCard({
  subject,
  enrolled,
}: {
  subject: Subject & { _count?: { tasks: number } };
  enrolled?: boolean;
}) {
  const { pending, toggle } = useEnroll(subject.id, !!enrolled);
  const details = [
    subject.professor && `Prof. ${subject.professor}`,
    subject._count?.tasks && `${subject._count.tasks} ${subject._count.tasks === 1 ? "task" : "tasks"}`,
  ].filter(Boolean);

  return (
    <div className="press-row flex items-center pr-3">
      <Link href={`/subjects/${subject.id}`} className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-3">
        <span
          className="glass-icon size-10"
          style={{ "--hi": `${subject.color}CC`, "--lo": subject.color } as CSSProperties}
        >
          <Icon name="book" className="" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[16px] font-medium leading-snug [overflow-wrap:anywhere]">
            {subject.classCode ? `[${subject.classCode}] ` : ""}
            {subject.name}
          </span>
          {details.length > 0 && <span className="block truncate text-[13px] text-muted">{details.join(" · ")}</span>}
        </span>
      </Link>
      {enrolled === undefined ? (
        <Icon name="right" className="mr-1 size-4 text-muted" />
      ) : (
        <RowButton
          icon={enrolled ? "check" : "plus"}
          tone={enrolled ? "success" : "default"}
          label={`${enrolled ? "Unenroll from" : "Enroll in"} ${subject.name}`}
          busy={pending}
          disabled={pending}
          onClick={toggle}
        />
      )}
    </div>
  );
}
