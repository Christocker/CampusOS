"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { roundClass } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = useMounted() && resolvedTheme === "dark";
  return (
    <button type="button" aria-label="Toggle theme" onClick={() => setTheme(isDark ? "light" : "dark")} className={roundClass}>
      <Icon key={String(isDark)} name={isDark ? "sun" : "moon"} className="rise size-[21px]" />
    </button>
  );
}

const THEMES = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <Segmented
      label="Appearance"
      options={THEMES}
      value={mounted ? (theme as (typeof THEMES)[number]["value"]) : undefined}
      onChange={setTheme}
    />
  );
}
