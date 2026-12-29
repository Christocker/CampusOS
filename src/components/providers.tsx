"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { AlertHost } from "@/components/ui/AlertHost";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <AlertHost />
    </ThemeProvider>
  );
}
