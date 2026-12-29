import type { ReactNode } from "react";
import { GlassIcon, type IconName, type Tone } from "@/components/ui/Icon";

export function EmptyState({
  icon,
  tone,
  title,
  description,
  action,
}: {
  icon: IconName;
  tone?: Tone;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass flex flex-col items-center px-6 py-10 text-center">
      <GlassIcon name={icon} tone={tone} className="mb-4 size-14" />
      <h3 className="text-[17px] font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-xs text-[15px] text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
