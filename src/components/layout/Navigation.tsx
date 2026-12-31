"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { preloadForms } from "@/components/forms";
import { cn, initials } from "@/lib/utils";
import { AppMark } from "./AppMark";
import { CreateSheet } from "./CreateSheet";
import type { SubjectOption } from "@/lib/constants";

type Item = { href: string; label: string; icon: IconName };

const TABS: Item[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/schedule", label: "Schedule", icon: "clock" },
  { href: "/subjects", label: "Subjects", icon: "book" },
];
const SIDEBAR: Item[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/ask", label: "Ask", icon: "sparkle" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/subjects", label: "Subjects", icon: "book" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/schedule", label: "Schedule", icon: "clock" },
  { href: "/progress", label: "Progress", icon: "chart" },
  { href: "/groups", label: "Groups", icon: "users" },
  { href: "/grades", label: "Grades", icon: "calculator" },
];
const ADMIN: Item = { href: "/admin", label: "Admin", icon: "shield" };

const matches = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

export function Navigation({ subjects, name, isAdmin }: { subjects: SubjectOption[]; name: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const [creating, setCreating] = useState(false);
  // Highlight the tapped tab at once instead of waiting for the page.
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => setTarget(null), [pathname]);
  // Fetch the form code while idle, so the first sheet opens instantly.
  useEffect(() => {
    const t = setTimeout(preloadForms, 1500);
    return () => clearTimeout(t);
  }, []);

  const current = target ?? pathname;
  const tab = TABS.findIndex((i) => matches(current, i.href));
  const side = isAdmin ? [...SIDEBAR, ADMIN] : SIDEBAR;
  const sideIndex = side.findIndex((i) => matches(current, i.href));

  const tabLink = (item: Item, active: boolean) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={() => setTarget(item.href)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "press relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold",
        active ? "text-tint" : "text-muted",
      )}
    >
      <Icon name={item.icon} className="size-6" />
      {item.label}
    </Link>
  );

  return (
    <>
      {/* Phones and tablets: floating tab bar */}
      <nav
        aria-label="Main"
        className="tabbar pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(14px,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="chrome pointer-events-auto relative flex h-[66px] w-full max-w-[440px] rounded-full p-[5px]">
          <span className="pointer-events-none absolute inset-[5px]">
            <span
              className="block h-full w-1/6 rounded-full bg-brand/[0.13] transition-[transform,opacity] duration-[450ms] ease-[var(--ease)]"
              style={{
                // The create button occupies the third slot.
                transform: `translateX(${Math.max(0, tab < 2 ? tab : tab + 1) * 100}%)`,
                opacity: tab < 0 ? 0 : 1,
              }}
            />
          </span>
          {TABS.slice(0, 2).map((i, n) => tabLink(i, tab === n))}
          <div className="flex flex-1 items-center justify-center">
            <button
              type="button"
              aria-label="Create"
              onClick={() => setCreating(true)}
              className="press flex size-[50px] items-center justify-center rounded-full bg-gradient-to-b from-[#0B8A4B] to-[#00663A] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_8px_18px_-6px_rgb(0_90_48/0.7)]"
            >
              <Icon name="plus" className="size-6" strokeWidth={2.6} />
            </button>
          </div>
          {TABS.slice(2).map((i, n) => tabLink(i, tab === n + 2))}
        </div>
      </nav>

      {/* Desktops: floating sidebar */}
      <aside className="glass fixed bottom-4 left-4 top-4 z-40 hidden w-[256px] flex-col !rounded-[30px] p-3 lg:flex">
        <div className="flex items-center gap-3 px-2 pb-5 pt-2">
          <AppMark className="size-10" />
          <span className="flex-1 text-[19px] font-bold tracking-tight">CampusOS</span>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="press mb-4 flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#0B8A4B] to-[#00663A] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
        >
          <Icon name="plus" strokeWidth={2.6} /> Create
        </button>
        <nav aria-label="Main" className="relative flex-1 overflow-y-auto">
          <span
            className="absolute inset-x-0 top-0 h-11 rounded-2xl bg-brand/[0.13] transition-[transform,opacity] duration-[450ms] ease-[var(--ease)]"
            style={{ transform: `translateY(${Math.max(0, sideIndex) * 44}px)`, opacity: sideIndex < 0 ? 0 : 1 }}
          />
          {side.map((item, n) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setTarget(item.href)}
              aria-current={n === sideIndex ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-2xl px-3 text-[16px] font-medium transition-colors",
                n === sideIndex ? "text-tint" : "text-ink/80 hover:text-ink",
              )}
            >
              <Icon name={item.icon} className="size-[22px]" /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 pt-3">
          <Link
            href="/profile"
            onClick={() => setTarget("/profile")}
            className="press flex min-w-0 flex-1 items-center gap-3 rounded-full p-1"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/[0.15] text-[14px] font-bold text-tint">
              {initials(name) || <Icon name="user" />}
            </span>
            <span className="truncate text-[15px] font-semibold">{name}</span>
          </Link>
          <ThemeToggle />
        </div>
      </aside>

      <CreateSheet open={creating} onClose={() => setCreating(false)} subjects={subjects} />
    </>
  );
}
