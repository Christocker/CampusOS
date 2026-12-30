"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { cn, initials } from "@/lib/utils";

export type Person = { id: string; name: string };

/** A tickable list of everyone on CampusOS. You and `ownerId` can't be removed. */
export function MemberPicker({
  selected,
  ownerId,
  onChange,
}: {
  selected: Person[];
  ownerId?: string;
  onChange: (people: Person[]) => void;
}) {
  const [data, setData] = useState<{ me: string; people: Person[] }>();
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let gone = false;
    fetch("/api/people", { cache: "no-store" })
      .then((r) => (r.ok && !r.redirected ? r.json() : Promise.reject()))
      .then((r: { me: string; people: Person[] }) => !gone && setData(r))
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, []);

  if (failed) return <p className="px-1 text-[15px] text-danger">Couldn’t load the list of people. Close this and try again.</p>;
  if (!data) {
    return (
      <p className="flex items-center gap-2 px-1 text-[15px] text-muted">
        <Spinner /> Loading people…
      </p>
    );
  }

  const chosen = new Set(selected.map((p) => p.id));
  // Whoever creates a group is always in it, so there is nothing to tick.
  const people = data.people.filter((p) => p.id !== data.me || chosen.has(p.id));
  const shown = people.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-2">
      {people.length > 6 && (
        <Input
          type="search"
          aria-label="Search people"
          placeholder="Search a name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          // Enter would send the whole form.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
      )}
      <div className="glass rows max-h-[264px] overflow-y-auto">
        {shown.map((p) => {
          const on = chosen.has(p.id);
          const fixed = p.id === data.me || p.id === ownerId;
          return (
            <button
              key={p.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={fixed}
              onClick={() => onChange(on ? selected.filter((s) => s.id !== p.id) : [...selected, p])}
              className="press-row flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left disabled:opacity-60"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/[0.14] text-[13px] font-bold text-tint">
                {initials(p.name)}
              </span>
              <span className="line-clamp-2 min-w-0 flex-1 text-[16px] font-medium leading-snug [overflow-wrap:anywhere]">{p.name}</span>
              <span className={cn("flex size-[26px] shrink-0 items-center justify-center rounded-full", on ? "bg-[#00854A] text-white" : "border-[1.8px] border-ink/30")}>
                {on && <Icon name="check" className="size-4" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
        {shown.length === 0 && <p className="px-4 py-4 text-[15px] text-muted">No one by that name.</p>}
      </div>
    </div>
  );
}
