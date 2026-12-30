"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { roundClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/**
 * Page frame with an iOS large title. The bar stays invisible until the title
 * scrolls beneath it, then fades in as blurred glass with a compact title.
 */
export function Screen({
  title,
  subtitle,
  back,
  actions,
  children,
  className = "space-y-6",
}: {
  title: string;
  subtitle?: ReactNode;
  back?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!bar.current || !heading.current) return;
    // Observing (not listening to scroll) keeps the main thread idle.
    const observer = new IntersectionObserver(
      ([entry]) => bar.current?.toggleAttribute("data-scrolled", !entry?.isIntersecting),
      { rootMargin: `-${bar.current.offsetHeight}px 0px 0px 0px` },
    );
    observer.observe(heading.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={bar} className="topbar pointer-events-none sticky top-0 z-30 -mx-4 pt-[env(safe-area-inset-top)] sm:-mx-6">
        <div className="topbar-bg chrome" />
        <div className="relative flex h-[60px] items-center gap-3 px-4 sm:px-6">
          <div className="pointer-events-auto flex flex-1">
            {back && (
              <Link href={back} aria-label="Back" className={roundClass}>
                <Icon name="left" className="mr-0.5 size-[21px]" strokeWidth={2.6} />
              </Link>
            )}
          </div>
          <span aria-hidden="true" className="topbar-title min-w-0 shrink truncate text-[17px] font-semibold">
            {title}
          </span>
          <div className="pointer-events-auto flex flex-1 items-center justify-end gap-2">{actions}</div>
        </div>
      </div>
      <header className="rise mb-5">
        {subtitle && <p className="text-[15px] font-medium text-muted">{subtitle}</p>}
        <h1 ref={heading} className="text-[32px] font-bold leading-[1.15] tracking-[-0.022em] [overflow-wrap:anywhere] sm:text-[38px]">
          {title}
        </h1>
      </header>
      <div className={cn("stagger", className)}>{children}</div>
    </>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex min-h-[28px] items-center justify-between gap-3 px-1">
      <h2 className="text-[20px] font-bold tracking-[-0.015em]">{children}</h2>
      {action}
    </div>
  );
}

export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="press -my-3 -mr-1 flex min-h-[44px] min-w-[44px] items-center justify-end px-1 text-[15px] font-semibold text-tint">
      {children}
    </Link>
  );
}
